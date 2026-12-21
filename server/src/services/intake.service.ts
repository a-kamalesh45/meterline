import { setTimeout as delay } from "node:timers/promises";
import { ApiError, GoogleGenAI, ThinkingLevel } from "@google/genai";
import { z } from "zod";
import { env } from "../config/env.js";
import { outputLimit, reserve, settle } from "./intake-budget.js";
import { extraction } from "../schemas/intake.schema.js";
import { instructions } from "./intake.prompt.js";

const gemini = new GoogleGenAI({
    apiKey: env.GEMINI_API_KEY,
    vertexai: false,
    httpOptions: { retryOptions: { attempts: 1 } },
});
const responseJsonSchema = z.toJSONSchema(extraction, {
    override({ jsonSchema }) {
        // Avoid expanding 20 copies of the nested draft and large numeric ranges
        // in Gemini's constrained decoder. Zod still enforces every bound.
        delete jsonSchema.maxItems;
        delete jsonSchema.minimum;
        delete jsonSchema.maximum;
        delete jsonSchema.minLength;
        delete jsonSchema.maxLength;
        delete jsonSchema.exclusiveMinimum;
    },
});

export async function extract(description: string, signal: AbortSignal) {
    const started = performance.now();
    const ticket = await reserve(signal);
    signal.throwIfAborted();
    if (performance.now() - started >= 15000) throw new Error("Expired reservation");
    const generate = () => gemini.models.generateContent({
        model: env.GEMINI_MODEL,
        contents: description,
        config: {
            systemInstruction: instructions,
            responseMimeType: "application/json",
            responseJsonSchema,
            thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
            maxOutputTokens: outputLimit,
            abortSignal: signal,
        },
    });

    // Gemini does not bill HTTP 503s. Reuse the reservation only for explicit rejections.
    let response;
    for (let attempt = 1; ; attempt++) {
        signal.throwIfAborted();
        try {
            response = await generate();
            break;
        } catch (error) {
            if (!(error instanceof ApiError) || error.status !== 503) throw error;
            const elapsedMs = Math.round(performance.now() - started);
            const waitMs = 500 * 2 ** (attempt - 1) + Math.floor(Math.random() * 250);
            const retry = attempt < 3 && !signal.aborted && elapsedMs + waitMs < 12000;
            // Only echo known public diagnostic text. Other messages may contain request data.
            const highDemand = "This model is currently experiencing high demand. Spikes in demand are usually temporary. Please try again later.";
            console.warn("Gemini generation unavailable", {
                status: error.status, model: env.GEMINI_MODEL, attempt, elapsedMs, retry,
                message: error.message.includes(highDemand) ? highDemand : undefined,
            });
            if (!retry) throw error;
            await delay(waitMs, undefined, { signal });
        }
    }

    // Settle even a refusal or truncated response. Never release unknown usage.
    await settle(ticket, response.usageMetadata, signal);
    if (response.candidates?.[0]?.finishReason !== "STOP" || !response.text)
        throw new Error("Incomplete extraction");

    const raw: unknown = JSON.parse(response.text, (key, field) => {
        if (!field || typeof field !== "object" || !("provenance" in field)) return field;
        if (typeof field.provenance === "string") field.provenance = field.provenance.trim().toLowerCase();
        if (typeof field.value === "string") {
            field.value = field.value.trim();
            if (field.provenance === "missing" && field.value === "") field.value = null;
            if (["provider", "taskType", "qualityRequirement"].includes(key) && field.value)
                field.value = field.value.toLowerCase();
        }
        if (field.provenance !== "inferred" && typeof field.explanation === "string" && !field.explanation.trim())
            field.explanation = null;
        return field;
    });
    const result = extraction.safeParse(raw);
    if (!result.success) {
        // Strict object paths are schema keys and array indices. Never log inputs or unknown keys.
        console.warn("Gemini draft validation failed", result.error.issues.slice(0, 10).map(issue => {
            const input = issue.path.reduce<unknown>((node, key) =>
                node && typeof node === "object" ? Reflect.get(node, key) : undefined, raw);
            return {
                path: issue.path.join(".") || "root",
                code: issue.code,
                received: input === undefined ? "missing" : input === null ? "null" :
                    Array.isArray(input) ? "array" : typeof input,
                expected: issue.code === "invalid_type" ? issue.expected :
                    issue.code === "invalid_value" ? "allowed enum value" :
                    issue.code === "custom" || issue.code === "too_small" || issue.code === "too_big"
                        ? issue.message : undefined,
            };
        }));
        throw result.error;
    }
    const { workloads } = result.data;
    const warnings = [];
    if (workloads.length === 20) warnings.push("Check for additional workloads beyond the 20 shown.");
    if (workloads.some((w) => !w.model.value))
        warnings.push("Some models could not be resolved. Select them from the catalogue.");
    return { workloads, warnings };
}
