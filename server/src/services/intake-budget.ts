import { z } from "zod";
import { env } from "../config/env.js";

// Standard text pricing in nanodollars per token. See PROMPTS.md before changing.
const models = new Set(["gpt-5.4-mini", "gpt-5.4-mini-2026-03-17"]);
const context = 400_000;
export const outputLimit = env.INTAKE_MAX_OUTPUT_TOKENS;

function micro(input: number, output: number, cached = 0) {
    const nano = BigInt(input - cached) * 750n + BigInt(cached) * 75n + BigInt(output) * 4500n;
    return Number((nano + 999n) / 1000n);
}

export class BudgetError extends Error {
    constructor(
        readonly code: "BUDGET_FULL" | "ROLLOVER" | "UNPRICED" | "LEDGER_UNAVAILABLE" = "LEDGER_UNAVAILABLE",
    ) {
        super(code);
    }
}

export async function reserve(signal: AbortSignal) {
    if (!models.has(env.OPENAI_MODEL)) throw new BudgetError("UNPRICED");
    const { supabase } = await import("../config/supabase.js");
    const [whole, fraction = ""] = env.DAILY_LLM_BUDGET_USD.split(".");
    const cap = Number(whole + fraction.padEnd(6, "0"));
    // Entire context covers system, catalogue, schema, user and protocol overhead.
    const { data, error } = await supabase
        .rpc("reserve_llm", {
            p_micro: micro(context, outputLimit),
            p_cap: cap,
            p_model: env.OPENAI_MODEL,
        })
        .abortSignal(signal);
    if (error) throw new BudgetError();
    if (data?.status === "full") throw new BudgetError("BUDGET_FULL");
    if (data?.status === "rollover") throw new BudgetError("ROLLOVER");
    const ticket = z.uuidv4().safeParse(data?.ticket);
    if (data?.status !== "reserved" || !ticket.success) throw new BudgetError();
    return ticket.data;
}

const tokens = z.number().int().nonnegative();
const usageSchema = z.object({
    input_tokens: tokens.positive().max(context),
    output_tokens: tokens.max(outputLimit),
    total_tokens: tokens,
    input_tokens_details: z.object({ cached_tokens: tokens }).optional(),
    output_tokens_details: z.object({ reasoning_tokens: tokens }).optional(),
});
export async function settle(ticket: string, usage: unknown, signal: AbortSignal) {
    const { supabase } = await import("../config/supabase.js");
    const parsed = usageSchema.safeParse(usage);
    if (!parsed.success) throw new BudgetError();
    const u = parsed.data;
    const cached = u.input_tokens_details?.cached_tokens ?? 0;
    const reasoning = u.output_tokens_details?.reasoning_tokens ?? 0;
    // Output usage includes reasoning. Missing cache detail is billed as uncached.
    if (
        u.input_tokens + u.output_tokens !== u.total_tokens ||
        cached > u.input_tokens ||
        reasoning > u.output_tokens
    )
        throw new BudgetError();
    const { data, error } = await supabase
        .rpc("settle_llm", {
            p_ticket: ticket,
            p_micro: micro(u.input_tokens, u.output_tokens, cached),
            p_input: u.input_tokens,
            p_cached: cached,
            p_output: u.output_tokens,
            p_reasoning: reasoning,
        })
        .abortSignal(signal);
    if (error || data !== true) throw new BudgetError();
}
