import type { Model, TokenPricing } from "./model.types.js";

export interface BatchEstimate {
    standardInputTokens: number;
    standardOutputTokens: number;
    batchInputTokens: number;
    batchOutputTokens: number;
    standardCost: number;
    batchCost: number;
    monthlyCost: number;
    monthlySavings: number;
    annualSavings: number;
    savingsPercentage: number;
}

export interface BatchAnalysis {
    name?: string;
    modelId: Model["id"];
    provider: Model["provider"];
    batchEligibleShare: number;
    standardRequests: number;
    batchRequests: number;
    standardPrices: TokenPricing;
    batchPrices: TokenPricing | null;
    originalMonthlyCost: number;
    windowHours: number | null;
    eligible: boolean;
    recommended: boolean;
    reason: string;
    assumptions: string[];
    estimate: BatchEstimate | null;
}
