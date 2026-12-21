import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const limit = z.coerce.number().int().positive().max(100000);
const proxy = z.union([z.ipv4(), z.ipv6(), z.cidrv4(), z.cidrv6()]).refine((value) => !value.endsWith("/0"));

const envSchema = z
    .object({
        PORT: z.coerce.number().int().min(1).max(65535).default(5000),
        CLIENT_URL: z
            .url({ protocol: /^https?$/ })
            .refine((value) => {
                const url = new URL(value);
                return !url.username && !url.password && url.pathname === "/" && !url.search && !url.hash;
            })
            .refine((value) => {
                if (process.env.NODE_ENV !== "production") return true;
                const url = new URL(value);
                return url.protocol === "https:" && !/(^|\.)localhost\.?$|^127\.|^0\.0\.0\.0$|^\[::1\]$/.test(url.hostname);
            }, "CLIENT_URL must be a public HTTPS origin in production.")
            .transform((value) => new URL(value).origin),
        RESEND_API_KEY: z
            .string()
            .trim()
            .regex(/^re_\S+$/)
            .optional(),
        EMAIL_FROM: z.email().optional(),
        EMAIL_RETRY_COOLDOWN_SECONDS: z.coerce.number().int().min(15).max(3600).default(60),
        EMAIL_MAX_ATTEMPTS: z.coerce.number().int().min(1).max(10).default(3),
        SUPABASE_URL: z.string().url(),
        SUPABASE_SECRET_KEY: z.string().min(1),
        GEMINI_API_KEY: z.string().trim().regex(/^\S+$/),
        GEMINI_MODEL: z.string().trim().min(1).default("gemini-3.1-flash-lite"),
        DAILY_LLM_BUDGET_USD: z
            .string()
            .regex(/^(?:(?:0|[1-9]\d?)(?:\.\d{1,6})?|100(?:\.0{1,6})?)$/)
            .refine((value) => Number(value) > 0)
            .default("5"),
        INTAKE_MAX_LENGTH: z.coerce.number().int().min(1).max(4000).default(4000),
        INTAKE_MAX_OUTPUT_TOKENS: z.coerce.number().int().min(8192).max(32768).default(16384),
        INTAKE_PER_MINUTE: limit.default(5),
        INTAKE_PER_DAY: limit.default(30),
        LEADS_PER_TEN_MINUTES: limit.default(5),
        LEADS_PER_DAY: limit.default(20),
        IP_HASH_SECRET: z.string().min(32).optional(),
        TRUSTED_PROXIES: z
            .string()
            .default("")
            .transform((s) => (s ? s.split(",").map((x) => x.trim()) : []))
            .pipe(z.array(proxy)),
    })
    .refine((v) => Boolean(v.RESEND_API_KEY) === Boolean(v.EMAIL_FROM), {
        message: "Configure RESEND_API_KEY and EMAIL_FROM together.",
    });

export const env = envSchema.parse(process.env);
