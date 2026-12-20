import { describe, expect, it } from "vitest";
import { taskTypeSchema } from "../schemas/workload.schema.js";
import { findModelById, getAllModels } from "../services/catalogue.service.js";
import { getEligibleAlternatives, meetsQualityRequirement } from "../services/quality.service.js";

describe("task quality", () => {
    it.each(getAllModels())("covers every task for $id", model => {
        expect(Object.keys(model.quality).sort()).toEqual([...taskTypeSchema.options].sort());
        for (const task of taskTypeSchema.options) {
            const tier = model.quality[task];
            expect(["frontier", "good", "basic", null]).toContain(tier);
            expect(meetsQualityRequirement(model, task, "frontier")).toBe(tier === "frontier");
            expect(meetsQualityRequirement(model, task, "good-enough")).toBe(
                tier === "frontier" || tier === "good"
            );
            expect(meetsQualityRequirement(model, task, "cheapest")).toBe(tier !== null);
        }
    });

    const luna = findModelById("openai/gpt-6-luna")!;

    it("distinguishes tasks on the same model", () => {
        expect(meetsQualityRequirement(luna, "classification-extraction", "good-enough")).toBe(true);
        expect(meetsQualityRequirement(luna, "chat", "good-enough")).toBe(false);
        expect(meetsQualityRequirement(luna, "chat", "cheapest")).toBe(true);
        expect(meetsQualityRequirement(luna, "rag-qa", "cheapest")).toBe(false);
    });

    it("returns no candidates when frontier summaries are unavailable", () => {
        expect(getEligibleAlternatives({
            provider: luna.provider, model: luna.id,
            taskType: "summarization", qualityRequirement: "frontier"
        })).toEqual([]);
    });

    it("keeps an unrated baseline accessible and excludes unrated alternatives", () => {
        const candidates = getEligibleAlternatives({
            provider: luna.provider, model: luna.apiModelId,
            taskType: "rag-qa", qualityRequirement: "cheapest"
        });
        expect(findModelById(luna.id)).toBe(luna);
        expect(candidates.length).toBeGreaterThan(0);
        expect(candidates.every(m => m.quality["rag-qa"] !== null)).toBe(true);
    });

    it("excludes the current model with either identifier, including nested API IDs", () => {
        const current = findModelById("together/Qwen/Qwen3.5-9B")!;
        for (const model of [current.id, current.apiModelId]) {
            const candidates = getEligibleAlternatives({
                provider: current.provider, model, taskType: "chat", qualityRequirement: "good-enough"
            });
            expect(candidates).not.toContain(current);
            expect(candidates).not.toContain(luna);
            expect(candidates).toContain(findModelById("openai/gpt-6.3-astra"));
        }
    });
});
