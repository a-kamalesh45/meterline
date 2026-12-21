import { zodTextFormat } from "openai/helpers/zod";
import { env } from "../config/env.js";
import { openai } from "../config/openai.js";
import { supabase } from "../config/supabase.js";
import { extraction } from "../schemas/intake.schema.js";
import { instructions } from "./intake.prompt.js";

const format = zodTextFormat(extraction, "workload_drafts");
const outputLimit = 8192;
const contextLimit = 400000;

// Standard USD per million, including a conservative 10% regional margin.
// Round up to microdollars. See PROMPTS.md before changing model or tier.
function cost(input: number, output: number) {
    return Math.ceil((input * 825 + output * 4950) / 1000) / 1e6;
}

export async function extract(description: string, signal: AbortSignal) {
    if (!["gpt-5.4-mini", "gpt-5.4-mini-2026-03-17"].includes(env.OPENAI_MODEL))
        throw new Error("Unpriced model");

    const { data: ticket, error } = await supabase.rpc("reserve_intake", {
        amount_usd: cost(contextLimit, outputLimit),
        daily_cap: env.DAILY_LLM_BUDGET_USD
    }).abortSignal(signal);
    if (error || typeof ticket !== "string" || !ticket) throw new Error("No reservation");

    const response = await openai.responses.create({
        model: env.OPENAI_MODEL, store: false, service_tier: "default",
        instructions, input: description, text: { format },
        reasoning: { effort: "none" }, max_output_tokens: outputLimit
    }, { signal });

    // Settle even a refusal or truncated response. Never release unknown usage.
    if (response.usage) {
        const { input_tokens: input, output_tokens: output, total_tokens: total } = response.usage;
        if (!Number.isInteger(input) || input <= 0 || input > contextLimit ||
            !Number.isInteger(output) || output < 0 || output > outputLimit || total !== input + output)
            throw new Error("Unexpected usage");
        const settled = await supabase.rpc("settle_intake", {
            ticket, charge: cost(input, output), tokens_in: input, tokens_out: output
        }).abortSignal(signal);
        if (settled.error || settled.data !== true) throw new Error("Settlement failed");
    }
    if (response.status !== "completed" || response.output.some(item =>
        item.type === "message" && item.content.some(part => part.type === "refusal")))
        throw new Error("Incomplete extraction");

    const { workloads } = extraction.parse(JSON.parse(response.output_text));
    const warnings = [];
    if (workloads.length === 20) warnings.push("Check for additional workloads beyond the 20 shown.");
    if (workloads.some(w => !w.model.value)) warnings.push("Some models could not be resolved. Select them from the catalogue.");
    return { workloads, warnings };
}
