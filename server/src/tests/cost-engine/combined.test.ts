import { describe, expect, it } from "vitest";
import type { Workload } from "../../schemas/workload.schema.js";
import { analyze } from "../../services/analysis.service.js";
import { findModelById } from "../../services/catalogue.service.js";
import { optimizeSegment, evaluatePlan, committedSavings } from "../../services/cost-engine/combined.js";

const line: Workload = {
    provider: "openai", model: "gpt-6.3-astra", taskType: "chat", qualityRequirement: "cheapest",
    requestsPerMonth: 1000, averageInputTokens: 4000, averageOutputTokens: 200,
    repeatedPrefixShare: 0.5, batchEligibleShare: 0.5
};
const request = { workloads: [line], mode: "balanced" as const, allowProviderSwitch: false,
    routingShare: 0.2, costWeight: 0.5, cacheHitRate: 0.8 };
const astra = findModelById("openai/gpt-6.3-astra")!;
const luna = findModelById("openai/gpt-6-luna")!;
const nano = findModelById("mistral/mistral-5-nano")!;
const lite = findModelById("google/gemini-3.1-flash-lite")!;

describe("combined scenario search", () => {
    it("attributes switch, batch, verified cache reads and writes, then commitment", () => {
        const plan = analyze(request).workloads[0].combined;
        expect(plan.allocation).toBe("switch");
        expect(plan.segments[0]).toMatchObject({modelId:luna.id, batch:true, standardCache:true, batchCache:true});
        expect(plan.afterAllocation).toBeCloseTo(0.5, 12);
        expect(plan.afterBatch).toBeCloseTo(0.375, 12);
        // Standard half: .10 regular + .008 reads + .025 writes + .05 output.
        // Batch half: .05 regular + .004 reads + .0125 writes + .025 output.
        expect(plan.tokens).toBeCloseTo(0.2745, 12);
        expect(plan.contributions.switching).toBeCloseTo(39.5, 12);
        expect(plan.contributions.routing).toBe(0);
        expect(plan.contributions.batching).toBeCloseTo(0.125, 12);
        expect(plan.contributions.caching).toBeCloseTo(0.1005, 12);
        expect(plan.contributions.committedCapacity).toBeCloseTo(0.0549, 12);
        expect(plan.final.monthlySavings).toBeCloseTo(39.7804, 12);
        expect(plan.final.savingsPercentage).toBeCloseTo(99.451, 10);
    });

    it("keeps a no-change fallback and still shows the assignment discount", () => {
        const result = analyze({...request,workloads:[{...line,model:luna.id,batchEligibleShare:0,repeatedPrefixShare:0}]});
        expect(result.workloads[0].combined.allocation).toBe("keep");
        expect(result.combined.technical.monthlySavings).toBe(0);
        expect(result.combined.final.monthlyCost).toBeCloseTo(0.4);
        expect(result.combined.contributions.committedCapacity).toBeCloseTo(0.1);
    });

    it("recalculates independent routing segments without assigning a full switch", () => {
        const retained = optimizeSegment(line, astra, 0.8, 0.8);
        const routed = optimizeSegment(line, luna, 0.2, 0.8);
        const plan = evaluatePlan(40, "route", [retained, routed]);
        expect(retained.requests).toBe(800);
        expect(routed.requests).toBe(200);
        expect(retained.tokens).toBeCloseTo(17.184, 12);
        expect(routed.tokens).toBeCloseTo(0.0549, 12);
        expect(plan.contributions.routing).toBeCloseTo(7.9, 12);
        expect(plan.contributions.switching).toBe(0);
        expect(plan.final.monthlyCost).toBeCloseTo(13.79112, 12);
    });

    it("uses caching only on standard traffic when batch stacking is unverified", () => {
        const plan = optimizeSegment(line, nano, 1, 0.8);
        expect(plan).toMatchObject({standardCache:true,batch:true,batchCache:false});
        expect(plan.rejected.join(" ")).toMatch(/verified/);
        // 1,984 eligible tokens per request after rounding down to 64-token blocks.
        expect(plan.tokens).toBeCloseTo(0.286592, 12);
        const full = optimizeSegment({...line,batchEligibleShare:1},nano,1,0.8);
        expect(full.standardCache).toBe(false);
        expect(full.batchCache).toBe(false);
    });

    it("disables batch when standard caching alone is cheaper", () => {
        const result = optimizeSegment({...line,repeatedPrefixShare:1,averageOutputTokens:0},nano,1,1);
        expect(result.batch).toBe(false);
        expect(result.tokens).toBeCloseTo(0.05296, 10);
    });

    it("applies long context once under the selected batch and cache rates", () => {
        const result = optimizeSegment({...line,averageInputTokens:300000,batchEligibleShare:1},astra,1,1);
        // 150M regular at 8, 150M cached at .4, .2M output at 30.
        expect(result.tokens).toBeCloseTo(1266);
    });

    it("charges one shared storage instance per model, excluding storage from the discount", () => {
        // Synthetic processing eligibility and cache minima, never written into the catalogue.
        const pricing = lite.pricing;
        const fixture = {...astra,pricing:{...pricing,
            caching:{...pricing.caching!,minimumPrefixTokens:1},
            batch:{...pricing.batch!,caching:{...pricing.batch!.caching!,minimumPrefixTokens:1}}
        }};
        const busy = {...line,requestsPerMonth:100000};
        const segment = optimizeSegment(busy,fixture,1,0.8);
        expect(segment).toMatchObject({standardCache:true,batchCache:true,batch:true});
        expect(segment.storage).toBeCloseTo(1.46, 12);
        expect(segment.finalCost).toBeCloseTo(segment.tokens * 0.8 + 1.46, 12);
        const other = {...fixture, id:luna.id};
        const split = evaluatePlan(130,"route",[optimizeSegment(busy,fixture,0.5,0.8),
            optimizeSegment(busy,other,0.5,0.8)]);
        expect(split.storage).toBeCloseTo(2.92, 12);
        expect(split.contributions.committedCapacity).toBeCloseTo(committedSavings(split.tokens),12);
    });

    it("does not relax quality requirements", () => {
        const report = analyze({...request,workloads:[{...line,qualityRequirement:"frontier"}]});
        expect(report.workloads[0].combined.allocation).toBe("keep");
        expect(report.combined.technical.monthlyCost).toBeCloseTo(21.48, 12);
    });

    it("resolves equal-cost model ties by ID regardless of alternative ranking", () => {
        const config = {...request,allowProviderSwitch:true,workloads:[{...line,averageOutputTokens:0,
            repeatedPrefixShare:0,batchEligibleShare:0}]};
        const first = analyze(config).workloads[0].combined;
        expect(first.segments[0].modelId).toBe("anthropic/claude-haiku-5-5");
        expect(analyze({...config,mode:"quality-first"}).workloads[0].combined).toEqual(first);
    });

    it("checks the full provider pool and reconciles project and line totals", () => {
        const report = analyze({...request,allowProviderSwitch:true,mode:"quality-first",workloads:[
            line, {...line,model:luna.id}, {...line,provider:"google",model:lite.id}
        ]});
        const first = report.workloads[0];
        expect(first.alternatives.map(item=>item.modelId)).not.toContain(first.combined.segments[0].modelId);
        expect(report.combined.final.monthlyCost).toBeCloseTo(
            report.workloads.reduce((sum,w)=>sum+w.combined.final.monthlyCost,0),12);
        for (const plan of [report.combined,...report.workloads.map(w=>w.combined)]) {
            expect(plan.final.monthlySavings).toBeGreaterThanOrEqual(0);
            expect(plan.technical.monthlySavings).toBeGreaterThanOrEqual(0);
            expect(Object.values(plan.contributions).reduce((a,b)=>a+b,0)).toBeCloseTo(plan.final.monthlySavings,10);
            expect(plan.final.annualSavings).toBeCloseTo(plan.final.monthlySavings*12,10);
        }
    });
});
