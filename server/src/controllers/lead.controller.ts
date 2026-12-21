import type { RequestHandler } from "express";
import { leadSchema } from "../schemas/report.schema.js";
import { captureLead } from "../services/report.service.js";

export const lead: RequestHandler = async (req, res) => {
    const parsed = leadSchema.safeParse(req.body);
    const fail = (status: number, message: string) =>
        res.status(status).json({ success: false, error: { message } });
    if (!parsed.success) return fail(400, "Check your email, report ID and optional details.");
    try {
        const status = await captureLead(parsed.data);
        if (status === "missing") return fail(404, "Report not found.");
        if (status === "ineligible") return fail(422, "This report does not qualify for that action.");
        if (!parsed.data.sendReport || !status.snapshot)
            return res.json({ success: true, data: { accepted: true, email: { status: "not_requested" } } });
        try {
            const { sendReport } = await import("../services/email.service.js");
            const email = await sendReport(
                status.report.id,
                status.report.public_id,
                status.snapshot,
                parsed.data.email,
            );
            return res.json({ success: true, data: { accepted: true, email } });
        } catch {
            console.warn("Report email status unavailable");
            return res.json({
                success: true,
                data: { accepted: true, email: { status: "unknown", retryAfter: 60 } },
            });
        }
    } catch {
        return fail(503, "Could not record your request. Please retry.");
    }
};
