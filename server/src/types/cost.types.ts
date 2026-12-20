import type { Model, TokenPricing } from "./model.types.js";

export interface BaselinePricing {
    currency: "USD";
    /** USD per million tokens, after any long-context adjustment. */
    effectivePrices: TokenPricing;
    conditions: {
        basis: "standard-list";
        discountsApplied: false;
        peakAssumed: boolean;
        longContext: {
            thresholdInputTokens: number;
            applied: boolean;
        } | null;
    };
}

export interface CostTotals {
    monthlyCost: number;
    annualCost: number;
}

export interface WorkloadBaseline extends BaselinePricing, CostTotals {
    name?: string;
    provider: Model["provider"];
    modelId: Model["id"];
    monthlyInputTokens: number;
    monthlyOutputTokens: number;
    monthlyInputCost: number;
    monthlyOutputCost: number;
}

export interface BaselineEstimate extends CostTotals {
    currency: "USD";
    workloads: WorkloadBaseline[];
}
