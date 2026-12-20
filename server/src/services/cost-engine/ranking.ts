import type { QualityTier } from "../../types/model.types.js";
import type { Candidate, RankingOptions, Recommendation } from "../../types/recommendation.types.js";

const ordinal: Record<QualityTier, number> = { frontier: 1, good: 0.5, basic: 0 };

export function rankCandidates(candidates: readonly Candidate[], options: RankingOptions): Recommendation[] {
    const { mode, costWeight = 0.5 } = options;
    if (!Number.isFinite(costWeight) || costWeight < 0 || costWeight > 1) {
        throw new RangeError("costWeight must be between 0 and 1");
    }
    const reasons = {
        "cost-first": "Lowest monthly cost first",
        "quality-first": "Highest task quality tier first",
        balanced: `Balanced ranking with cost weight ${costWeight}`
    };
    if (!Object.hasOwn(reasons, mode)) throw new RangeError("Unknown ranking mode");

    const ranked: Recommendation[] = candidates.map(candidate => ({
        ...candidate,
        warnings: [...candidate.warnings],
        reason: `${reasons[mode]}. Meets the requested quality and reduces estimated monthly cost.`,
        ...(mode === "balanced" && {
            balancedScore: costWeight * candidate.savingsRatio +
                (1 - costWeight) * ordinal[candidate.qualityTier]
        })
    }));

    return ranked.sort((a, b) => {
        const cost = a.monthlyCost - b.monthlyCost;
        const quality = ordinal[b.qualityTier] - ordinal[a.qualityTier];
        const primary = mode === "balanced" ? b.balancedScore! - a.balancedScore! :
            mode === "quality-first" ? quality : cost;
        return primary || cost || quality || (a.modelId < b.modelId ? -1 : a.modelId > b.modelId ? 1 : 0);
    }).slice(0, 3);
}
