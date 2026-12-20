import type { RequestHandler } from "express";
import { analysisSchema } from "../schemas/analysis.schema.js";
import { analyze, listModels } from "../services/analysis.service.js";

export const models: RequestHandler = (_req, res) => {
    res.json({ success: true, data: listModels() });
};

export const analysis: RequestHandler = (req, res) => {
    const parsed = analysisSchema.safeParse(req.body);
    if (!parsed.success) {
        const issues = parsed.error.issues.map(({ path, message }) => ({ path, message }));
        res.status(400).json({ success: false, error: { message: "Invalid analysis request", issues } });
        return;
    }
    try {
        res.json({ success: true, data: analyze(parsed.data) });
    } catch (error) {
        if (!(error instanceof RangeError) || !error.message.startsWith("Baseline calculation")) throw error;
        res.status(422).json({ success: false, error: { message: "Token volume exceeds calculation range." } });
    }
};
