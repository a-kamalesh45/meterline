import { once } from "node:events";
import { beforeAll, afterAll, describe, expect, it, vi } from "vitest";
import app from "../app.js";
import * as service from "../services/analysis.service.js";

vi.mock("../config/env.js", () => ({ env: { CLIENT_URL: "http://localhost:3000" } }));

const server = app.listen(0, "127.0.0.1");
let url: string;
beforeAll(async () => {
    if (!server.listening) await once(server, "listening");
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("Missing test port");
    url = `http://127.0.0.1:${address.port}/api`;
});
afterAll(() => { server.close(); });

const line = {
    provider: "openai", model: "gpt-6.3-astra", requestsPerMonth: 1000,
    averageInputTokens: 1000, averageOutputTokens: 200, taskType: "chat",
    qualityRequirement: "cheapest", repeatedPrefixShare: 0, batchEligibleShare: 0
};
const body = { workloads: [line], allowProviderSwitch: false, mode: "balanced" };
async function post(value: unknown, status = 200) {
    const response = await fetch(url + "/analysis", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: typeof value === "string" ? value : JSON.stringify(value)
    });
    expect(response.status).toBe(status);
    const result = await response.json() as { success: boolean; data: ReturnType<typeof service.analyze>; error: { message: string; issues: unknown[] } };
    expect(result.success).toBe(status === 200);
    return result;
}

