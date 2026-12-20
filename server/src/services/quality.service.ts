import type { QualityRequirement, TaskType, Workload } from "../schemas/workload.schema.js";
import type { Model, QualityTier } from "../types/model.types.js";
import { getAllModels } from "./catalogue.service.js";

const accepted: Record<QualityRequirement, readonly QualityTier[]> = {
    frontier: ["frontier"],
    "good-enough": ["frontier", "good"],
    cheapest: ["frontier", "good", "basic"]
};

export function meetsQualityRequirement(
    model: Model,
    task: TaskType,
    requirement: QualityRequirement
): boolean {
    const tier = model.quality[task];
    return tier !== null && accepted[requirement].includes(tier);
}

// Workloads have already passed provider/model validation. Never filter the baseline.
export function getEligibleAlternatives(
    workload: Pick<Workload, "provider" | "model" | "taskType" | "qualityRequirement">
): Model[] {
    return getAllModels().filter(model => {
        const current = model.provider === workload.provider &&
            (model.id === workload.model || model.apiModelId === workload.model);
        return !current && meetsQualityRequirement(model, workload.taskType, workload.qualityRequirement);
    });
}
