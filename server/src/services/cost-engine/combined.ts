import type { Workload } from "../../schemas/workload.schema.js";
import type { Model } from "../../types/model.types.js";
import type { CacheEstimate } from "../../types/caching.types.js";
import { meetsQualityRequirement } from "../quality.service.js";
import { eligibleModels, fitsContext } from "./eligibility.js";
import { analyzeBatch } from "./batch.js";
import { analyzeCaching } from "./caching.js";

export const COMMITTED_CAPACITY_DISCOUNT = 0.20;

export function committedSavings(tokenCost: number) {
    return tokenCost * COMMITTED_CAPACITY_DISCOUNT;
}

function cachedTokens(cache: CacheEstimate) {
    return cache.monthlyNonCacheableCost + cache.monthlyCachedInputCost +
        cache.monthlyMissCost + cache.monthlyOutputCost;
}

// Evaluate both cache flags independently. A shared prefix on one model incurs
// one storage bill, even when both processing modes read it.
export function optimizeSegment(workload: Workload, model: Model, share: number, hitRate: number) {
    const requests = workload.requestsPerMonth * share;
    const traffic = { ...workload, requestsPerMonth: requests };
    const batch = analyzeBatch(traffic, model);
    const original = batch.originalMonthlyCost;
    const cache = analyzeCaching(traffic, model, hitRate);
    const options = [{
        batch: false, standardCache: false, batchCache: false,
        afterBatch: original, tokens: original, storage: 0
    }];
    if (cache.estimate) {
        options.push({ batch: false, standardCache: true, batchCache: false,
            afterBatch: original, tokens: cachedTokens(cache.estimate), storage: cache.estimate.monthlyStorageCost });
    }

    const rates = model.pricing.batch;
    const verified = rates?.cacheCombination === "verified" && rates.caching;
    let batchCacheReason = "No verified batch cache rates. Only standard traffic can use caching.";
    if (batch.estimate && rates) {
        const { standardCost, batchCost, monthlyCost } = batch.estimate;
        const standardCache = batch.standardRequests > 0 ?
            analyzeCaching({ ...traffic, requestsPerMonth: batch.standardRequests }, model, hitRate).estimate : null;
        // Use raw batch rates here. The cache engine applies long-context multipliers once.
        const batchCache = verified ? analyzeCaching({ ...traffic, requestsPerMonth: batch.batchRequests }, {
            ...model, pricing: { ...model.pricing, standard: rates, caching: verified }
        }, hitRate) : null;
        if (batchCache) batchCacheReason = batchCache.estimate ?
            "Batch caching did not lower final cost." : batchCache.reason;

        for (const normal of [null, ...(standardCache ? [standardCache] : [])]) {
            for (const queued of [null, ...(batchCache?.estimate ? [batchCache.estimate] : [])]) {
                const tokens = !normal && !queued ? monthlyCost :
                    (normal ? cachedTokens(normal) : standardCost) + (queued ? cachedTokens(queued) : batchCost);
                options.push({
                    batch: true, standardCache: !!normal, batchCache: !!queued,
                    afterBatch: monthlyCost, tokens,
                    storage: Math.max(normal?.monthlyStorageCost ?? 0, queued?.monthlyStorageCost ?? 0)
                });
            }
        }
    }
    const finalCost = (option: typeof options[number]) =>
        option.tokens + option.storage - committedSavings(option.tokens);
    const best = options.reduce((a, b) => finalCost(b) < finalCost(a) ? b : a);
    const rejected: string[] = [];
    if (!best.batch) rejected.push(batch.eligible ? "Batch processing did not improve final cost." : batch.reason);
    if (!best.standardCache && (!best.batch || batch.standardRequests > 0)) {
        rejected.push(cache.applicable ? "Standard caching did not improve final cost." : cache.reason);
    }
    if (best.batch && !best.batchCache) rejected.push(batchCacheReason);
    const warnings: string[] = [];
    if (workload.provider !== model.provider) warnings.push("Provider migration may require integration work.");
    if (model.availability === "preview") warnings.push("Preview model availability and stability may change.");
    if (model.limits.standardOutputLimit && workload.averageOutputTokens > model.limits.standardOutputLimit) {
        warnings.push("Long decoding is required.");
    }
    return {
        modelId: model.id, modelName: model.name, provider: model.provider,
        qualityTier: model.quality[workload.taskType], requests, share, original,
        ...best, finalCost: finalCost(best), rejected, warnings
    };
}

type Segment = ReturnType<typeof optimizeSegment>;
type Allocation = "keep" | "switch" | "route";

