import { Router } from "express";
import { ApiError } from "@google/genai";
import { ZodError } from "zod";
import { limitRequests } from "../services/rate-limit.js";
import { env } from "../config/env.js";
import { BudgetError } from "../services/intake-budget.js";
import { intakeRequestSchema } from "../schemas/intake.schema.js";
import { analysis, models } from "../controllers/analysis.controller.js";
import { lead } from "../controllers/lead.controller.js";
import { publicReport } from "../controllers/report.controller.js";

export const api = Router();
const intakeRequest = intakeRequestSchema(env.INTAKE_MAX_LENGTH ?? 4000);

api.get("/health", (_req, res) => {
    res.json({ success: true, data: { status: "ok" }, message: "Server is running" });
});
api.get("/models", models);
api.post("/analysis", analysis);
api.get("/reports/:id", publicReport);
api.post("/leads", limitRequests("lead"), lead);
api.post("/intake", limitRequests("intake"), async (req, res) => {
    const fail = (status: number, message: string, code = "INTAKE_FAILED") =>
        res.status(status).json({ success: false, error: { message, code } });
    const parsed = intakeRequest.safeParse(req.body);
    if (!parsed.success)
        return fail(400, `Enter a description of 1–${env.INTAKE_MAX_LENGTH} characters.`, "INVALID_INPUT");
    const signal = AbortSignal.timeout(15000);
    try {
        const { extract } = await import("../services/intake.service.js");
        const data = await extract(parsed.data.description, signal);
        if (!data.workloads.length)
            return fail(422, "No workloads found. Add details or use structured input.");
        return res.json({ success: true, data });
    } catch (error) {
        // Never log provider messages, raw validation issues, user text or headers.
        const provider = error instanceof ApiError ? error : undefined;
        const timeout = signal.aborted || provider?.status === 408 || provider?.status === 504 ||
            (error instanceof Error && ["AbortError", "TimeoutError"].includes(error.name));
        const quota = provider?.status === 429;
        const auth = provider && (provider.status === 401 || provider.status === 403 ||
            (provider.status === 400 && /API_KEY_INVALID|API key not valid/i.test(provider.message)));
        const reason = error instanceof BudgetError ? error.code
            : timeout ? "timeout"
            : quota ? "provider_quota_exhausted"
            : auth ? "provider_credentials"
            : provider && provider.status >= 500 ? "provider_unavailable"
            : provider ? "provider_request"
            : error instanceof SyntaxError ? "invalid_json"
            : error instanceof ZodError ? "invalid_draft"
            : error instanceof Error && error.message === "Incomplete extraction" ? "incomplete_or_refused"
            : "internal";
        console.warn("Intake failed", { reason, status: provider?.status, provider: "gemini" });
        if (quota) return fail(503, "Extraction is unavailable because the provider quota is exhausted. Use structured input.", "PROVIDER_QUOTA");
        if (error instanceof BudgetError)
            return fail(
                503,
                error.code === "BUDGET_FULL"
                    ? "The daily intake allowance has been reached. Try tomorrow (UTC) or enter workloads manually."
                    : "Intake is temporarily unavailable. Use manual entry.",
                error.code,
            );
        return fail(
            timeout ? 504 : 503,
            timeout
                ? "Extraction timed out. Try a shorter description or use structured input."
                : "Extraction unavailable. Use structured input or try again later.",
        );
    }
});
