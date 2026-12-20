import type { Model } from "../../types/model.types.js";
import type { BaselinePricing } from "../../types/cost.types.js";

function validRate(value: number, field: string): number {
    if (!Number.isFinite(value) || value < 0) {
        throw new RangeError(`Missing or invalid catalogue ${field}`);
    }
    return value;
}

export function getBaselinePricing(model: Model, averageInputTokens: number): BaselinePricing {
    const standard = model.pricing?.standard;
    let input = validRate(standard?.input, "input price");
    let output = validRate(standard?.output, "output price");
    const rule = model.pricing.longContext;
    let longContext: BaselinePricing["conditions"]["longContext"] = null;

    if (rule !== undefined) {
        if (!rule || !Number.isSafeInteger(rule.thresholdInputTokens) || rule.thresholdInputTokens <= 0 ||
            !Number.isFinite(rule.inputMultiplier) || rule.inputMultiplier <= 0 ||
            !Number.isFinite(rule.outputMultiplier) || rule.outputMultiplier <= 0) {
            throw new RangeError(`Invalid long-context pricing for ${model.id}`);
        }
        const applied = averageInputTokens > rule.thresholdInputTokens;
        longContext = { thresholdInputTokens: rule.thresholdInputTokens, applied };
        if (applied) {
            input = validRate(input * rule.inputMultiplier, "effective input price");
            output = validRate(output * rule.outputMultiplier, "effective output price");
        }
    }

    return {
        currency: "USD",
        effectivePrices: { input, output },
        conditions: {
            basis: "standard-list",
            discountsApplied: false,
            peakAssumed: model.pricing.offPeak !== undefined,
            longContext
        }
    };
}
