import type { Workload } from "../../schemas/workload.schema.js";
import type { Model, QualityTier } from "../../types/model.types.js";
import type { Candidate } from "../../types/recommendation.types.js";
import type { WorkloadBaseline } from "../../types/cost.types.js";
import { findModelById } from "../catalogue.service.js";
import { meetsQualityRequirement } from "../quality.service.js";
import { fitsContext } from "./eligibility.js";
import { rankCandidates } from "./ranking.js";
import { calculateSavings } from "./recommendations.js";

export const DEFAULT_ROUTING_SHARE = 0.2;

interface RouteModel {
    provider: Model["provider"];
    modelId: Model["id"];
    modelName: string;
    qualityTier: QualityTier | null;
}

export interface RoutingAnalysis {
    workloadIndex: number;
    name?: string;
    current: RouteModel;
    target: RouteModel | null;
    routingShare: number;
    status: "disabled" | "unavailable" | "partial" | "complete-switch";
    recommended: boolean;
    reason: string;
    providerSwitch: boolean;
    warnings: string[];
    assumptions: string[];
    originalMonthlyCost: number;
    retainedRequests: number;
    routedRequests: number;
    retainedCost: number;
    routedCost: number;
    monthlyCost: number;
    monthlySavings: number;
    annualSavings: number;
    savingsPercentage: number;
}

export function analyzeRouting(
    workload: Workload,
    pool: { baseline: WorkloadBaseline; candidates: readonly Candidate[] },
    workloadIndex: number,
    routingShare = DEFAULT_ROUTING_SHARE
): RoutingAnalysis {
    if (!Number.isFinite(routingShare) || routingShare < 0 || routingShare > 1) {
        throw new RangeError("Routing share must be between 0 and 1");
    }
    const { baseline, candidates } = pool;
    const model = findModelById(baseline.modelId)!;
    const { taskType, qualityRequirement, requestsPerMonth } = workload;
    const current = {
        provider: model.provider, modelId: model.id, modelName: model.name,
        qualityTier: model.quality[taskType]
    };
    const warnings = model.availability === "preview" ? ["Current model is in preview."] : [];
    const base = {
        workloadIndex, name: workload.name, current, routingShare,
        originalMonthlyCost: baseline.monthlyCost,
        assumptions: [
            "The default 20% simpler traffic share is illustrative, not measured. Token usage is unchanged.",
            "Real routing needs complexity classification. Classifier, infrastructure and latency overheads are excluded.",
            "Task tiers cannot guarantee equivalent quality on individual requests."
        ]
    };
    const keep = (reason: string): RoutingAnalysis => ({
        ...base, target: null, status: routingShare === 0 ? "disabled" : "unavailable",
        recommended: false, reason, warnings, providerSwitch: false,
        retainedRequests: requestsPerMonth, routedRequests: 0,
        retainedCost: baseline.monthlyCost, routedCost: 0, monthlyCost: baseline.monthlyCost,
        monthlySavings: 0, annualSavings: 0, savingsPercentage: 0
    });
    if (routingShare === 0) return keep("Routing is off. All requests stay on the current model.");
    if (routingShare < 1) {
        if (!meetsQualityRequirement(model, taskType, qualityRequirement)) {
            return keep(current.qualityTier === null ?
                "Current model quality is unknown for the retained traffic." :
                "Current model falls below the required quality for retained traffic.");
        }
        if (!fitsContext(model.limits, workload.averageInputTokens, workload.averageOutputTokens)) {
            return keep("Current model token limits are exceeded or unverified for retained traffic.");
        }
    }

    const small = candidates.filter(candidate => findModelById(candidate.modelId)?.category === "small");
    const [best] = rankCandidates(small, { mode: "cost-first" });
    if (!best) return keep("No cheaper small model meets the provider, task quality and token limits.");

    // Full-volume baseline costs scale linearly because per-request lengths stay fixed.
    const retainedCost = baseline.monthlyCost * (1 - routingShare);
    const routedCost = best.monthlyCost * routingShare;
    const monthlyCost = retainedCost + routedCost;
    const savings = calculateSavings(baseline.monthlyCost, monthlyCost);
    if (!savings) return keep("This split does not reduce the estimated monthly cost.");

    const { provider, modelId, modelName, qualityTier } = best;
    return {
        ...base, target: { provider, modelId, modelName, qualityTier },
        status: routingShare === 1 ? "complete-switch" : "partial",
        recommended: true, providerSwitch: best.providerSwitch, warnings: [...warnings, ...best.warnings],
        reason: routingShare === 1 ?
            "All requests move to the cheapest eligible small model. This is a complete model switch." :
            "The cheapest eligible small model handles the assumed simpler requests.",
        retainedRequests: requestsPerMonth * (1 - routingShare),
        routedRequests: requestsPerMonth * routingShare,
        retainedCost, routedCost, monthlyCost, monthlySavings: savings.monthlySavings,
        annualSavings: savings.annualSavings, savingsPercentage: savings.savingsPercentage
    };
}
