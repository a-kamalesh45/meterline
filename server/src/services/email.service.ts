import { env } from "../config/env.js";
import { mailer } from "../config/resend.js";
import type { PublicReport } from "../schemas/report.schema.js";
import { claimEmail, finishEmail } from "./email-status.service.js";
import { reportEmail } from "./report-email.template.js";
import { reportUrl } from "./report.service.js";

export async function sendReport(reportId: string, publicId: string, report: PublicReport, email: string) {
    const claim = await claimEmail(reportId, email);
    if (claim.status !== "claimed") return claim;

    let providerId: string | null = null;
    let status: "failed" | "pending" | "sent" = "failed";
    try {
        if (!mailer) throw new Error("Email disabled");
        const url = reportUrl(publicId);
        const content = reportEmail(report, url);
        // A lost response or timeout leaves acceptance unknown.
        status = "pending";
        const { data, error } = await mailer.client.emails.send(
            {
                ...content,
                from: mailer.from,
                to: [email],
            },
            { signal: AbortSignal.timeout(6000), idempotencyKey: "meterline/report/" + claim.id },
        );
        if (!error && data?.id) {
            providerId = data.id;
            status = "sent";
        } else if (
            error?.statusCode &&
            error.statusCode >= 400 &&
            error.statusCode < 500 &&
            ![408, 409].includes(error.statusCode)
        ) {
            status = "failed";
        }
    } catch {
        // Never log raw provider exceptions, payloads, credentials or addresses.
    }
    if (status !== "sent") console.warn("Report email:", mailer ? status : "provider not configured");
    try {
        await finishEmail(claim.id, claim.attempt, status, providerId);
    } catch {
        console.warn("Could not persist email outcome");
    }
    if (status === "sent") return { status };
    return claim.attempt >= env.EMAIL_MAX_ATTEMPTS
        ? { status, limited: true }
        : { status, retryAfter: env.EMAIL_RETRY_COOLDOWN_SECONDS };
}
