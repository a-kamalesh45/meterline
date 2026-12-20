import { z } from "zod";
import { isValidProviderModel } from "../services/catalogue.service.js";

export const taskTypeSchema = z.enum([
    "chat",
    "classification-extraction",
    "summarization",
    "code-generation",
    "rag-qa",
    "agentic-multi-step"
]);

export const qualityRequirementSchema = z.enum([
    "frontier",
    "good-enough",
    "cheapest"
]);

export const workloadSchema = z.object({
    name: z.string().trim().min(1).optional(),

    provider: z.string().min(1),

    model: z.string().min(1),

    requestsPerMonth: z.number().int().positive()
        .max(Number.MAX_SAFE_INTEGER),

    averageInputTokens: z.number().positive(),

    averageOutputTokens: z.number().nonnegative(),

    taskType: taskTypeSchema,

    qualityRequirement: qualityRequirementSchema,

    repeatedPrefixShare: z.number().min(0).max(1),

    batchEligibleShare: z.number().min(0).max(1)
}).refine(({ provider, model }) => isValidProviderModel(provider, model), {
    path: ["model"],
    message: "Choose a model from the selected provider's catalogue."
});

export const workloadsSchema = z.array(workloadSchema)
    .min(1)
    .max(20);

export type Workload = z.infer<typeof workloadSchema>;

export type TaskType = z.infer<typeof taskTypeSchema>;

export type QualityRequirement = z.infer<
    typeof qualityRequirementSchema
>;
