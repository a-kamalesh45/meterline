import { cache } from "react";
import { z } from "zod";
import { combined, stage, totals } from "./analysis";
import { workloadSchema } from "@/schemas/workload.schema";

const model = z.object({
  provider: z.string(),
  modelName: z.string(),
  qualityTier: z.string().nullable(),
});
const reportSchema = z.object({
  reportUrl: z.url({ protocol: /^https?$/ }),
  baseline: totals,
  combined: combined.extend({ committedCapacityDiscount: z.number() }),
  preferences: z.object({
    allowProviderSwitch: z.boolean(),
    mode: z.enum(["balanced", "quality-first", "cost-first"]),
    costWeight: z.number(),
    routingShare: z.number(),
    cacheHitRate: z.number(),
  }),
  workloads: z
    .array(
      z.object({
        input: workloadSchema.omit({ name: true }),
        current: model,
        pricing: z
          .object({
            pricingSource: z.url({ protocol: /^https$/ }),
            lastVerified: z.string(),
          })
          .optional(),
        baseline: totals.extend({
          conditions: z.object({
            longContext: z.object({ applied: z.boolean() }).nullable(),
          }),
          monthlyInputTokens: z.number(),
          monthlyOutputTokens: z.number(),
          effectivePrices: z.object({ input: z.number(), output: z.number() }),
        }),
        alternatives: z.array(
          model.extend({
            monthlyCost: z.number(),
            monthlySavings: z.number(),
            providerSwitch: z.boolean(),
          }),
        ),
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

export const getPublicReport = cache(async (id: string) => {
  if (!z.uuidv4().safeParse(id).success) return null;
  const base = (
    process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
  ).replace(/\/$/, "");
  const res = await fetch(base + "/api/reports/" + id, {
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error("Report temporarily unavailable.");
  return reportSchema.parse((await res.json()).data);
});
