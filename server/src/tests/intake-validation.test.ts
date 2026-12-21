import { afterEach, expect, it, vi } from "vitest";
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

vi.mock("../config/env.js", () => ({ env: {
    SUPABASE_SECRET_KEY: "test", GEMINI_API_KEY: "test-key", GEMINI_MODEL: "gemini-3.1-flash-lite",
    INTAKE_MAX_OUTPUT_TOKENS: 16384, DAILY_LLM_BUDGET_USD: "100",
} }));
const rpc = vi.fn((name: string) => ({
    abortSignal: async () => ({
        data: name === "consume_request" ? 0 : name === "reserve_llm" ? { status: "reserved", ticket: "11111111-1111-4111-8111-111111111111" } : true,
    }),
}));
vi.mock("../config/supabase.js", () => ({ supabase: { rpc } }));
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

it("sends the extraction schema to Gemini and accounts for thinking and cache tokens", async () => {
    const { extract } = await import("../services/intake.service.js");
    const { instructions } = await import("../services/intake.prompt.js");
    const fetchMock = vi.fn(async (_url: string, _init: RequestInit) => Response.json({
        candidates: [{ finishReason: "STOP", content: { parts: [{ text: JSON.stringify({ workloads: [draft] }) }] } }],
        usageMetadata: { promptTokenCount: 1000, cachedContentTokenCount: 200,
            candidatesTokenCount: 90, thoughtsTokenCount: 10, totalTokenCount: 1100 },
    }));
    fetchMock.mockResolvedValueOnce(Response.json({
        error: { code: 503, status: "UNAVAILABLE", message: "private-data" },
    }, { status: 503 }));
    const log = vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.stubGlobal("fetch", fetchMock);
    const description = "Support handles 2k requests a month";
    await expect(extract(description, AbortSignal.timeout(15000))).resolves.toEqual({ workloads: [draft], warnings: [] });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(log).toHaveBeenCalledWith("Gemini generation unavailable", expect.objectContaining({ retry: true }));
    expect(JSON.stringify(log.mock.calls)).not.toContain("private-data");
    expect(rpc.mock.calls.filter(([name]) => name === "reserve_llm")).toHaveLength(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toContain("gemini-3.1-flash-lite:generateContent");
    expect(JSON.parse(String(init.body))).toMatchObject({
        systemInstruction: { parts: [{ text: instructions }] },
        contents: [{ parts: [{ text: description }] }],
        generationConfig: { responseMimeType: "application/json",
            responseJsonSchema: { properties: { workloads: { type: "array", items: { type: "object" } } } } },
    });
    expect(JSON.parse(String(init.body)).generationConfig.responseJsonSchema.properties.workloads)
        .not.toHaveProperty("maxItems");
    expect(extraction.safeParse({ workloads: Array(21).fill(draft) }).success).toBe(false);
    expect(rpc).toHaveBeenCalledWith("reserve_llm", expect.objectContaining({ p_cap: 100_000_000 }));
    expect(rpc).toHaveBeenCalledWith("settle_llm", expect.objectContaining({
        p_micro: 355, p_input: 1000, p_cached: 200, p_output: 100, p_reasoning: 10,
    }));
});

it.each([
    [400, 503, "INTAKE_FAILED", "provider_credentials"],
    [429, 503, "PROVIDER_QUOTA", "provider_quota_exhausted"],
    [503, 503, "INTAKE_FAILED", "provider_unavailable"],
    [504, 504, "INTAKE_FAILED", "timeout"],
    [200, 503, "INTAKE_FAILED", "invalid_json"],
] as const)("preserves structured fallback for Gemini status %i", async (status, expected, code, reason) => {
    const { default: app } = await import("../app.js");
    const { once } = await import("node:events");
    const server = app.listen(0, "127.0.0.1");
    try {
        if (!server.listening) await once(server, "listening");
        const address = server.address();
        if (!address || typeof address === "string") throw new Error("Missing test port");
        const request = fetch;
        const log = vi.spyOn(console, "warn").mockImplementation(() => {});
        const provider = vi.fn(async () => Response.json(status === 200 ? {
            candidates: [{ finishReason: "STOP", content: { parts: [{ text: "invalid" }] } }],
            usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 1, totalTokenCount: 11 },
        } : { error: { code: status, message: "API_KEY_INVALID private-data" } }, { status }));
        vi.stubGlobal("fetch", provider);
        const response = await request("http://127.0.0.1:" + address.port + "/api/intake", {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ description: "private-data" }),
        });
        expect(response.status).toBe(expected);
        const body = await response.json();
        expect(body).toMatchObject({ success: false, error: { code, message: expect.stringContaining("structured input") } });
        expect(provider).toHaveBeenCalledTimes(status === 503 ? 3 : 1);
        expect(log).toHaveBeenCalledWith("Intake failed", expect.objectContaining({ reason }));
        expect(JSON.stringify([body, log.mock.calls])).not.toMatch(/private-data|test-key/);
    } finally {
        server.close();
    }
});
