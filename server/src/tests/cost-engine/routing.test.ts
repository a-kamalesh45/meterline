import { describe, expect, it } from "vitest";
import type { Workload } from "../../schemas/workload.schema.js";
import { prepareCandidatePools } from "../../services/cost-engine/recommendations.js";
import { analyzeRouting } from "../../services/cost-engine/routing.js";

const base: Workload = {
    provider: "openai", model: "gpt-6.3-astra", requestsPerMonth: 1000,
    averageInputTokens: 1000, averageOutputTokens: 200,
    taskType: "chat", qualityRequirement: "cheapest", repeatedPrefixShare: 1, batchEligibleShare: 1
};

function route(changes: Partial<Workload> = {}, allowSwitch = false, share?: number) {
    const workload = { ...base, ...changes };
    const [pool] = prepareCandidatePools([workload], allowSwitch);
    return analyzeRouting(workload, pool, 0, share);
}

describe("standalone routing", () => {
    it("defaults to a 20% split using baseline rates", () => {
        const result = route();
        expect(result).toMatchObject({
            routingShare: 0.2, retainedRequests: 800, routedRequests: 200,
            status: "partial", recommended: true, originalMonthlyCost: 16,
            current: { qualityTier: "frontier" },
            target: { modelId: "openai/gpt-6-luna", qualityTier: "basic" }
        });
        expect(result.retainedCost).toBeCloseTo(12.8, 12);
        expect(result.routedCost).toBeCloseTo(0.04, 12);
        expect(result.monthlyCost).toBeCloseTo(12.84, 12);
        expect(result.monthlySavings).toBeCloseTo(3.16, 12);
        expect(result.annualSavings).toBeCloseTo(37.92, 12);
        expect(result.savingsPercentage).toBeCloseTo(19.75, 12);
    });

    it("keeps all traffic at zero and marks a complete switch at one", () => {
        expect(route({}, false, 0)).toMatchObject({
            status: "disabled", recommended: false, monthlyCost: 16, annualSavings: 0, routedRequests: 0
        });
        expect(route({}, false, 1)).toMatchObject({
            status: "complete-switch", retainedCost: 0, routedRequests: 1000, monthlyCost: 0.2
        });
    });

    it("keeps fractional monthly allocations", () => {
        expect(route({ requestsPerMonth: 3 }, false, 0.25)).toMatchObject({
            routedRequests: 0.75, retainedRequests: 2.25
        });
    });

    it("enforces category and task quality even with cheaper larger models", () => {
        expect(route({ qualityRequirement: "good-enough" }).target).toBeNull();
        expect(route({ qualityRequirement: "good-enough", taskType: "classification-extraction" })
            .target?.modelId).toBe("openai/gpt-6-luna");
        expect(route({ taskType: "rag-qa" }).target).toBeNull();
        expect(route({ qualityRequirement: "frontier" }, true).recommended).toBe(false);
    });

    it("blocks unknown or insufficient current quality for retained traffic", () => {
        const flash = { provider: "mistral", model: "mistral-5-flash" };
        expect(route(flash).reason).toMatch(/unknown/);
        expect(route(flash, false, 1).target?.modelId).toBe("mistral/mistral-5-nano");
        expect(route({ model: "gpt-6.2-sol", qualityRequirement: "frontier" }).reason).toMatch(/below/);
    });

    it("honors context and output caps and checks retained context", () => {
        expect(route({ averageOutputTokens: 128001 }).reason).toMatch(/limits/);
        expect(route({ averageOutputTokens: 128001 }, false, 1).target).toBeNull();
        expect(route({ averageInputTokens: 1049900 }, false, 1).target).toBeNull();
        expect(route({ averageInputTokens: 1049800 }, false, 1).target?.modelId).toBe("openai/gpt-6-luna");
    });

    it("honors provider preferences, selects the cheapest verified small model and warns", () => {
        const cross = route({}, true);
        expect(cross.target?.modelId).toBe("mistral/mistral-5-nano");
        expect(cross.providerSwitch).toBe(true);
        expect(cross.warnings.join(" ")).toMatch(/migration/);
        expect(cross.warnings.join(" ")).toMatch(/Preview/);
        expect(route().providerSwitch).toBe(false);
    });

    it("uses composite ID for equal price and tier", () => {
        expect(route({ averageOutputTokens: 0 }, true).target?.modelId).toBe("anthropic/claude-haiku-5-5");
    });

    it("retains the baseline if there is no cheaper small model", () => {
        expect(route({ model: "gpt-6-luna" })).toMatchObject({
            recommended: false, target: null, status: "unavailable", routedRequests: 0, monthlySavings: 0
        });
    });

    it("uses each model's long-context rates", () => {
        const result = route({ averageInputTokens: 300000 });
        expect(result.originalMonthlyCost).toBe(4812);
        expect(result.routedCost).toBeCloseTo(12.03);
    });

    it.each([-1, 1.1, Infinity, NaN])("rejects share %s", share => {
        expect(() => route({}, false, share)).toThrow(RangeError);
    });
});
