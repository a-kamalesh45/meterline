import type { Workload } from "../../schemas/workload.schema.js";
import type { TokenLimits } from "../../types/model.types.js";
import { getEligibleAlternatives } from "../quality.service.js";

export function fitsContext(limits: TokenLimits, input: number, output: number): boolean {
    const { mode, contextWindow, maxInputTokens, maxOutputTokens } = limits;
    if (!contextWindow || !maxOutputTokens || !(output <= maxOutputTokens)) return false;
    if (maxInputTokens !== null && !(input <= maxInputTokens)) return false;
    if (mode === "shared") return input + output <= contextWindow;
    return mode === "separate" && maxInputTokens !== null && input <= maxInputTokens;
}

export function eligibleModels(workload: Workload, allowProviderSwitch: boolean) {
    return getEligibleAlternatives(workload).filter(model =>
        (allowProviderSwitch || model.provider === workload.provider) &&
        fitsContext(model.limits, workload.averageInputTokens, workload.averageOutputTokens)
    );
}