describe("Meterline HTTP API", () => {
    it("recalculates the complete plan independently of the ranked switch list", async () => {
        const request = { ...body, workloads: [{ ...line, averageInputTokens: 4000,
            repeatedPrefixShare: 0.5, batchEligibleShare: 0.5 }] };
        const { data } = await post(request);
        expect(data.workloads[0].alternatives[0].modelId).toBe("openai/gpt-6.1-terra");
        expect(data.workloads[0].combined.segments[0].modelId).toBe("openai/gpt-6-luna");
        expect(data.combined.technical.monthlyCost).toBeCloseTo(0.2745, 10);
        expect(data.combined.final.monthlyCost).toBeCloseTo(0.2196, 10);
        expect(data.combined.final.annualSavings).toBeCloseTo(477.3648, 10);
        const cold = await post({ ...request, cacheHitRate: 0 });
        expect(cold.data.combined.final.monthlyCost).toBeCloseTo(0.30, 10);
        const large = await post({ ...request, workloads: [{ ...request.workloads[0], requestsPerMonth: 100000 }] });
        expect(large.data.combined.final.monthlySavings).toBeGreaterThan(1000);
    });
    it("routes each workload independently of ranking and other savings", async () => {
        const request = { ...body, workloads: [line, { ...line, model: "gpt-6-luna" }] };
        const { data } = await post(request);
        expect(data.workloads[0].routing).toMatchObject({ routingShare: 0.2, routedRequests: 200 });
        expect(data.workloads[1].routing).toMatchObject({ workloadIndex: 1, target: null });
        const full = await post({ ...request, routingShare: 1 });
        expect(full.data.workloads[0].routing.status).toBe("complete-switch");
        expect(full.data.modelSwitchSavings).toEqual(data.modelSwitchSavings);
        const ranked = await post({ ...request, mode: "quality-first" });
        expect(ranked.data.workloads[0].routing).toEqual(data.workloads[0].routing);
    });

    it.each([-0.1, 1.01, "20", null])("rejects routing share %j", async routingShare => {
        await post({ ...body, routingShare }, 400);
    });
    it("returns independent batch scenarios for multiple workloads", async () => {
        const input = { ...line, averageInputTokens: 4000, repeatedPrefixShare: 0.5 };
        const { data } = await post({ ...body, workloads: [input, { ...input, batchEligibleShare: 0.5 }] });
        const [standard, partial] = data.workloads;
        expect(standard.batch.estimate).toBeNull();
        expect(partial.batch.estimate).toMatchObject({
            monthlyCost: 30, monthlySavings: 10, annualSavings: 120
        });
        expect(partial.caching).toEqual(standard.caching);
        expect(partial.alternatives).toEqual(standard.alternatives);
        expect(data.baseline.monthlyCost).toBe(80);
    });
    it("returns separate caching scenarios without changing switch savings", async () => {
        const request = { ...body, workloads: [
            { ...line, averageInputTokens: 4000, repeatedPrefixShare: 0.5 }, line
        ] };
        const { data } = await post(request);
        expect(data.workloads[0].caching.cacheHitRate).toBe(0.8);
        expect(data.workloads[0].caching.estimate!.monthlySavings).toBeCloseTo(11.36);
        expect(data.workloads[1].caching.applicable).toBe(false);
        const cold = await post({ ...request, cacheHitRate: 0 });
        expect(cold.data.workloads[0].caching.recommended).toBe(false);
        expect(cold.data.modelSwitchSavings).toEqual(data.modelSwitchSavings);
        const warm = await post({ ...request, cacheHitRate: 1 });
        expect(warm.data.workloads[0].caching.estimate!.monthlySavings).toBeCloseTo(15.2);
    });

    it.each([-0.01, 1.01, null, "80"])("rejects cache hit rate %j", async cacheHitRate => {
        await post({ ...body, cacheHitRate }, 400);
    });
    it("serves health and the catalogue with configured CORS", async () => {
        const health = await fetch(url + "/health");
        expect(await health.json()).toMatchObject({data:{status:"ok"}});
        const response = await fetch(url + "/models");
        expect(response.headers.get("access-control-allow-origin")).toBe("http://localhost:3000");
        const { data } = await response.json() as {data: ReturnType<typeof service.listModels>};
        expect(data).toHaveLength(21);
        expect(data[0]).toMatchObject({ quality: { chat: "frontier" }, limits: { contextWindow: 1050000 },
            features: { batch: true }, preview: false });
    });

    it("aggregates one winner per line and warns about preview baselines", async () => {
        const { data } = await post({ ...body, mode: "cost-first", workloads: [line, line] });
        expect(data.baseline).toEqual({ monthlyCost: 32, annualCost: 384 });
        expect(data.modelSwitchSavings.monthly).toBe(31.6);
        expect(data.modelSwitchSavings.annual).toBeCloseTo(379.2);
        const preview = await post({ ...body, workloads: [{ ...line, provider: "mistral", model: "mistral-5-nano" }] });
        expect(preview.data.workloads[0].warnings.join()).toContain("preview");
    });

    it.each([
        ["balanced", undefined, "gpt-6.1-terra"], ["balanced", 1, "gpt-6-luna"],
        ["cost-first", 0, "gpt-6-luna"], ["quality-first", 1, "gpt-6.1-terra"]
    ])("ranks %s with weight %s", async (mode, costWeight, id) => {
        const { data } = await post({ ...body, mode, costWeight });
        const choices = data.workloads[0].alternatives;
        expect(choices).toHaveLength(3);
        expect(choices[0].modelId).toBe("openai/" + id);
        if (costWeight === undefined) expect(choices[0].balancedScore).toBe(0.6875);
    });

    it("only switches providers with permission", async () => {
        const request = { ...body, workloads: [{ ...line, qualityRequirement: "frontier" }] };
        const same = await post(request);
        expect(same.data.workloads[0].alternatives).toEqual([]);
        expect(same.data.modelSwitchSavings.monthly).toBe(0);
        const cross = await post({ ...request, allowProviderSwitch: true });
        expect(cross.data.workloads[0].alternatives[0].providerSwitch).toBe(true);
    });

    it.each([{ workloads: [] }, { workloads: [{ ...line, model: "unknown" }] },
        { mode: "bad" }, { costWeight: 2 }, { allowProviderSwitch: "yes" }])("rejects %j", async invalid => {
        expect((await post({ ...body, ...invalid }, 400)).error.issues.length).toBeGreaterThan(0);
    });

    it("sanitizes parser, overflow and internal errors", async () => {
        expect((await post("{", 400)).error.message).toBeTruthy();
        await post({ ...body, workloads: [{ ...line, averageInputTokens: 1e308 }] }, 422);
        const spy = vi.spyOn(service, "analyze").mockImplementationOnce(() => { throw new Error("private"); });
        expect((await post(body, 500)).error).toEqual({ message: "Unable to process request." });
        spy.mockRestore();
    });
});

