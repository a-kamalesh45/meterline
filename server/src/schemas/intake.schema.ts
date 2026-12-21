import { z } from "zod";
import { models } from "../data/models.js";
import { workloadSchema } from "./workload.schema.js";

export const intakeRequestSchema = (maxLength: number) =>
    z.strictObject({ description: z.string().max(maxLength).trim().min(1) });

function field<T extends z.ZodType>(type: T) {
    return z.strictObject({
        value: type.nullable(),
        provenance: z.enum(["provided", "inferred", "missing"]),
        explanation: z.string().trim().min(1).max(250).nullable()
    });
}

const w = workloadSchema.shape;
const draft = z.strictObject({
    name: field(w.name.unwrap()),
    provider: field(z.enum([...new Set(models.map(m => m.provider))])),
    model: field(z.enum(models.map(m => m.id))),
    requestsPerMonth: field(w.requestsPerMonth),
    averageInputTokens: field(w.averageInputTokens),
    averageOutputTokens: field(w.averageOutputTokens),
    taskType: field(w.taskType),
    qualityRequirement: field(w.qualityRequirement),
    repeatedPrefixShare: field(w.repeatedPrefixShare),
    batchEligibleShare: field(w.batchEligibleShare)
}).superRefine((draft, ctx) => {
    for (const [key, field] of Object.entries(draft)) {
        if ((field.value === null) !== (field.provenance === "missing"))
            ctx.addIssue({ code: "custom", path: [key, "value"], message: "Only missing fields must have a null value." });
        if ((field.explanation !== null) !== (field.provenance === "inferred"))
            ctx.addIssue({ code: "custom", path: [key, "explanation"], message: "Only inferred fields require an explanation. Otherwise use null." });
    }
}).refine(d => !d.model.value || models.some(m =>
    m.id === d.model.value && m.provider === d.provider.value), {
    path: ["provider", "value"],
    message: "Provider must match the selected catalogue model."
});

export const extraction = z.strictObject({ workloads: z.array(draft).max(20) }).describe(
    "Return at most 20 workloads with every field present. Missing fields use null value and null explanation. " +
    "Provided and inferred fields require a non-null value. Only inferred fields have a nonblank explanation (1-250 characters). " +
    "Use null for all other explanations. Use exact enum values and the provider matching the model ID. " +
    "Use JSON numbers for counts and shares. Monthly requests are positive integers, input tokens positive, output tokens nonnegative and shares between 0 and 1."
);
