import type { RequestHandler } from "express";
import { randomUUID } from "node:crypto";
import { analysisRequest } from "../schemas/report.schema.js";
import { revision, saveReport, reportUrl, logReportFailure } from "../services/report.service.js";
import { analyze, listModels } from "../services/analysis.service.js";

export const models: RequestHandler = (_req, res) => {
    res.json({ success: true, data: listModels() });
};

export const analysis: RequestHandler = async (req, res) => {
    const parsed = analysisRequest.safeParse(req.body);
    if (!parsed.success) {
        const issues = parsed.error.issues.map(({ path, message }) => ({ path, message }));
        res.status(400).json({ success: false, error: { message: "Invalid analysis request", issues } });
        return;
    }
    try {
        const { preview, requestId = randomUUID(), expectedRevision, ...input } = parsed.data;
        const result = analyze(input);
        const fingerprint = revision(input, result);
        const conflict = () => res.status(409).json({ success: false, error: {
            message: "The analysis has changed. Run it again and review the new results."
        } });
        if (expectedRevision && expectedRevision !== fingerprint) return conflict();
        let reportId: string | null = null;
        if (!preview) {
            try {
                reportId = await saveReport(input, result, requestId, fingerprint);
                if (!reportId) return conflict();
            } catch (error) {
                logReportFailure("save", error);
                // The write may have committed. Return the same retry key either way.
                reportId = null;
            }
        }
        res.json({ success: true, data: {
            ...result, requestId, revision: fingerprint, reportId,
            reportUrl: reportId ? reportUrl(reportId) : null,
            storage: preview ? "preview" : reportId ? "saved" : "unavailable"
        } });
    } catch (error) {
        if (!(error instanceof RangeError) || !error.message.startsWith("Baseline calculation")) throw error;
        res.status(422).json({ success: false, error: { message: "Token volume exceeds calculation range." } });
    }
};
