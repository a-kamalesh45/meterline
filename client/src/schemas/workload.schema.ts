import { z } from "zod";
import type { Catalogue } from "@/services/catalogue.service";

export const taskTypeSchema = z.enum([
  "chat",
  "classification-extraction",
  "summarization",
  "code-generation",
  "rag-qa",
  "agentic-multi-step",
]);

export const qualityRequirementSchema = z.enum([
  "frontier",
  "good-enough",
  "cheapest",
]);

export const workloadSchema = z.object({
  name: z.string().trim().min(1).optional(),

  provider: z.string().min(1),

  model: z.string().min(1),

  requestsPerMonth: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),

  averageInputTokens: z.number().positive(),

  averageOutputTokens: z.number().nonnegative(),

  taskType: taskTypeSchema,

  qualityRequirement: qualityRequirementSchema,

  repeatedPrefixShare: z.number().min(0).max(1),

  batchEligibleShare: z.number().min(0).max(1),
});
export function formSchema(models: Catalogue) {
  const percent = z.number().min(0).max(100);
  const row = workloadSchema
    .extend({ repeatedPrefixShare: percent, batchEligibleShare: percent })
    .refine(
      ({ provider, model }) =>
        models.some((m) => m.provider === provider && m.id === model),
      {
        path: ["model"],
        message: "Choose a model from the selected provider's catalogue.",
      },
    );

  return z.object({
    workloads: z.array(row).min(1).max(20),
    allowProviderSwitch: z.boolean(),
  });
}

export type Workload = z.infer<typeof workloadSchema>;

export type TaskType = z.infer<typeof taskTypeSchema>;

export type QualityRequirement = z.infer<typeof qualityRequirementSchema>;
