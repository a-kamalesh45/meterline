import { describe, expect, it } from "vitest";
import type { Workload } from "../../schemas/workload.schema.js";
import { findModelById } from "../../services/catalogue.service.js";
import { analyzeBatch } from "../../services/cost-engine/batch.js";

const model = findModelById("openai/gpt-6.3-astra")!;
const row: Workload = {
    provider: model.provider, model: model.id, requestsPerMonth: 1000,
    averageInputTokens: 1000, averageOutputTokens: 200,
    repeatedPrefixShare: 1, batchEligibleShare: 0.25,
    taskType: "chat", qualityRequirement: "cheapest"
};

function withRates(input: number, output: number) {
    return { ...model, pricing: { ...model.pricing, batch: { ...model.pricing.batch!, input, output } } };
}

describe("standalone batch costs", () => {
    it("skips zero declared traffic", () => {
        expect(analyzeBatch({ ...row, batchEligibleShare: 0 }, model)).toMatchObject({
            standardRequests: 1000, batchRequests: 0, eligible: false, recommended: false, estimate: null
        });
    });

    it("prices partial traffic without assuming any cache hits", () => {
        expect(analyzeBatch(row, model)).toMatchObject({
            originalMonthlyCost: 16, windowHours: 24, standardRequests: 750, batchRequests: 250,
            eligible: true, recommended: true,
            estimate: {
                standardInputTokens: 750000, standardOutputTokens: 150000,
                batchInputTokens: 250000, batchOutputTokens: 50000,
                standardCost: 12, batchCost: 2, monthlyCost: 14,
                monthlySavings: 2, annualSavings: 24, savingsPercentage: 12.5
            }
        });
    });

    it("handles all traffic, zero output and the supplied replacement model", () => {
        const other = findModelById("mistral/mistral-large-4-0")!;
        const result = analyzeBatch({ ...row, batchEligibleShare: 1, averageOutputTokens: 0 }, other);
        expect(result).toMatchObject({
            modelId: other.id, provider: "mistral", batchPrices: { input: 0.35, output: 1.05 },
            estimate: { monthlyCost: 0.35, monthlySavings: 0.35, standardCost: 0, batchOutputTokens: 0 }
        });
    });

    it("preserves fractional allocations with asymmetric rates", () => {
        const result = analyzeBatch({ ...row, requestsPerMonth: 3 }, withRates(2, 30));
        expect(result.batchRequests).toBe(0.75);
        expect(result.standardRequests).toBe(2.25);
        expect(result.estimate!.batchCost).toBeCloseTo(0.006, 12);
        expect(result.estimate!.standardCost).toBeCloseTo(0.036, 12);
    });

    it("rejects unlisted and invalid pricing", () => {
        for (const other of [findModelById("deepseek/deepseek-flash")!, withRates(NaN, 0), withRates(0, -1)]) {
            expect(analyzeBatch(row, other)).toMatchObject({
                eligible: false, recommended: false, batchPrices: null, estimate: null
            });
        }
    });

    it("does not interpret a turnaround target as a cutoff", () => {
        const result = analyzeBatch(row, findModelById("google/gemini-4-carbon")!);
        expect(result.batchPrices).toEqual({ input: 2, output: 10 });
        expect(result.eligible).toBe(false);
        expect(result.reason).toContain("24-hour");
        expect(result.estimate).toBeNull();
    });

    it("explains identical prices even for an unverified window", () => {
        const result = analyzeBatch(row, findModelById("together/Qwen/Qwen3.5-9B")!);
        expect(result.reason).toContain("no financial benefit");
        expect(result.recommended).toBe(false);
    });

    it.each([[8, 40], [9, 50]])("does not recommend non-beneficial rates %s/%s", (input, output) => {
        const result = analyzeBatch(row, withRates(input, output));
        expect(result.eligible).toBe(true);
        expect(result.estimate!.monthlySavings).toBeLessThanOrEqual(0);
        expect(result.recommended).toBe(false);
    });

    it.each([
        ["openai/gpt-6.3-astra", 272000, 4, 20],
        ["openai/gpt-6.3-astra", 272000.1, 8, 30],
        ["anthropic/claude-haiku-5-5", 100000, 0.05, 0.25],
        ["anthropic/claude-haiku-5-5", 100001, 0.25, 1.25]
    ] as const)("applies the correct batch rates for %s at %s", (id, tokens, input, output) => {
        const result = analyzeBatch({ ...row, averageInputTokens: tokens }, findModelById(id)!);
        expect(result.batchPrices).toEqual({ input, output });
        expect(result.estimate!.savingsPercentage).toBeCloseTo(12.5);
    });

    it("handles a zero baseline", () => {
        const free = withRates(0, 0);
        free.pricing.standard = {input:0, output:0};
        expect(analyzeBatch(row, free)).toMatchObject({
            recommended: false, estimate: { monthlySavings: 0, annualSavings: 0, savingsPercentage: 0 }
        });
    });
});
