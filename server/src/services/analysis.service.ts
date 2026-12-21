import type { AnalysisRequest } from "../schemas/analysis.schema.js";
import { findModelById, getAllModels } from "./catalogue.service.js";
import { prepareCandidatePools, rankPool } from "./cost-engine/recommendations.js";
import { analyzeRouting } from "./cost-engine/routing.js";
import { fitsContext } from "./cost-engine/eligibility.js";
import { analyzeCaching } from "./cost-engine/caching.js";
import { analyzeBatch } from "./cost-engine/batch.js";
import { aggregatePlans, combinedPlan } from "./cost-engine/combined.js";

const providerNames = {
    openai: "OpenAI", anthropic: "Anthropic", google: "Google",
    mistral: "Mistral", deepseek: "DeepSeek", together: "Together AI"
};

export function listModels() {
    return getAllModels().map(model => ({
        ...model,
        providerName: providerNames[model.provider],
        preview: model.availability === "preview",
        features: {
            caching: !!model.pricing.caching,
            batch: !!model.pricing.batch,
            longContext: !!model.pricing.longContext,
            offPeak: !!model.pricing.offPeak
        }
    }));
}

export function analyze({ workloads, allowProviderSwitch, mode, costWeight, cacheHitRate, routingShare }: AnalysisRequest) {
    const pools = prepareCandidatePools(workloads, allowProviderSwitch);
    const lines = pools.map((pool, index) => {
        const line = rankPool(pool, { mode, costWeight });
        const model = findModelById(line.baseline.modelId)!;
        const input = workloads[index];
        const warnings: string[] = [];
        if (model.availability === "preview") warnings.push("Current model is in preview.");
        if (!fitsContext(model.limits, input.averageInputTokens, input.averageOutputTokens)) {
            warnings.push("Current model token limits are exceeded or unverified. Baseline is a cost estimate only.");
        }
        const caching = analyzeCaching(input, model, cacheHitRate);
        const batch = analyzeBatch(input, model);
        const routing = analyzeRouting(input, pool, index, routingShare);
        const combined = combinedPlan(input, model, line.baseline.monthlyCost, allowProviderSwitch, routingShare, cacheHitRate);
        return { ...line, warnings, qualityTier: model.quality[input.taskType], caching, batch, routing, combined };
    });
    const monthlyCost = lines.reduce((sum, line) => sum + line.baseline.monthlyCost, 0);
    return {
        currency: "USD",
        combined: aggregatePlans(lines.map(line => line.combined), monthlyCost),
        baseline: {
            monthlyCost,
            annualCost: lines.reduce((sum, line) => sum + line.baseline.annualCost, 0)
        },
        modelSwitchSavings: {
            monthly: lines.reduce((sum, line) => sum + (line.alternatives[0]?.monthlySavings ?? 0), 0),
            annual: lines.reduce((sum, line) => sum + (line.alternatives[0]?.annualSavings ?? 0), 0)
        },
        assumptions: [
            "USD list prices at peak rates. Average input length determines long-context pricing.",
            "Model switching assumes unchanged token usage. Quality tiers are estimates.",
            "Routing, batch processing, caching and model switching are standalone estimates. Do not add their savings.",
            "Routed segments inherit the same batch and prefix shares. Each model has its own independent cache.",
            "The hypothetical 20% Meterline discount applies to remaining token costs only. Availability and stacking are assumed, not verified contract terms."
        ],
        workloads: lines
    };
}
