import type { RequestHandler } from "express";
import { z } from "zod";
import { getReport, publicSnapshot, reportUrl, logReportFailure } from "../services/report.service.js";

export const publicReport: RequestHandler = async (req, res) => {
    res.set({ "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow" });
    const id = z.uuidv4().safeParse(req.params.id);
    const missing = () => res.status(404).json({ success: false, error: { message: "Report not found." } });
    if (!id.success) return missing();
    try {
        const report = await getReport(id.data);
        const data = report && publicSnapshot(report);
        if (!data) return missing();
        return res.json({ success: true, data: { ...data, reportUrl: reportUrl(id.data.toLowerCase()) } });
    } catch (error) {
        logReportFailure("retrieve", error);
        return res
            .status(503)
            .json({ success: false, error: { message: "Report temporarily unavailable." } });
    }
};
