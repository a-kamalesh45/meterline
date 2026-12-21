import { expect, it } from "vitest";
import type { Workload } from "../schemas/workload.schema.js";
import { analyze } from "../services/analysis.service.js";
import { findModelById } from "../services/catalogue.service.js";
import { calculateWorkloadBaseline } from "../services/cost-engine/baseline.js";
import { analyzeBatch } from "../services/cost-engine/batch.js";
import { analyzeCaching } from "../services/cost-engine/caching.js";
import { evaluatePlan, optimizeSegment } from "../services/cost-engine/combined.js";
import { prepareRecommendations } from "../services/cost-engine/recommendations.js";

const workload: Workload = {
    provider: "openai", model: "openai/gpt-6.3-astra",
    requestsPerMonth: 2_000, averageInputTokens: 4_000, averageOutputTokens: 200,
    taskType: "chat", qualityRequirement: "good-enough",
    repeatedPrefixShare: 0.5, batchEligibleShare: 0.25,
};
const astra = findModelById(workload.model)!;

it("prices monthly input and output and annualizes the baseline", () => {
    const cost = calculateWorkloadBaseline(workload);
    // 8M input at $8 and 0.4M output at $40 per million.
    expect(cost.monthlyInputCost).toBeCloseTo(64, 8);
    expect(cost.monthlyOutputCost).toBeCloseTo(16, 8);
    expect(cost.monthlyCost).toBeCloseTo(80, 8);
    expect(cost.annualCost).toBeCloseTo(960, 8);
});

it("selects the cheapest downgrade that meets the chat quality floor", () => {
    const rank = prepareRecommendations([workload], false);
    const [best] = rank({ mode: "cost-first" })[0].alternatives;
    // Luna is cheaper but basic. Terra costs 8 × $1 + 0.4 × $5.
    expect(best).toMatchObject({ modelId: "openai/gpt-6.1-terra", qualityTier: "good" });
    expect(best.monthlyCost).toBeCloseTo(10, 8);
    expect(best.monthlySavings).toBeCloseTo(70, 8);
    expect(best.annualSavings).toBeCloseTo(840, 8);
});

it("discounts only eligible prefix hits and keeps output at full price", () => {
    const { cacheHitRate, estimate } = analyzeCaching(workload, astra);
    expect(cacheHitRate).toBe(0.8);
    expect(estimate?.eligiblePrefixTokens).toBe(2_000);
    // 4M unique, 3.2M reads at $0.40 and 0.8M writes at $10.
    expect(estimate?.monthlyNonCacheableCost).toBeCloseTo(32, 8);
    expect(estimate?.monthlyCachedInputCost).toBeCloseTo(1.28, 8);
    expect(estimate?.monthlyMissCost).toBeCloseTo(8, 8);
    expect(estimate?.monthlyOutputCost).toBeCloseTo(16, 8);
    expect(estimate?.monthlyCost).toBeCloseTo(57.28, 8);
    expect(estimate?.monthlySavings).toBeCloseTo(22.72, 8);
});

it("applies batch pricing only to delay-tolerant requests", () => {
    const batch = analyzeBatch(workload, astra);
    expect(batch.standardRequests).toBe(1_500);
    expect(batch.batchRequests).toBe(500);
    expect(batch.estimate?.standardCost).toBeCloseTo(60, 8);
    expect(batch.estimate?.batchCost).toBeCloseTo(10, 8);
    expect(batch.estimate?.monthlyCost).toBeCloseTo(70, 8);
    expect(batch.estimate?.monthlySavings).toBeCloseTo(10, 8);
});

it("reconciles combined savings without double-counting switch and routing", () => {
    const report = analyze({
        workloads: [{ ...workload, qualityRequirement: "cheapest" }],
        mode: "cost-first", costWeight: 0.5, allowProviderSwitch: false,
        routingShare: 0.2, cacheHitRate: 0.8,
    });
    const { combined: plan, routing, caching, batch } = report.workloads[0];
    expect(routing.routedRequests).toBe(400);
    expect(routing.monthlySavings).toBeCloseTo(15.8, 8);
    expect(plan.allocation).toBe("switch");
    expect(plan.segments).toMatchObject([{ modelId: "openai/gpt-6-luna", requests: 2_000 }]);
    expect(plan.contributions.routing).toBe(0);
    expect(plan.contributions.switching).toBeCloseTo(79, 8);
    // Luna costs $1 before discounts. A quarter runs at half price.
    expect(plan.afterBatch).toBeCloseTo(0.875, 8);
    expect(plan.contributions.batching).toBeCloseTo(0.125, 8);
    // Cached Luna at standard rates costs $0.40 + $0.032 + $0.10 + $0.20.
    // Apply the 75/25 split once: $0.732 × 0.875 = $0.6405.
    expect(plan.contributions.caching).toBeCloseTo(0.2345, 8);
    expect(plan.technical.monthlyCost).toBeCloseTo(0.6405, 8);
    expect(plan.technical.monthlySavings).toBeCloseTo(79.3595, 8);
    const standalone = report.modelSwitchSavings.monthly + routing.monthlySavings
        + caching.estimate!.monthlySavings + batch.estimate!.monthlySavings;
    expect(standalone).toBeCloseTo(127.52, 8);
    expect(plan.technical.monthlySavings).not.toBeCloseTo(standalone, 8);
    expect(plan.contributions.committedCapacity).toBeCloseTo(0.1281, 8);
    expect(plan.final.monthlyCost).toBeCloseTo(0.5124, 8);
    expect(plan.final.monthlySavings).toBeCloseTo(79.4876, 8);
    expect(plan.final.monthlySavings).toBeCloseTo(report.baseline.monthlyCost - plan.final.monthlyCost, 8);
    const total = Object.values(report.combined.contributions).reduce((sum, value) => sum + value, 0);
    expect(total).toBeCloseTo(79.4876, 8);
});

it("applies the hypothetical commitment to remaining tokens and excludes storage", () => {
    // Simulate a known prefix minimum on a copy. Keep the real catalogue rates.
    const lite = findModelById("google/gemini-3.1-flash-lite")!;
    const model = { ...lite, pricing: { ...lite.pricing,
        caching: { ...lite.pricing.caching!, minimumPrefixTokens: 1_024 },
    } };
    const traffic = { ...workload, provider: lite.provider, model: lite.id,
        requestsPerMonth: 10_000, batchEligibleShare: 0 };
    const segment = optimizeSegment(traffic, model, 1, 0.8);
    // 24M full-price input + 16M cache reads + 2M output = $6 + $0.40 + $3.
    // A single 2,000-token prefix stored for 730 hours adds $1.46.
    const plan = evaluatePlan(13, "keep", [segment]);
    expect(plan.tokens).toBeCloseTo(9.4, 8);
    expect(plan.storage).toBeCloseTo(1.46, 8);
    expect(plan.technical.monthlySavings).toBeCloseTo(2.14, 8);
    expect(plan.contributions.committedCapacity).toBeCloseTo(1.88, 8);
    expect(plan.final.monthlyCost).toBeCloseTo(8.98, 8);
    expect(plan.final.monthlySavings).toBeCloseTo(4.02, 8);
});
