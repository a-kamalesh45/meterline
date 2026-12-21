import { batchPolicies } from "../../data/batch-policies.js";
import type { Workload } from "../../schemas/workload.schema.js";
import type { BatchAnalysis } from "../../types/batch.types.js";
import type { Model, TokenPricing } from "../../types/model.types.js";
import { tokenCost } from "./baseline.js";
import { getBaselinePricing } from "./pricing.js";

function trafficCost(input: number, output: number, prices: TokenPricing): number {
    return tokenCost(input, prices.input) + tokenCost(output, prices.output);
}

// The supplied model determines both sides of the comparison, including for future replacements.
export function analyzeBatch(workload: Workload, model: Model): BatchAnalysis {
    const { requestsPerMonth, batchEligibleShare, averageInputTokens, averageOutputTokens } = workload;
    const pricing = getBaselinePricing(model, averageInputTokens);
    const standardPrices = pricing.effectivePrices;
    const originalMonthlyCost = trafficCost(requestsPerMonth * averageInputTokens,
        requestsPerMonth * averageOutputTokens, standardPrices);
    const standardRequests = requestsPerMonth * (1 - batchEligibleShare);
    const batchRequests = requestsPerMonth * batchEligibleShare;
    const policy = batchPolicies[model.provider];
    const batch = model.pricing.batch;
    const rule = pricing.conditions.longContext?.applied ? model.pricing.longContext : undefined;
    let batchPrices: TokenPricing | null = null;
    if (batch && Number.isFinite(batch.input) && batch.input >= 0 &&
        Number.isFinite(batch.output) && batch.output >= 0) {
        const input = batch.input * (rule ? rule.inputMultiplier : 1);
        const output = batch.output * (rule ? rule.outputMultiplier : 1);
        if (Number.isFinite(input) && Number.isFinite(output)) batchPrices = { input, output };
    }

    const base = {
        name: workload.name, modelId: model.id, provider: model.provider,
        batchEligibleShare, standardRequests, batchRequests, standardPrices, batchPrices,
        originalMonthlyCost, windowHours: policy.windowHours,
        assumptions: [
            policy.limitation,
            "All declared traffic can wait up to 24 hours. Token use is unchanged. Retries and service quotas are not modeled."
        ]
    };
    const skip = (reason: string): BatchAnalysis => ({
        ...base, eligible: false, recommended: false, reason, estimate: null
    });
    if (batchEligibleShare === 0) return skip("No traffic was marked as batch eligible.");
    if (!batch) return skip("No supported batch pricing is listed for this model.");
    if (!batchPrices) return skip("Batch input or output pricing is unverified.");
    const identical = standardPrices.input === batchPrices.input && standardPrices.output === batchPrices.output;
    if (policy.windowHours === null || policy.windowHours > 24) {
        return skip(identical ? "Batch and standard rates are identical. There is no financial benefit and the delay limit is unverified." :
            "Compatibility with the 24-hour delay limit is unverified.");
    }

    const standardInputTokens = standardRequests * averageInputTokens;
    const standardOutputTokens = standardRequests * averageOutputTokens;
    const batchInputTokens = batchRequests * averageInputTokens;
    const batchOutputTokens = batchRequests * averageOutputTokens;
    const standardCost = trafficCost(standardInputTokens, standardOutputTokens, standardPrices);
    const batchCost = trafficCost(batchInputTokens, batchOutputTokens, batchPrices);
    // Avoid a floating-point saving caused only by splitting traffic at unchanged rates.
    const unchanged = identical || (averageOutputTokens === 0 && batchPrices.input === standardPrices.input);
    const monthlyCost = unchanged ? originalMonthlyCost : standardCost + batchCost;
    const monthlySavings = originalMonthlyCost - monthlyCost;
    const recommended = monthlySavings > 0;
    return {
        ...base, eligible: true, recommended,
        reason: recommended ? "Moving eligible requests to batch processing reduces monthly cost." :
            unchanged ? "Applicable rates are identical. There is no financial benefit." :
                "Batch processing does not reduce the cost of this workload.",
        estimate: {
            standardInputTokens, standardOutputTokens, batchInputTokens, batchOutputTokens,
            standardCost, batchCost, monthlyCost, monthlySavings, annualSavings: monthlySavings * 12,
            savingsPercentage: originalMonthlyCost > 0 ? monthlySavings / originalMonthlyCost * 100 : 0
        }
    };
}
