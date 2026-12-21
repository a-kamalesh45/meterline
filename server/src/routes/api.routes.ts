import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { intakeRequest } from "../schemas/intake.schema.js";
import { analysis, models } from "../controllers/analysis.controller.js";

export const api = Router();

api.get("/health", (_req, res) => {
    res.json({ success: true, data: { status: "ok" }, message: "Server is running" });
});
api.get("/models", models);
api.post("/analysis", analysis);
api.post("/intake", rateLimit({
    windowMs: 60_000, limit: 5, ipv6Subnet: false,
    message: { success: false, error: { message: "Try again in a minute or enter workloads manually." } }
}), async (req, res) => {
    const fail = (status: number, message: string) =>
        res.status(status).json({ success: false, error: { message } });
    const parsed = intakeRequest.safeParse(req.body);
    if (!parsed.success) return fail(400, "Enter a description of 1–4,000 characters.");
    const signal = AbortSignal.timeout(15000);
    try {
        const { extract } = await import("../services/intake.service.js");
        const data = await extract(parsed.data.description, signal);
        if (!data.workloads.length) return fail(422, "No workloads found. Add details or use structured input.");
        return res.json({ success: true, data });
    } catch {
        return fail(signal.aborted ? 504 : 503, signal.aborted
            ? "Extraction timed out. Try a shorter description or use structured input."
            : "Extraction unavailable. Use structured input or try again later.");
    }
});
