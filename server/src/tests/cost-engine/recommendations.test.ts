import { describe, expect, it } from "vitest";
import type { Workload } from "../../schemas/workload.schema.js";
import type { Candidate } from "../../types/recommendation.types.js";
import { eligibleModels, fitsContext } from "../../services/cost-engine/eligibility.js";
import { rankCandidates } from "../../services/cost-engine/ranking.js";
import { calculateSavings, prepareRecommendations } from "../../services/cost-engine/recommendations.js";

const workload: Workload = {
    provider: "openai", model: "gpt-6.3-astra", requestsPerMonth: 1000,
    averageInputTokens: 1000, averageOutputTokens: 200,
    taskType: "chat", qualityRequirement: "cheapest", repeatedPrefixShare: 0, batchEligibleShare: 0
};
const cost = { mode: "cost-first" } as const;
const quality = { mode: "quality-first" } as const;
const balanced = { mode: "balanced" } as const;

describe("model eligibility", () => {
    it("checks shared totals, distinct input caps and output limits inclusively", () => {
        const limits = { mode: "shared", contextWindow: 100, maxInputTokens: 95, maxOutputTokens: 20 } as const;
        expect(fitsContext(limits, 80, 20)).toBe(true);
        expect(fitsContext(limits, 80.1, 20)).toBe(false);
        expect(fitsContext(limits, 96, 0)).toBe(false);
        expect(fitsContext(limits, 1, 21)).toBe(false);
        expect(fitsContext({ ...limits, mode: "separate" }, 95, 20)).toBe(true);
        expect(fitsContext({ ...limits, mode: "separate" }, 96, 20)).toBe(false);
        expect(fitsContext({ ...limits, mode: "separate", maxInputTokens: null }, 1, 0)).toBe(false);
        for (const key of ["mode", "contextWindow", "maxOutputTokens"]) {
            expect(fitsContext({ ...limits, [key]: null }, 1, 0)).toBe(false);
        }
    });

    it("honors switching and task quality and excludes unknown limits", () => {
        const same = eligibleModels(workload, false);
        expect(same).toHaveLength(3);
        expect(same.every(m => m.provider === "openai" && m.apiModelId !== workload.model)).toBe(true);
        const cross = eligibleModels(workload, true);
        expect(cross.some(m => m.provider === "google")).toBe(true);
        expect(cross.every(m => m.limits.maxOutputTokens !== null)).toBe(true);
        const rag = eligibleModels({ ...workload, taskType: "rag-qa" }, false);
        expect(rag.some(m => m.apiModelId === "gpt-6-luna")).toBe(false);
        expect(eligibleModels({ ...workload, qualityRequirement: "frontier" }, false)).toEqual([]);
    });

    it("allows unknown-limit baselines and warns about preview replacements", () => {
        const [result] = prepareRecommendations([{
            ...workload, provider: "mistral", model: "mistral-large-4-0", taskType: "agentic-multi-step"
        }], false)(cost);
        expect(result.baseline.monthlyCost).toBeCloseTo(1.12);
        expect(result.alternatives).toHaveLength(2);
        for (const candidate of result.alternatives) {
            expect(candidate.warnings.join(" ")).toMatch(/Preview/);
        }
    });

    it("flags long decoding and migration", () => {
        const [result] = prepareRecommendations([{ ...workload, qualityRequirement: "frontier", averageOutputTokens: 140000 }], true)(cost);
        const google = result.alternatives.find(m => m.provider === "google");
        expect(google?.providerSwitch).toBe(true);
        expect(google?.warnings.join(" ")).toMatch(/long decoding/);
    });
});

describe("recommendations", () => {
    const rank = prepareRecommendations([workload], false);
    const candidates = rank(cost)[0].alternatives;
    const ids = (rows: Candidate[]) => rows.map(row => row.modelId);

    it("calculates savings and orders by price", () => {
        expect(ids(candidates)).toEqual(["openai/gpt-6-luna", "openai/gpt-6.1-terra", "openai/gpt-6.2-sol"]);
        expect(candidates[0]).toMatchObject({
            monthlyCost: 0.2, monthlySavings: 15.8, savingsRatio: 0.9875,
            savingsPercentage: 98.75, providerSwitch: false
        });
        expect(candidates[0].annualSavings).toBeCloseTo(189.6, 12);
        expect(candidates[0].annualCost).toBeCloseTo(2.4, 12);
        expect(candidates[0]).not.toHaveProperty("balancedScore");
    });

    it("applies ordinal weights and extreme priorities", () => {
        const best = rank(quality)[0].alternatives;
        expect(best[0].modelId).toBe("openai/gpt-6.1-terra");
        expect(rank(balanced)[0].alternatives[0].balancedScore).toBe(0.6875);
        expect(rank({ ...balanced, costWeight: 0.9 })[0].alternatives[0].qualityTier).toBe("basic");
        expect(ids(rank({ ...balanced, costWeight: 0 })[0].alternatives)).toEqual(ids(best));
        expect(ids(rank({ ...balanced, costWeight: 1 })[0].alternatives)).toEqual(ids(candidates));
    });

    it("uses composite IDs to resolve exact ties independently of iteration order", () => {
        const a = { ...candidates[0], modelId: "openai/a" } as const;
        const b = { ...a, modelId: "openai/b" } as const;
        for (const options of [cost, quality, balanced]) {
            expect(ids(rankCandidates([b, a], options))).toEqual([a.modelId, b.modelId]);
        }
        expect(rankCandidates([a, { ...b, qualityTier: "good" }], cost)[0].modelId).toBe(b.modelId);
    });

    it("reranks the entire pool, limits output and preserves independent workload results", () => {
        const rerank = prepareRecommendations([workload, { ...workload, model: "gpt-6-luna" }], true);
        const first = rerank(cost);
        const second = rerank(quality);
        expect(first).toHaveLength(2);
        expect(first[0].alternatives).toHaveLength(3);
        expect(second[0].alternatives).toHaveLength(3);
        expect(second[0].alternatives.some(row => !ids(first[0].alternatives).includes(row.modelId))).toBe(true);
        expect(rerank(cost)).toEqual(first);
    });

    it("retains the baseline without lowering quality or allowing equal prices", () => {
        const [result] = prepareRecommendations([{ ...workload, qualityRequirement: "frontier" }], false)(cost);
        expect(result.baseline.modelId).toBe("openai/gpt-6.3-astra");
        expect(result.alternatives).toEqual([]);
        expect(result.reason).toMatch(/Keep/);
        expect(calculateSavings(0, 0)).toBeNull();
        expect(calculateSavings(4, 4)).toBeNull();
        expect(calculateSavings(4, 5)).toBeNull();
    });

    it.each([-1, 1.01, NaN, Infinity])("rejects invalid cost weight %s", costWeight => {
        expect(() => rank({ ...balanced, costWeight })).toThrow(RangeError);
    });
});
