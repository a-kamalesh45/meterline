import { createHmac } from "node:crypto";
import { isIP } from "node:net";
import type { RequestHandler } from "express";
import { ipKeyGenerator } from "express-rate-limit";
import { env } from "../config/env.js";

export function limitRequests(scope: "intake" | "lead"): RequestHandler {
    return async (req, res, next) => {
        try {
            const { supabase } = await import("../config/supabase.js");
            if (!req.ip || !isIP(req.ip)) throw new Error("Unknown address");
            const hash = createHmac("sha256", env.IP_HASH_SECRET ?? env.SUPABASE_SECRET_KEY)
                .update("meterline:rate:" + scope + ":" + ipKeyGenerator(req.ip, 128))
                .digest("hex");
            const { data: seconds, error } = await supabase
                .rpc("consume_request", {
                    p_scope: scope,
                    p_hash: hash,
                    p_short: scope === "intake" ? env.INTAKE_PER_MINUTE : env.LEADS_PER_TEN_MINUTES,
                    p_daily: scope === "intake" ? env.INTAKE_PER_DAY : env.LEADS_PER_DAY,
                })
                .abortSignal(AbortSignal.timeout(2500));
            if (error || !Number.isSafeInteger(seconds) || seconds < 0)
                throw new Error("Counter unavailable");
            if (seconds > 0) {
                res.set("Retry-After", String(seconds));
                return res.status(429).json({
                    success: false,
                    error: {
                        code: "RATE_LIMITED",
                        retryAfter: seconds,
                        message:
                            `Too many requests. Retry in ${seconds} seconds.` +
                            (scope === "intake" ? " You can enter workloads manually." : ""),
                    },
                });
            }
        } catch {
            return res.status(503).json({
                success: false,
                error: {
                    code: "LIMIT_UNAVAILABLE",
                    message:
                        scope === "intake"
                            ? "Intake protection unavailable. Enter workloads manually."
                            : "Unable to check request limits. Please retry later.",
                },
            });
        }
        next();
    };
}
