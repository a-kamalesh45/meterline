import type { TaskType } from "../schemas/workload.schema.js";

export type Provider =
    | "openai"
    | "anthropic"
    | "google"
    | "mistral"
    | "deepseek"
    | "together";

export type ModelCategory = "flagship" | "mid-tier" | "small";
export type QualityTier = "frontier" | "good" | "basic";

/** USD per million billable tokens. */
export interface TokenPricing {
    input: number;
    output: number;
}

export interface CacheWriteOption {
    /** Requested retention (or minimum retention, depending on the provider). */
    durationSeconds: number;
    /** Total input rate for tokens written to cache, not a surcharge. */
    price: number;
}

export interface CachePricing {
    read: number;
    /** Null means no separately listed cache-write rate. */
    writeOptions: readonly CacheWriteOption[] | null;
    /** Null means the minimum is not established by our research. */
    minimumPrefixTokens: number | null;
    /** Null means a separate storage charge is not listed/applicable. */
    storagePerMillionTokensHour: number | null;
    mode: "implicit" | "explicit" | "both" | "unspecified";
    /** Optional granularity for cache hits (e.g. Mistral's 64-token blocks). */
    blockSizeTokens?: number;
}

export interface BatchPricing extends TokenPricing {
    /** The actual cache pricing within batch mode, when established. */
    caching: CachePricing | null;
    cacheCombination: "verified" | "unverified" | "unavailable";
}

export interface LongContextPricing {
    /** Higher rates apply when a request exceeds this input length. */
    thresholdInputTokens: number;
    /** Multipliers apply to the entire request and its applicable pricing mode. */
    inputMultiplier: number;
    outputMultiplier: number;
    cacheReadMultiplier: number;
    cacheWriteMultiplier: number;
}

export interface OffPeakPricing {
    standard: TokenPricing;
    cachedInput: number;
    timeZone: "UTC";
    peakDays: readonly ("mon" | "tue" | "wed" | "thu" | "fri")[];
    peakWindows: readonly { start: string; end: string }[];
    excludesChinesePublicHolidays: boolean;
}

export interface UpcomingCacheWritePricing {
    effectiveDate: string;
    /** Announced total write rate relative to the applicable input rate. */
    inputRateMultiplier: number;
    minimumTtlSeconds: number;
    source: string;
}

export interface ModelPricing {
    standard: TokenPricing;
    caching: CachePricing | null;
    batch: BatchPricing | null;
    longContext?: LongContextPricing;
    offPeak?: OffPeakPricing;
    /** Published future change; do not automatically use in current estimates. */
    upcomingCacheWrite?: UpcomingCacheWritePricing;
}

export interface TokenLimits {
    contextWindow: number | null;
    maxInputTokens: number | null;
    maxOutputTokens: number | null;
    mode: "shared" | "separate" | null;
    standardOutputLimit?: number;
}

export interface Model {
    limits: TokenLimits;
    /** Unique catalogue key: provider/apiModelId. */
    id: `${Provider}/${string}`;
    provider: Provider;
    /** Exact model string used by the provider, independent of the catalogue prefix. */
    apiModelId: string;
    name: string;
    category: ModelCategory;
    availability?: "ga" | "preview";
    pricing: ModelPricing;
    /** Null excludes only the specified task from alternative selection. */
    quality: Record<TaskType, QualityTier | null>;
    pricingSource: string;
    lastVerified: string;
    pricingNotes: readonly string[];
}
