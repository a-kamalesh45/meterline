import type { Workload } from "../../schemas/workload.schema.js";
import type { WorkloadBaseline } from "../../types/cost.types.js";
import type { Candidate, RankingOptions, WorkloadRecommendations } from "../../types/recommendation.types.js";
import { findModelById } from "../catalogue.service.js";
import { calculateBaseline, calculateWorkloadBaseline } from "./baseline.js";
import { eligibleModels } from "./eligibility.js";
import { rankCandidates } from "./ranking.js";

export function calculateSavings(current: number, candidate: number) {
    if (current <= 0 || candidate >= current) return null;
    const monthlySavings = current - candidate;
    const savingsRatio = monthlySavings / current;
    return { monthlySavings, annualSavings: monthlySavings * 12, savingsRatio,
        savingsPercentage: savingsRatio * 100 };
}

function estimateCandidates(workload: Workload, baseline: WorkloadBaseline, allowProviderSwitch: boolean) {
    const candidates: Candidate[] = [];
    const currentTier = findModelById(baseline.modelId)?.quality[workload.taskType];
    for (const model of eligibleModels(workload, allowProviderSwitch)) {
        const qualityTier = model.quality[workload.taskType];
        if (qualityTier === null) continue;
        const { monthlyCost, annualCost } = calculateWorkloadBaseline({
            ...workload, provider: model.provider, model: model.id
        });
        const savings = calculateSavings(baseline.monthlyCost, monthlyCost);
        if (!savings) continue;

        const providerSwitch = model.provider !== baseline.provider;
        const warnings = [
            "Context fit uses averages and assumes unchanged token usage. Individual requests may exceed limits.",
            `Task tier: ${currentTier ?? "unknown"} to ${qualityTier}. Validate quality on your own inputs.`
        ];
        if (providerSwitch) warnings.push("Changing providers may require migration work.");
        if (model.availability === "preview") warnings.push("Preview model. Stability and availability may change.");
        if (model.limits.standardOutputLimit !== undefined &&
            workload.averageOutputTokens > model.limits.standardOutputLimit) {
            warnings.push("Requires long decoding beyond the standard output limit.");
        }
        candidates.push({
            modelId: model.id, provider: model.provider, modelName: model.name, qualityTier,
            monthlyCost, annualCost, ...savings, providerSwitch, warnings
        });
    }
    return candidates;
}

// Keep the full cheaper pool private so slider changes never reprice or rank a previous top three.
export function prepareCandidatePools(workloads: readonly Workload[], allowProviderSwitch: boolean) {
    if (typeof allowProviderSwitch !== "boolean") throw new TypeError("Choose whether to allow provider switching");
    const baseline = calculateBaseline(workloads);
    return baseline.workloads.map((line, index) => ({
        baseline: line,
        candidates: estimateCandidates(workloads[index], line, allowProviderSwitch)
    }));
}

export function rankPool(pool: { baseline: WorkloadBaseline; candidates: Candidate[] },
    options: RankingOptions): WorkloadRecommendations {
    const alternatives = rankCandidates(pool.candidates, options);
    return {
        baseline: structuredClone(pool.baseline),
        alternatives,
        reason: alternatives.length ? "Cheaper eligible alternatives found." :
            "Keep the current model. No cheaper model meets the provider, quality and token constraints."
    };
}

export function prepareRecommendations(workloads: readonly Workload[], allowProviderSwitch: boolean) {
    const pools = prepareCandidatePools(workloads, allowProviderSwitch);
    return (options: RankingOptions) => pools.map(pool => rankPool(pool, options));
}
