import type { Workload } from "../../schemas/workload.schema.js";
import type { Model } from "../../types/model.types.js";
import type { CachingAnalysis } from "../../types/caching.types.js";
import { tokenCost } from "./baseline.js";
import { getBaselinePricing } from "./pricing.js";

export const DEFAULT_CACHE_HIT_RATE = 0.8;
const STORAGE_HOURS = 730;

function validPrice(value: number) {
    return Number.isFinite(value) && value >= 0;
}

function positiveInteger(value: number) {
    return Number.isSafeInteger(value) && value > 0;
}

// The supplied model determines both the comparison baseline and cache rates.
// Workload fields are validated by the workload schema before analysis.
export function analyzeCaching(
    workload: Workload, model: Model, cacheHitRate = DEFAULT_CACHE_HIT_RATE
): CachingAnalysis {
    if (!Number.isFinite(cacheHitRate) || cacheHitRate < 0 || cacheHitRate > 1) {
        throw new RangeError("Cache hit rate must be between 0 and 1");
    }
    const { averageInputTokens, averageOutputTokens, requestsPerMonth, repeatedPrefixShare } = workload;
    const { effectivePrices, conditions } = getBaselinePricing(model, averageInputTokens);
    const monthlyInputTokens = requestsPerMonth * averageInputTokens;
    const monthlyOutputCost = tokenCost(requestsPerMonth * averageOutputTokens, effectivePrices.output);
    const originalMonthlyCost = tokenCost(monthlyInputTokens, effectivePrices.input) + monthlyOutputCost;
    const repeatedPrefixTokens = averageInputTokens * repeatedPrefixShare;
    const cache = model.pricing.caching;
    const assumptions = [
        "Average prefix length and estimated hit rate. Actual hits depend on traffic, reuse and retention.",
        "Existing automatic caching may reduce incremental savings."
    ];
    if (cacheHitRate === 1) assumptions.push("100% assumes an ideal warm cache.");

    const base = {
        name: workload.name, provider: model.provider, modelId: model.id,
        cacheHitRate, originalMonthlyCost, repeatedPrefixTokens, assumptions,
        supported: !!cache, mode: cache?.mode ?? null
    };
    const skip = (reason: string): CachingAnalysis => ({
        ...base, applicable: false, recommended: false, reason, estimate: null
    });

    if (!cache) return skip("No supported caching rate is listed for this model.");
    if (repeatedPrefixTokens === 0) return skip("No repeated prefix was supplied.");
    const { minimumPrefixTokens: minimum, storagePerMillionTokensHour: storage, writeOptions } = cache;
    const block = cache.blockSizeTokens === undefined ? 1 : cache.blockSizeTokens;
    if (minimum === null || !positiveInteger(minimum) || !positiveInteger(block)) {
        return skip("Cache minimum or token granularity is unverified.");
    }
    const eligiblePrefixTokens = Math.floor(repeatedPrefixTokens / block) * block;
    if (eligiblePrefixTokens < minimum) {
        return skip(`Requires at least ${minimum} repeated tokens in blocks of ${block}.`);
    }

    const unverified = "Cache pricing or miss billing is unverified.";
    if (!validPrice(cache.read) || !["implicit", "explicit", "both"].includes(cache.mode) ||
        (storage !== null && !validPrice(storage))) return skip(unverified);

    // A stored shared object is not recreated for each unsuccessful lookup.
    // No catalogue entry currently specifies a separate creation or renewal schedule.
    if (storage !== null && writeOptions !== null) return skip("Cache creation or renewal rules are unverified.");
    if (storage === null && cache.mode !== "implicit" && !writeOptions) return skip(unverified);
    if (writeOptions !== null && (!writeOptions?.length ||
        writeOptions.some(option => !positiveInteger(option.durationSeconds) || !validPrice(option.price)))) {
        return skip(unverified);
    }
    const write = writeOptions?.reduce((a, b) => a.durationSeconds <= b.durationSeconds ? a : b);
    const rule = conditions.longContext?.applied ? model.pricing.longContext : undefined;
    const read = cache.read * (rule ? rule.cacheReadMultiplier : 1);
    const miss = write ? write.price * (rule ? rule.cacheWriteMultiplier : 1) : effectivePrices.input;
    if (!validPrice(read) || !validPrice(miss)) return skip(unverified);

    if (storage !== null) {
        assumptions.push("One shared prefix stored for 730 hours. Storage does not guarantee hits.");
    }
    if (write) assumptions.push("Eligible misses write the marked prefix at the shortest listed retention.");

    const monthlyEligibleTokens = eligiblePrefixTokens * requestsPerMonth;
    const monthlyHitTokens = monthlyEligibleTokens * cacheHitRate;
    const monthlyMissTokens = monthlyEligibleTokens * (1 - cacheHitRate);
    const monthlyNonCacheableTokens = monthlyInputTokens - monthlyEligibleTokens;
    const monthlyNonCacheableCost = tokenCost(monthlyNonCacheableTokens, effectivePrices.input);
    const monthlyCachedInputCost = tokenCost(monthlyHitTokens, read);
    const monthlyMissCost = tokenCost(monthlyMissTokens, miss);
    const monthlyStorageCost = storage === null ? 0 : eligiblePrefixTokens / 1_000_000 * storage * STORAGE_HOURS;
    // Avoid a spurious saving from splitting a single unchanged input charge.
    const unchangedInput = (monthlyHitTokens === 0 || read === effectivePrices.input) &&
        (monthlyMissTokens === 0 || miss === effectivePrices.input);
    const monthlyCost = unchangedInput ? originalMonthlyCost + monthlyStorageCost :
        monthlyNonCacheableCost + monthlyCachedInputCost + monthlyMissCost +
        monthlyStorageCost + monthlyOutputCost;
    if (!Number.isFinite(monthlyCost)) throw new RangeError("Baseline calculation exceeds the finite numeric range");

    const monthlySavings = originalMonthlyCost - monthlyCost;
    const recommended = monthlySavings > 0;
    return {
        ...base, applicable: true, recommended,
        reason: recommended ? "Caching reduces estimated spending on this model." :
            "Caching is not economical at this hit rate. Keep standard pricing.",
        estimate: {
            eligiblePrefixTokens, retentionSeconds: write?.durationSeconds ?? null,
            effectivePrices: { ...effectivePrices, read, miss, storagePerMillionTokensHour: storage },
            missBilling: write ? "write" : "standard",
            monthlyEligibleTokens, monthlyHitTokens, monthlyMissTokens, monthlyNonCacheableTokens,
            monthlyNonCacheableCost, monthlyCachedInputCost, monthlyMissCost, monthlyStorageCost,
            monthlyOutputCost, monthlyCost, monthlySavings, annualSavings: monthlySavings * 12,
            savingsPercentage: originalMonthlyCost > 0 ? monthlySavings / originalMonthlyCost * 100 : 0
        }
    };
}
