import type { Model, QualityTier } from "./model.types.js";
import type { CostTotals, WorkloadBaseline } from "./cost.types.js";

export interface RankingOptions {
    mode: "cost-first" | "quality-first" | "balanced";
    costWeight?: number;
}

export interface Candidate extends CostTotals {
    modelId: Model["id"];
    provider: Model["provider"];
    modelName: string;
    qualityTier: QualityTier;
    monthlySavings: number;
    annualSavings: number;
    savingsRatio: number;
    savingsPercentage: number;
    providerSwitch: boolean;
    warnings: string[];
}

export interface Recommendation extends Candidate {
    balancedScore?: number;
    reason: string;
}

export interface WorkloadRecommendations {
    baseline: WorkloadBaseline;
    alternatives: Recommendation[];
    reason: string;
}
