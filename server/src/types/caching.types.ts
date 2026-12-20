import type { CachePricing, Model, TokenPricing } from "./model.types.js";

export interface CacheEstimate {
    eligiblePrefixTokens: number;
    retentionSeconds: number | null;
    effectivePrices: TokenPricing & {
        read: number;
        miss: number;
        storagePerMillionTokensHour: number | null;
    };
    missBilling: "write" | "standard";
    monthlyEligibleTokens: number;
    monthlyHitTokens: number;
    monthlyMissTokens: number;
    monthlyNonCacheableTokens: number;
    monthlyNonCacheableCost: number;
    monthlyCachedInputCost: number;
    monthlyMissCost: number;
    monthlyStorageCost: number;
    monthlyOutputCost: number;
    monthlyCost: number;
    monthlySavings: number;
    annualSavings: number;
    savingsPercentage: number;
}

export interface CachingAnalysis {
    name?: string;
    modelId: Model["id"];
    provider: Model["provider"];
    mode: CachePricing["mode"] | null;
    supported: boolean;
    applicable: boolean;
    recommended: boolean;
    reason: string;
    originalMonthlyCost: number;
    cacheHitRate: number;
    repeatedPrefixTokens: number;
    assumptions: string[];
    estimate: CacheEstimate | null;
}
