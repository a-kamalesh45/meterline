import { z } from "zod";
import { workloadsSchema } from "./workload.schema.js";
import { DEFAULT_CACHE_HIT_RATE } from "../services/cost-engine/caching.js";
import { DEFAULT_ROUTING_SHARE } from "../services/cost-engine/routing.js";

export const analysisSchema = z.strictObject({
    workloads: workloadsSchema,
    allowProviderSwitch: z.boolean(),
    routingShare: z.number().min(0).max(1).default(DEFAULT_ROUTING_SHARE),
    cacheHitRate: z.number().min(0).max(1).default(DEFAULT_CACHE_HIT_RATE),
    mode: z.enum(["cost-first", "quality-first", "balanced"]),
    costWeight: z.number().min(0).max(1).default(0.5)
});

export type AnalysisRequest = z.infer<typeof analysisSchema>;
