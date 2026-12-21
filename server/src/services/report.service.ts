import { createHash } from "node:crypto";
import { env } from "../config/env.js";
import { z } from "zod";
import { batchPolicies } from "../data/batch-policies.js";
import { models } from "../data/models.js";
import type { AnalysisRequest } from "../schemas/analysis.schema.js";
import { publicReportSchema, type Lead } from "../schemas/report.schema.js";
import type { analyze } from "./analysis.service.js";

export function reportUrl(publicId: string) {
    return new URL("/reports/" + publicId, env.CLIENT_URL).href;
}

// PostgREST details and messages can contain the entire rejected row.
export function logReportFailure(operation: "save" | "retrieve", error: unknown) {
    const failure = error as { code?: unknown; message?: unknown } | null;
    const code = typeof failure?.code === "string" && /^(?:[A-Z0-9]{5}|PGRST\d{3})$/.test(failure.code)
        ? failure.code : "unknown";
    const reason = ["42703", "PGRST204", "42P01", "PGRST205"].includes(code)
        ? "Missing table or column. Check schema.sql, phase8.sql and the PostgREST schema cache."
        : code === "42501" ? "Check service_role grants and the server key."
        : code.startsWith("23") ? "Database integrity constraint failed."
        : error instanceof z.ZodError ? "Invalid public report identifier returned."
        : /timeout|aborted/i.test(String(failure?.message)) ? "Database request timed out or was aborted."
        : "Check Supabase connectivity and server credentials.";
    console.error("Report storage failure", { operation, code, reason });
}

type Result = ReturnType<typeof analyze>;
type Report = {
    id: string;
    public_id: string;
    workloads: AnalysisRequest["workloads"];
    preferences: Omit<AnalysisRequest, "workloads"> | null;
    results: Result;
    assumptions: Record<string, unknown> | null;
    created_at: string | null;
};

// A stale preview must be reviewed again if recalculation changes it.
export function revision(input: AnalysisRequest, result: Result) {
    const json = JSON.stringify([input, result], (_, value) => {
        if (typeof value === "number" && !Number.isFinite(value))
            throw new RangeError("Baseline calculation exceeded numeric range");
        return value;
    });
    return createHash("sha256").update(json).digest("hex");
}

export async function saveReport(
    input: AnalysisRequest,
    result: Result,
    requestId: string,
    fingerprint: string,
) {
    const { supabase } = await import("../config/supabase.js");
    const { workloads, ...preferences } = input;
    const plan = result.combined.technical;
    const signal = AbortSignal.timeout(5000);
    const { data, error } = await supabase
        .from("reports")
        .insert({
            request_id: requestId,
            workloads,
            preferences,
            results: result,
            assumptions: {
                version: 1,
                revision: fingerprint,
                models,
                batchPolicies,
                notes: result.assumptions,
                discount: result.combined.committedCapacityDiscount,
                qualityScores: { frontier: 1, good: 0.5, basic: 0 },
            },
            current_monthly_cost: result.baseline.monthlyCost,
            optimized_monthly_cost: plan.monthlyCost,
            annual_savings: plan.annualSavings,
        })
        .select("public_id")
        .abortSignal(signal)
        .single();
    if (!error) return z.uuidv4().parse(data.public_id);
    if (error.code !== "23505") throw error;

    // Unique index arbitrates concurrent retries. Never reuse an ID for changed content.
    const prior = await supabase
        .from("reports")
        .select("public_id, assumptions->>revision")
        .eq("request_id", requestId)
        .abortSignal(signal)
        .single();
    if (prior.error) throw prior.error;
    return prior.data.revision === fingerprint ? z.uuidv4().parse(prior.data.public_id) : null;
}

// Server only. Never join contact details to a report snapshot.
export async function getReport(publicId: string): Promise<Report | null> {
    const { supabase } = await import("../config/supabase.js");
    const { data, error } = await supabase
        .from("reports")
        .select("id, public_id, workloads, preferences, results, assumptions, created_at")
        .eq("public_id", publicId)
        .abortSignal(AbortSignal.timeout(5000))
        .maybeSingle<Report>();
    if (error) throw error;
    return data;
}

export function publicSnapshot(report: Report) {
    const { baseline, combined, workloads } = report.results;
    const prices = z
        .array(z.object({ id: z.string(), pricingSource: z.string(), lastVerified: z.string() }))
        .safeParse(report.assumptions?.models).data;
    const parsed = publicReportSchema.safeParse({
        baseline,
        combined,
        preferences: report.preferences,
        workloads: workloads?.map((row, i) => ({
            input: { ...report.workloads[i], model: row.baseline.modelId },
            current: row.routing.current,
            baseline: row.baseline,
            pricing: prices?.find((model) => model.id === row.baseline.modelId),
            alternatives: row.alternatives,
            combined: row.combined,
        })),
    });
    return parsed.data;
}

export async function captureLead(lead: Lead) {
    const report = await getReport(lead.reportId);
    if (!report) return "missing";
    const snapshot = lead.sendReport ? publicSnapshot(report) : undefined;
    if (lead.sendReport && !snapshot) return "missing";
    if (lead.intent !== "save_report") {
        const savings = z.number().safeParse(report.results?.combined?.technical?.monthlySavings);
        if (!savings.success || !(lead.intent === "request_call" ? savings.data > 1000 : savings.data < 50))
            return "ineligible";
    }
    const { supabase } = await import("../config/supabase.js");
    const { error } = await supabase
        .from("leads")
        .insert({
            report_id: report.id,
            email: lead.email,
            intent: lead.intent,
            company_name: lead.companyName,
            role: lead.role,
            spend_band: lead.monthlySpendBand,
        })
        .abortSignal(AbortSignal.timeout(5000));
    if (error && error.code !== "23505") throw error;
    return { report, snapshot };
}
