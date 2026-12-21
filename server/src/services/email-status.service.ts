import { z } from "zod";
import { env } from "../config/env.js";
import { supabase } from "../config/supabase.js";

const claimSchema = z.discriminatedUnion("status", [
    z.object({ status: z.literal("claimed"), id: z.uuid(), attempt: z.number().int().positive() }),
    z.object({ status: z.literal("sent") }),
    z.object({
        status: z.enum(["failed", "pending"]),
        limited: z.boolean().optional(),
        retryAfter: z.number().optional(),
    }),
]);

export async function claimEmail(reportId: string, email: string) {
    const { data, error } = await supabase
        .rpc("claim_report_email", {
            p_report: reportId,
            p_email: email,
            p_limit: env.EMAIL_MAX_ATTEMPTS,
            p_cooldown: env.EMAIL_RETRY_COOLDOWN_SECONDS,
        })
        .abortSignal(AbortSignal.timeout(2500));
    if (error) throw error;
    return claimSchema.parse(data);
}

export async function finishEmail(
    id: string,
    attempt: number,
    status: "pending" | "sent" | "failed",
    providerId: string | null,
) {
    const { data, error } = await supabase
        .rpc("finish_report_email", {
            p_id: id,
            p_attempt: attempt,
            p_status: status,
            p_provider: providerId,
        })
        .abortSignal(AbortSignal.timeout(2500));
    if (error || data !== true) throw new Error("Email status write failed");
}
