import { z } from "zod";
import { workloadSchema } from "./workload.schema.js";
import { analysisSchema } from "./analysis.schema.js";

export const analysisRequest = analysisSchema.extend({
    preview: z.boolean().default(false),
    requestId: z.uuidv4().optional(),
    expectedRevision: z
        .string()
        .regex(/^[a-f0-9]{64}$/)
        .optional(),
});

const optionalText = (max: number) =>
    z
        .string()
        .trim()
        .max(max)
        .refine((value) => !value.includes("\0"))
        .optional()
        .transform((value) => value || null);

export const leadSchema = z
    .strictObject({
        reportId: z.uuidv4(),
        email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
        companyName: optionalText(120),
        role: optionalText(80),
        monthlySpendBand: optionalText(60),
        intent: z.enum(["save_report", "request_call", "price_alert"]),
        sendReport: z.boolean().default(false),
    })
    .refine((v) => !v.sendReport || v.intent === "save_report");
export type Lead = z.infer<typeof leadSchema>;

// Project saved values only. Never parse with the live catalogue's eligibility refinement.
const stage = z.object({
    monthlyCost: z.number(),
    monthlySavings: z.number(),
    annualSavings: z.number(),
    annualCost: z.number(),
    savingsPercentage: z.number(),
});
const baseline = z.object({ monthlyCost: z.number(), annualCost: z.number() });
const model = z.object({ provider: z.string(), modelName: z.string(), qualityTier: z.string().nullable() });
const input = z.object(workloadSchema.shape).omit({ name: true });
export const publicReportSchema = z.object({
    baseline,
    combined: z.object({
        technical: stage,
        final: stage,
        tokens: z.number(),
        storage: z.number(),
        committedCapacityDiscount: z.number(),
        contributions: z.object({
            switching: z.number(),
            routing: z.number(),
            batching: z.number(),
            caching: z.number(),
            committedCapacity: z.number(),
        }),
    }),
    preferences: z.object({
        mode: z.enum(["balanced", "cost-first", "quality-first"]),
        allowProviderSwitch: z.boolean(),
        costWeight: z.number(),
        cacheHitRate: z.number(),
        routingShare: z.number(),
    }),
    workloads: z
        .array(
            z.object({
                input,
                current: model,
                pricing: z
                    .object({ pricingSource: z.url({ protocol: /^https$/ }), lastVerified: z.string() })
                    .optional(),
                baseline: baseline.extend({
                    monthlyInputTokens: z.number(),
                    monthlyOutputTokens: z.number(),
                    conditions: z.object({
                        basis: z.literal("standard-list"),
                        peakAssumed: z.boolean(),
                        longContext: z.object({ applied: z.boolean() }).nullable(),
                    }),
                    effectivePrices: z.object({ input: z.number(), output: z.number() }),
                }),
                alternatives: z
                    .array(
                        model.extend({
                            monthlyCost: z.number(),
                            monthlySavings: z.number(),
                            providerSwitch: z.boolean(),
                        }),
                    )
                    .max(3),
                combined: z.object({
                    technical: stage,
                    allocation: z.enum(["keep", "switch", "route"]),
                    segments: z.array(
                        model.extend({
                            requests: z.number(),
                            batch: z.boolean(),
                            standardCache: z.boolean(),
                            batchCache: z.boolean(),
                        }),
                    ),
                }),
            }),
        )
        .min(1)
        .max(20),
});
export type PublicReport = z.infer<typeof publicReportSchema>;
