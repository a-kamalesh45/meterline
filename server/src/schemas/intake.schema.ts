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
}).refine(d => Object.values(d).every(f =>
    (f.value === null) === (f.provenance === "missing") &&
    (f.explanation !== null) === (f.provenance === "inferred")
)).refine(d => !d.model.value || models.some(m =>
    m.id === d.model.value && m.provider === d.provider.value));

export const extraction = z.strictObject({ workloads: z.array(draft).max(20) });
