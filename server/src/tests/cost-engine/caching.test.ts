import { describe, expect, it } from "vitest";
import { findModelById } from "../../services/catalogue.service.js";
import { analyzeCaching } from "../../services/cost-engine/caching.js";
import type { Workload } from "../../schemas/workload.schema.js";
import type { CachePricing, Model } from "../../types/model.types.js";

const astra = findModelById("openai/gpt-6.3-astra")!;
const mistral = findModelById("mistral/mistral-large-4-0")!;
const lite = findModelById("google/gemini-3.1-flash-lite")!;
const workload: Workload = {
    provider: astra.provider, model: astra.id, requestsPerMonth: 1000,
    averageInputTokens: 4000, averageOutputTokens: 200, repeatedPrefixShare: 0.5,
    batchEligibleShare: 1, taskType: "chat", qualityRequirement: "frontier"
};

function adjust(model: Model, fields: Partial<CachePricing>): Model {
    return { ...model, pricing: { ...model.pricing, caching: { ...model.pricing.caching!, ...fields } } };
}

describe("standalone prompt caching", () => {
    it("prices eligible misses once at the shortest write rate and leaves output unchanged", () => {
        const reversed = adjust(astra, { writeOptions: [...astra.pricing.caching!.writeOptions!].reverse() });
        const result = analyzeCaching(workload, reversed);
        expect(result).toMatchObject({
            supported: true, applicable: true, recommended: true, cacheHitRate: 0.8,
            originalMonthlyCost: 40, repeatedPrefixTokens: 2000,
            estimate: {
                retentionSeconds: 1800, monthlyEligibleTokens: 2_000_000,
                monthlyHitTokens: 1_600_000, monthlyNonCacheableTokens: 2_000_000,
                monthlyNonCacheableCost: 16, monthlyCachedInputCost: 0.64,
                monthlyOutputCost: 8, monthlyStorageCost: 0,
                effectivePrices: { input: 8, read: 0.4, miss: 10 }
            }
        });
        expect(result.estimate!.monthlyMissTokens).toBeCloseTo(400000);
        expect(result.estimate!.monthlyMissCost).toBeCloseTo(4);
        expect(result.estimate!.monthlyCost).toBeCloseTo(28.64);
        expect(result.estimate!.monthlySavings).toBeCloseTo(11.36);
        expect(result.estimate!.annualSavings).toBeCloseTo(136.32);
        expect(result.estimate!.savingsPercentage).toBeCloseTo(28.4);
    });

    it.each([0, 0.1, 0.5, 1])("handles hit rate %s", rate => {
        const result = analyzeCaching(workload, astra, rate);
        expect(result.estimate!.monthlyCost).toBeCloseTo(44 - 19.2 * rate);
        expect(result.recommended).toBe(rate >= 0.5);
        if (!result.recommended) expect(result.reason).toMatch(/not economical/);
    });

    it.each([-1, 1.1, Infinity, NaN])("rejects invalid rate %s", rate => {
        expect(() => analyzeCaching(workload, astra, rate)).toThrow(RangeError);
    });

    it.each([0, 1023.9, 1024, 1025])("checks prefix %s before recommending", tokens => {
        const result = analyzeCaching({ ...workload, repeatedPrefixShare: tokens / 4000 }, astra);
        expect(result.applicable).toBe(tokens >= 1024);
    });

    it("rounds Mistral down to 64-token blocks and bills misses as normal input", () => {
        const row = { ...workload, averageInputTokens: 254 };
        const result = analyzeCaching(row, mistral, 0.5);
        expect(result.estimate).toMatchObject({
            eligiblePrefixTokens: 64, monthlyNonCacheableTokens: 190000,
            monthlyMissTokens: 32000, retentionSeconds: null,
            effectivePrices: { read: 0.07, miss: 0.7 }
        });
        expect(analyzeCaching(row, mistral, 0).recommended).toBe(false);
    });

    it("excludes unsupported and unknown rates or conditions", () => {
        const unsupported = findModelById("together/Qwen/Qwen3.5-9B")!;
        expect(analyzeCaching(workload, unsupported).supported).toBe(false);
        for (const model of [lite, adjust(astra, { read: NaN }), adjust(astra, { writeOptions: null }),
            adjust(astra, { storagePerMillionTokensHour: -1 }), adjust(astra, {mode: "unspecified"}),
            adjust(astra, { writeOptions: [{ durationSeconds: 0, price: 1 }] })]) {
            expect(analyzeCaching(workload, model)).toMatchObject({
                applicable: false, recommended: false, estimate: null
            });
        }
    });

    it("charges only one shared prefix for 730 hours in a storage scenario", () => {
        // Synthetic eligibility only. The catalogue minimum remains unverified.
        const stored = adjust(lite, { minimumPrefixTokens: 1 });
        const result = analyzeCaching(workload, stored, 0.5);
        expect(result.estimate!.monthlyStorageCost).toBeCloseTo(1.46);
        expect(result.estimate!.monthlyMissCost).toBeCloseTo(0.25);
        // $0.50 uncached + $0.025 reads + $0.25 misses + $1.46 storage + $0.30 output.
        expect(result.estimate!.monthlyCost).toBeCloseTo(2.535);
        expect(result.recommended).toBe(false);
        const busy = analyzeCaching({ ...workload, requestsPerMonth: 100000 }, stored);
        expect(busy.estimate!.monthlyStorageCost).toBeCloseTo(1.46);
        expect(busy.recommended).toBe(true);
    });

    it("applies cache multipliers only above the standard boundary", () => {
        const row = { ...workload, averageInputTokens: 272000 };
        expect(analyzeCaching(row, astra).estimate!.effectivePrices.read).toBe(0.4);
        const long = analyzeCaching({ ...row, averageInputTokens: 272001 }, astra);
        expect(long.estimate!.effectivePrices).toMatchObject({ input: 16, output: 60, read: 0.8, miss: 20 });
        expect(long.estimate!.monthlyOutputCost).toBe(12);
        const haiku = findModelById("anthropic/claude-haiku-5-5")!;
        expect(analyzeCaching(row, haiku).estimate).toMatchObject({
            retentionSeconds: 300, effectivePrices: { read: 0.05, miss: 0.625 }
        });
    });

    it("guards zero baseline percentages", () => {
        const free = adjust(mistral, { read: 0 });
        free.pricing.standard = {input: 0, output: 0};
        const result = analyzeCaching(workload, free);
        expect(result.estimate!.savingsPercentage).toBe(0);
        expect(result.recommended).toBe(false);
    });
});
