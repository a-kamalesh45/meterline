import { expect, it } from "vitest";
import { analysisSchema } from "../schemas/analysis.schema.js";
import { extraction } from "../schemas/intake.schema.js";
import { findModelById } from "../services/catalogue.service.js";

const provided = (value: string | number) => ({ value, provenance: "provided", explanation: null });
const draft = {
    name: provided("Support"),
    provider: provided("openai"),
    model: provided("openai/gpt-6.3-astra"),
    requestsPerMonth: provided(2_000),
    averageInputTokens: provided(4_000),
    averageOutputTokens: provided(200),
    taskType: { value: "chat", provenance: "inferred", explanation: "Interactive support conversations." },
    qualityRequirement: provided("good-enough"),
    repeatedPrefixShare: provided(0.5),
    batchEligibleShare: { value: null, provenance: "missing", explanation: null },
};

it("preserves catalogue IDs, inferred explanations and missing fields in valid drafts", () => {
    const response = { workloads: [draft] };
    const parsed = extraction.parse(response);
    expect(parsed).toEqual(response);
    const row = parsed.workloads[0];
    expect(findModelById(row.model.value!)).toMatchObject({ provider: row.provider.value });
});

it("rejects unsupported models and invalid volumes before cost analysis", () => {
    const invalid = { ...draft, model: provided("openai/unknown"), requestsPerMonth: provided(-1) };
    const result = extraction.safeParse({ workloads: [invalid] });
    expect(result.success).toBe(false);
    expect(result.error?.issues.map(issue => issue.path)).toEqual(expect.arrayContaining([
        ["workloads", 0, "model", "value"],
        ["workloads", 0, "requestsPerMonth", "value"],
    ]));

    const settings = { mode: "balanced", allowProviderSwitch: false };
    expect(analysisSchema.safeParse({ ...settings, workloads: [invalid] }).success).toBe(false);
    // Even stripping extraction metadata and completing the missing field cannot bypass validation.
    const values = Object.fromEntries(Object.entries(invalid).map(([key, field]) => [key, field.value]));
    const input = { ...values, batchEligibleShare: 0 };
    expect(analysisSchema.safeParse({ ...settings, workloads: [input] }).success).toBe(false);
});
