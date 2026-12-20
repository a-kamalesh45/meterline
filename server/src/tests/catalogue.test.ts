import { describe, expect, it } from "vitest";
import { workloadSchema, workloadsSchema } from "../schemas/workload.schema.js";
import { findModelById, getAllModels, getModelsByProvider, isValidProviderModel } from "../services/catalogue.service.js";

describe("workload catalogue validation", () => {
    const workload = {
        requestsPerMonth: 1,
        averageInputTokens: 1,
        averageOutputTokens: 0,
        taskType: "chat",
        qualityRequirement: "good-enough",
        repeatedPrefixShare: 0,
        batchEligibleShare: 1
    };

    it("accepts both identifiers for every matching provider", () => {
        for (const { provider, id, apiModelId } of getAllModels()) {
            for (const model of [id, apiModelId]) {
                expect(workloadSchema.safeParse({ ...workload, provider, model }).success).toBe(true);
            }
        }
    });

    it.each([
        ["anthropic", "openai/gpt-6-luna"],
        ["anthropic", "gpt-6-luna"],
        ["unknown", "gpt-6-luna"],
        ["openai", "not-a-model"]
    ])("rejects %s with %s at the model field", (provider, model) => {
        const result = workloadsSchema.safeParse([{ ...workload, provider, model }]);
        expect(result.error?.issues[0].path).toEqual([0, "model"]);
    });
});

describe("model catalogue", () => {
    it("has 21 unique models across the six approved providers", () => {
        const models = getAllModels();
        expect(models).toHaveLength(21);
        expect(new Set(models.map((model) => model.id)).size).toBe(21);
        expect(new Set(models.map((model) => model.provider)).size).toBe(6);
        for (const model of models) {
            expect(model.id).toBe(`${model.provider}/${model.apiModelId}`);
            expect(model.pricing.standard.input).toBeGreaterThanOrEqual(0);
            expect(model.pricing.standard.output).toBeGreaterThanOrEqual(0);
            expect(model.pricingSource).toMatch(/^https:\/\//);
            expect(model.lastVerified).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        }
    });

    it("validates both forms of model identifiers and rejects wrong providers", () => {
        expect(isValidProviderModel("openai", "gpt-6-luna")).toBe(true);
        expect(isValidProviderModel("openai", "openai/gpt-6-luna")).toBe(true);
        expect(isValidProviderModel("anthropic", "openai/gpt-6-luna")).toBe(false);
        expect(isValidProviderModel("openai", "not-a-model")).toBe(false);
        expect(findModelById("not-a-model")).toBeUndefined();
    });

    it("does not duplicate DeepSeek aliases or invent a third direct model", () => {
        expect(getModelsByProvider("deepseek")).toHaveLength(2);
        expect(isValidProviderModel("deepseek", "deepseek-v4-flash")).toBe(false);
    });

    it("preserves OpenAI batch caching and long-context prices", () => {
        const pricing = findModelById("openai/gpt-6.3-astra")!.pricing;
        expect(pricing.standard).toEqual({ input: 8, output: 40 });
        expect(pricing.caching?.writeOptions).toEqual([
            { durationSeconds: 1800, price: 10 },
            { durationSeconds: 43200, price: 20 }
        ]);
        expect(pricing.batch?.caching?.read).toBe(0.2);
        expect(pricing.longContext?.thresholdInputTokens).toBe(272000);
    });

    it("preserves Google cache storage and scheduled pricing changes", () => {
        const lite = findModelById("google/gemini-3.1-flash-lite")!.pricing;
        expect(lite.caching?.storagePerMillionTokensHour).toBe(1);
        expect(lite.batch?.caching?.storagePerMillionTokensHour).toBe(0.5);
        const carbon = findModelById("google/gemini-4-carbon")!.pricing;
        expect(carbon.upcomingCacheWrite?.effectiveDate).toBe("2027-01-12");
        expect(carbon.caching?.writeOptions).toBeNull();
    });

    it("does not imply that unsupported cache or batch discounts are free", () => {
        const qwen = findModelById("together/Qwen/Qwen3.5-9B")!.pricing;
        expect(qwen.caching).toBeNull();
        expect(qwen.batch?.input).toBe(qwen.standard.input);
        expect(qwen.batch?.output).toBe(qwen.standard.output);
        const deepseek = findModelById("deepseek/deepseek-flash")!.pricing;
        expect(deepseek.batch).toBeNull();
        expect(deepseek.offPeak?.standard.input).toBe(0.15);
    });

    it("keeps task ratings separate from pricing", () => {
        for (const model of getAllModels()) {
            expect(model.pricing).not.toHaveProperty("quality");
        }
    });
});
