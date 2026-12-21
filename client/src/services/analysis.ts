import { z } from "zod";
import type { Workload } from "@/schemas/workload.schema";
import { request } from "./api";

export const sessionKey = "meterline.analysis.v6";
export type AnalysisRequest = {
  workloads: Workload[];
  allowProviderSwitch: boolean;
  mode: "balanced" | "cost-first" | "quality-first";
  costWeight: number;
  cacheHitRate: number;
  routingShare: number;
};
export const totals = z.object({
  monthlyCost: z.number(),
  annualCost: z.number(),
});
const rates = z.object({ input: z.number(), output: z.number() });
const routeModel = z.object({
  provider: z.string(),
  modelId: z.string(),
  modelName: z.string(),
  qualityTier: z.string().nullable(),
});
export const stage = totals.extend({
  monthlySavings: z.number(),
  annualSavings: z.number(),
  savingsPercentage: z.number(),
});
export const combined = z.object({
  tokens: z.number(),
  storage: z.number(),
  technical: stage,
  final: stage,
  contributions: z.object({
    switching: z.number(),
    routing: z.number(),
    batching: z.number(),
    caching: z.number(),
    committedCapacity: z.number(),
  }),
});
const analysis = z.object({
  requestId: z.uuidv4(),
  reportId: z.uuidv4().nullable(),
  reportUrl: z.url({ protocol: /^https?$/ }).nullish(),
  storage: z.enum(["saved", "unavailable", "preview"]),
  revision: z.string(),
  combined: combined.extend({ committedCapacityDiscount: z.number() }),
  baseline: totals,
  modelSwitchSavings: z.object({ monthly: z.number(), annual: z.number() }),
  assumptions: z.array(z.string()),
  workloads: z.array(
    z.object({
      combined: combined.extend({
        allocation: z.enum(["keep", "switch", "route"]),
        rejected: z.array(z.string()),
        segments: z.array(
          routeModel.extend({
            requests: z.number(),
            batch: z.boolean(),
            standardCache: z.boolean(),
            batchCache: z.boolean(),
            tokens: z.number(),
            storage: z.number(),
            finalCost: z.number(),
            warnings: z.array(z.string()),
            rejected: z.array(z.string()),
          }),
        ),
      }),
      routing: z.object({
        current: routeModel,
        target: routeModel.nullable(),
        routingShare: z.number(),
        status: z.enum([
          "disabled",
          "unavailable",
          "partial",
          "complete-switch",
        ]),
        recommended: z.boolean(),
        reason: z.string(),
        providerSwitch: z.boolean(),
        warnings: z.array(z.string()),
        assumptions: z.array(z.string()),
        retainedRequests: z.number(),
        routedRequests: z.number(),
        retainedCost: z.number(),
        routedCost: z.number(),
        monthlyCost: z.number(),
        monthlySavings: z.number(),
        annualSavings: z.number(),
        savingsPercentage: z.number(),
      }),
      batch: z.object({
        batchEligibleShare: z.number(),
        standardRequests: z.number(),
        batchRequests: z.number(),
        standardPrices: rates,
        batchPrices: rates.nullable(),
        eligible: z.boolean(),
        recommended: z.boolean(),
        reason: z.string(),
        assumptions: z.array(z.string()),
        estimate: z
          .object({
            monthlyCost: z.number(),
            standardCost: z.number(),
            batchCost: z.number(),
            monthlySavings: z.number(),
            annualSavings: z.number(),
            savingsPercentage: z.number(),
          })
          .nullable(),
      }),
      caching: z.object({
        applicable: z.boolean(),
        supported: z.boolean(),
        recommended: z.boolean(),
        reason: z.string(),
        assumptions: z.array(z.string()),
        estimate: z
          .object({
            eligiblePrefixTokens: z.number(),
            retentionSeconds: z.number().nullable(),
            monthlyCost: z.number(),
            monthlySavings: z.number(),
            annualSavings: z.number(),
            savingsPercentage: z.number(),
            monthlyNonCacheableCost: z.number(),
            monthlyCachedInputCost: z.number(),
            monthlyMissCost: z.number(),
            monthlyStorageCost: z.number(),
            monthlyOutputCost: z.number(),
            missBilling: z.enum(["standard", "write"]),
          })
          .nullable(),
      }),
      baseline: totals.extend({
        name: z.string().optional(),
        modelId: z.string(),
        monthlyInputCost: z.number(),
        monthlyOutputCost: z.number(),
        conditions: z.object({
          longContext: z.object({ applied: z.boolean() }).nullable(),
        }),
      }),
      warnings: z.array(z.string()),
      qualityTier: z.string().nullable(),
      reason: z.string(),
      alternatives: z.array(
        totals.extend({
          modelName: z.string(),
          modelId: z.string(),
          qualityTier: z.string(),
          monthlySavings: z.number(),
          annualSavings: z.number(),
          savingsPercentage: z.number(),
          reason: z.string(),
          warnings: z.array(z.string()),
        }),
      ),
    }),
  ),
});
export type Snapshot = {
  input: AnalysisRequest;
  result: z.infer<typeof analysis>;
};
export const analyze = (
  input: AnalysisRequest,
  signal?: AbortSignal,
  options:
    | { preview: true }
    | { requestId: string; expectedRevision?: string } = { preview: true },
) =>
  request("analysis", analysis, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...input, ...options }),
    signal,
  });
