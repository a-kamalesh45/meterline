import type { AnalysisRequest } from "../schemas/analysis.schema.js";
import { findModelById, getAllModels } from "./catalogue.service.js";
import { prepareRecommendations } from "./cost-engine/recommendations.js";
import { fitsContext } from "./cost-engine/eligibility.js";
import { analyzeCaching } from "./cost-engine/caching.js";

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

export function analyze({ workloads, allowProviderSwitch, mode, costWeight, cacheHitRate }: AnalysisRequest) {
    const rank = prepareRecommendations(workloads, allowProviderSwitch);
    const lines = rank({ mode, costWeight }).map((line, index) => {
        const model = findModelById(line.baseline.modelId)!;
        const input = workloads[index];
        const warnings: string[] = [];
        if (model.availability === "preview") warnings.push("Current model is in preview.");
        if (!fitsContext(model.limits, input.averageInputTokens, input.averageOutputTokens)) {
            warnings.push("Current model token limits are exceeded or unverified. Baseline is a cost estimate only.");
        }
        const caching = analyzeCaching(input, model, cacheHitRate);
        return { ...line, warnings, qualityTier: model.quality[input.taskType], caching };
    });
    return {
        currency: "USD",
        baseline: {
            monthlyCost: lines.reduce((sum, line) => sum + line.baseline.monthlyCost, 0),
            annualCost: lines.reduce((sum, line) => sum + line.baseline.annualCost, 0)
        },
        modelSwitchSavings: {
            monthly: lines.reduce((sum, line) => sum + (line.alternatives[0]?.monthlySavings ?? 0), 0),
            annual: lines.reduce((sum, line) => sum + (line.alternatives[0]?.annualSavings ?? 0), 0)
        },
        assumptions: [
            "USD list prices at peak rates. Average input length determines long-context pricing.",
            "Model switching assumes unchanged token usage. Quality tiers are estimates.",
            "Current-model caching is separate from model switching. Do not add these savings.",
            "Batching, routing and committed capacity are not calculated."
        ],
        workloads: lines
    };
}
