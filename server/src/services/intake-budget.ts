import { z } from "zod";
import { env } from "../config/env.js";

// Standard text pricing in nanodollars per token. See PROMPTS.md before changing.
const context = 1_048_576;
export const outputLimit = env.INTAKE_MAX_OUTPUT_TOKENS;

function micro(input: number, output: number, cached = 0) {
    const nano = BigInt(input - cached) * 250n + BigInt(cached) * 25n + BigInt(output) * 1500n;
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
    if (env.GEMINI_MODEL !== "gemini-3.1-flash-lite") throw new BudgetError("UNPRICED");
    const { supabase } = await import("../config/supabase.js");
    const [whole, fraction = ""] = env.DAILY_LLM_BUDGET_USD.split(".");
    const cap = Number(whole + fraction.padEnd(6, "0"));
    // Entire context covers system, catalogue, schema, user and protocol overhead.
    const { data, error } = await supabase
        .rpc("reserve_llm", {
            p_micro: micro(context, outputLimit),
            p_cap: cap,
            p_model: env.GEMINI_MODEL,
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
    promptTokenCount: tokens.positive().max(context),
    candidatesTokenCount: tokens.default(0),
    thoughtsTokenCount: tokens.default(0),
    cachedContentTokenCount: tokens.default(0),
    totalTokenCount: tokens,
});
export async function settle(ticket: string, usage: unknown, signal: AbortSignal) {
    const { supabase } = await import("../config/supabase.js");
    const parsed = usageSchema.safeParse(usage);
    if (!parsed.success) throw new BudgetError();
    const { promptTokenCount: input, candidatesTokenCount, thoughtsTokenCount: reasoning,
        cachedContentTokenCount: cached, totalTokenCount } = parsed.data;
    const output = candidatesTokenCount + reasoning;
    if (input + output !== totalTokenCount || cached > input || output > outputLimit)
        throw new BudgetError();
    const { data, error } = await supabase
        .rpc("settle_llm", {
            p_ticket: ticket,
            p_micro: micro(input, output, cached),
            p_input: input,
            p_cached: cached,
            p_output: output,
            p_reasoning: reasoning,
        })
        .abortSignal(signal);
    if (error || data !== true) throw new BudgetError();
}
