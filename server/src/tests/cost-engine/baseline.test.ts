import { describe, expect, it } from "vitest";
import type { Workload } from "../../schemas/workload.schema.js";
import { findModelById, getAllModels } from "../../services/catalogue.service.js";
import { calculateBaseline, calculateWorkloadBaseline } from "../../services/cost-engine/baseline.js";
import { getBaselinePricing } from "../../services/cost-engine/pricing.js";

const base: Workload = {
    provider: "openai",
    model: "openai/gpt-6.3-astra",
    requestsPerMonth: 10_000,
    averageInputTokens: 1_000,
    averageOutputTokens: 250,
    taskType: "chat",
    qualityRequirement: "frontier",
    repeatedPrefixShare: 1,
    batchEligibleShare: 1
};

describe("undiscounted baseline", () => {
    it("charges standard prices even for fully repeated, batch-eligible traffic", () => {
        expect(calculateWorkloadBaseline({ ...base, name: "Support" })).toEqual({
            name: "Support",
            provider: "openai",
            modelId: base.model,
            currency: "USD",
            monthlyInputTokens: 10_000_000,
            monthlyOutputTokens: 2_500_000,
            effectivePrices: { input: 8, output: 40 },
            monthlyInputCost: 80,
            monthlyOutputCost: 100,
            monthlyCost: 180,
            annualCost: 2160,
            conditions: {
                basis: "standard-list",
                discountsApplied: false,
                peakAssumed: false,
                longContext: { thresholdInputTokens: 272_000, applied: false }
            }
        });
    });

    it("preserves fractional tokens and sub-cent costs", () => {
        const line = calculateWorkloadBaseline({
            ...base, requestsPerMonth: 3, averageInputTokens: 1.5, averageOutputTokens: 0.25
        });
        expect(line.monthlyInputTokens).toBe(4.5);
        expect(line.monthlyOutputTokens).toBe(0.75);
        expect(line.monthlyInputCost).toBe(0.000036);
        expect(line.monthlyOutputCost).toBe(0.00003);
        expect(line.monthlyCost).toBeCloseTo(0.000066, 15);
        expect(line.annualCost).toBeCloseTo(0.000792, 15);
    });

    it("handles zero output and aggregates peak pricing across providers", () => {
        const result = calculateBaseline([base, {
            ...base, provider: "deepseek", model: "deepseek-flash", averageOutputTokens: 0
        }]);
        expect(result.workloads[1]).toMatchObject({
            modelId: "deepseek/deepseek-flash",
            monthlyOutputCost: 0, monthlyCost: 3, annualCost: 36,
            effectivePrices: { input: 0.3, output: 1.2 },
            conditions: { peakAssumed: true, longContext: null }
        });
        expect(result.workloads[1]).not.toHaveProperty("name");
        expect(result.monthlyCost).toBe(183);
        expect(result.annualCost).toBe(2196);
    });

    it.each([
        ["openai", "gpt-6.3-astra", 271999, 8, 40, false],
        ["openai", "gpt-6.3-astra", 272000, 8, 40, false],
        ["openai", "gpt-6.3-astra", 272000.5, 16, 60, true],
        ["anthropic", "claude-haiku-5-5", 99999, 0.1, 0.5, false],
        ["anthropic", "claude-haiku-5-5", 100000, 0.1, 0.5, false],
        ["anthropic", "claude-haiku-5-5", 100001, 0.5, 2.5, true]
    ] as const)("prices %s/%s at %s average input tokens", (provider, model, tokens, input, output, applied) => {
        const line = calculateWorkloadBaseline({
            ...base, provider, model, averageInputTokens: tokens, taskType: "code-generation"
        });
        expect(line.effectivePrices).toEqual({ input, output });
        expect(line.conditions.longContext?.applied).toBe(applied);
        if (tokens === 272000.5) {
            expect(line.monthlyInputCost).toBe(43520.08);
            expect(line.monthlyOutputCost).toBe(150);
        }
    });

    it("resolves every API ID including nested IDs regardless of quality", () => {
        for (const model of getAllModels()) {
            const line = calculateWorkloadBaseline({
                ...base, provider: model.provider, model: model.apiModelId
            });
            expect(line.modelId).toBe(model.id);
            expect(line.effectivePrices).toEqual(model.pricing.standard);
        }
    });

    it("rejects invalid inputs without partial totals", () => {
        for (const invalid of [
            { model: "unknown" }, { provider: "google" }, { averageInputTokens: Infinity },
            { averageOutputTokens: NaN }, { requestsPerMonth: Number.MAX_SAFE_INTEGER + 1 }
        ]) {
            expect(() => calculateBaseline([base, { ...base, ...invalid }])).toThrow();
        }
        expect(() => calculateBaseline([])).toThrow();
        expect(() => calculateBaseline(Array(21).fill(base))).toThrow();
    });

    it("avoids intermediate overflow and rejects non-finite token totals", () => {
        const large = { ...base, requestsPerMonth: 1, averageInputTokens: 1e308 };
        expect(calculateWorkloadBaseline(large).monthlyInputCost).toBe(1.6e303);
        expect(() => calculateWorkloadBaseline({ ...large, requestsPerMonth: 2 })).toThrow(RangeError);
        expect(() => calculateWorkloadBaseline({ ...base, averageOutputTokens: 1e308 })).toThrow(RangeError);
    });

    it("rejects missing or invalid prices even when output is zero", () => {
        const model = findModelById(base.model)!;
        for (const output of [-1, NaN, Infinity, undefined]) {
            const pricing = { ...model.pricing, standard: { input: 8, output } };
            expect(() => getBaselinePricing({ ...model, pricing } as typeof model, 100)).toThrow(RangeError);
        }
        const longContext = { ...model.pricing.longContext!, inputMultiplier: 0 };
        expect(() => getBaselinePricing({
            ...model, pricing: { ...model.pricing, longContext }
        }, 300000)).toThrow(RangeError);
    });
});
