import { Router } from "express";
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
        if (error instanceof BudgetError)
            return fail(
                503,
                error.code === "BUDGET_FULL"
                    ? "The daily intake allowance has been reached. Try tomorrow (UTC) or enter workloads manually."
                    : "Intake is temporarily unavailable. Use manual entry.",
                error.code,
            );
        return fail(
            signal.aborted ? 504 : 503,
            signal.aborted
                ? "Extraction timed out. Try a shorter description or use structured input."
                : "Extraction unavailable. Use structured input or try again later.",
        );
    }
});