function savings(baseline: number, monthlyCost: number) {
    const monthlySavings = baseline - monthlyCost;
    return {
        monthlyCost, annualCost: monthlyCost * 12, monthlySavings,
        annualSavings: monthlySavings * 12,
        savingsPercentage: baseline > 0 ? monthlySavings / baseline * 100 : 0
    };
}

export function evaluatePlan(baseline: number, allocation: Allocation, segments: Segment[]) {
    const sum = (key: "original" | "afterBatch" | "tokens" | "storage") =>
        segments.reduce((total, segment) => total + segment[key], 0);
    const afterAllocation = sum("original");
    const afterBatch = sum("afterBatch");
    const tokens = sum("tokens");
    const storage = sum("storage");
    const technical = tokens + storage;
    const commitment = committedSavings(tokens);
    return {
        allocation, segments, tokens, storage, afterAllocation, afterBatch,
        technical: savings(baseline, technical),
        final: savings(baseline, technical - commitment),
        contributions: {
            switching: allocation === "switch" ? baseline - afterAllocation : 0,
            routing: allocation === "route" ? baseline - afterAllocation : 0,
            batching: afterAllocation - afterBatch,
            caching: afterBatch - technical,
            committedCapacity: commitment
        }
    };
}

export function combinedPlan(workload: Workload, current: Model, baseline: number,
    allowProviderSwitch: boolean, routingShare: number, hitRate: number) {
    const canKeep = meetsQualityRequirement(current, workload.taskType, workload.qualityRequirement) &&
        fitsContext(current.limits, workload.averageInputTokens, workload.averageOutputTokens);
    const unchanged = optimizeSegment({ ...workload, batchEligibleShare: 0, repeatedPrefixShare: 0 }, current, 1, hitRate);
    const fallback = evaluatePlan(baseline, "keep", [{ ...unchanged, rejected: canKeep ?
        ["The baseline is cheaper than the technical scenarios."] :
        ["Current quality or token limits are insufficient or unverified. Baseline retained only as a reference."] }]);
    const plans = canKeep ? [evaluatePlan(baseline, "keep", [optimizeSegment(workload, current, 1, hitRate)])] : [];
    plans.push(fallback);

    const models = eligibleModels(workload, allowProviderSwitch).sort((a,b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
    const retained = canKeep && routingShare > 0 && routingShare < 1 ?
        optimizeSegment(workload, current, 1 - routingShare, hitRate) : null;
    for (const model of models) {
        const full = optimizeSegment(workload, model, 1, hitRate);
        plans.push(evaluatePlan(baseline, "switch", [full]));
        if (retained && model.category === "small" && full.original < baseline) {
            plans.push(evaluatePlan(baseline, "route", [retained, optimizeSegment(workload, model, routingShare, hitRate)]));
        }
    }

    // Stable exact ties prefer keeping the model, then a single switch, then routing.
    const order = { keep: 0, switch: 1, route: 2 };
    const [best] = plans.filter(plan => plan.technical.monthlyCost <= baseline)
        .sort((a,b) => a.final.monthlyCost - b.final.monthlyCost ||
            order[a.allocation] - order[b.allocation] ||
            a.technical.monthlyCost - b.technical.monthlyCost);
    const rejected: string[] = [];
    if (best.allocation !== "keep") rejected.push("Keeping the current model did not beat the selected plan.");
    if (best.allocation !== "switch") rejected.push(models.length ?
        "No full switch improved the selected plan." : "No eligible alternative meets the provider, quality and context rules.");
    if (best.allocation !== "route") rejected.push(!canKeep ?
        "Routing requires verified current model quality and context." :
        !retained ? "Partial routing requires a share strictly between 0% and 100%." :
        plans.some(p => p.allocation === "route") ? "Partial routing did not beat the selected plan." :
        "No cheaper eligible small model for routing.");
    return { ...best, rejected };
}

export function aggregatePlans(plans: ReturnType<typeof combinedPlan>[], baseline: number) {
    const contributions = { switching: 0, routing: 0, batching: 0, caching: 0, committedCapacity: 0 };
    let tokens = 0, storage = 0, technical = 0, final = 0;
    for (const plan of plans) {
        tokens += plan.tokens;
        storage += plan.storage;
        technical += plan.technical.monthlyCost;
        final += plan.final.monthlyCost;
        for (const key of Object.keys(contributions) as (keyof typeof contributions)[]) {
            contributions[key] += plan.contributions[key];
        }
    }
    return { tokens, storage, contributions, technical: savings(baseline, technical),
        final: savings(baseline, final), committedCapacityDiscount: COMMITTED_CAPACITY_DISCOUNT };
}
