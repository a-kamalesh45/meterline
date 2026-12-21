import { zodTextFormat } from "openai/helpers/zod";
import { env } from "../config/env.js";
import { openai } from "../config/openai.js";
import { outputLimit, reserve, settle } from "./intake-budget.js";
import { extraction } from "../schemas/intake.schema.js";
import { instructions } from "./intake.prompt.js";
import type { ResponseOutputItem, ResponseOutputMessage } from "openai/resources/responses/responses";

const format = zodTextFormat(extraction, "workload_drafts");
export async function extract(description: string, signal: AbortSignal) {
    const started = performance.now();
    const ticket = await reserve(signal);
    signal.throwIfAborted();
    if (performance.now() - started >= 15000) throw new Error("Expired reservation");
    const response = await openai.responses.create(
        {
            model: env.OPENAI_MODEL,
            store: false,
            service_tier: "default",
            instructions,
            input: description,
            text: { format },
            reasoning: { effort: "none" },
            max_output_tokens: outputLimit,
        },
        { signal },
    );

    // Settle even a refusal or truncated response. Never release unknown usage.
    await settle(ticket, response.usage, signal);
    if (
        response.status !== "completed" ||
        response.output.some(
            (item: ResponseOutputItem) =>
                item.type === "message" &&
                item.content.some(
                    (part: ResponseOutputMessage["content"][number]) => part.type === "refusal",
                ),
        )
    )
        throw new Error("Incomplete extraction");

    const { workloads } = extraction.parse(JSON.parse(response.output_text));
    const warnings = [];
    if (workloads.length === 20) warnings.push("Check for additional workloads beyond the 20 shown.");
    if (workloads.some((w) => !w.model.value))
        warnings.push("Some models could not be resolved. Select them from the catalogue.");
    return { workloads, warnings };
}
