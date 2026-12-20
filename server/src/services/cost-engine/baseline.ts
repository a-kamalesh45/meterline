import { workloadSchema, workloadsSchema, type Workload } from "../../schemas/workload.schema.js";
import type { BaselineEstimate, WorkloadBaseline } from "../../types/cost.types.js";
import { findModelById } from "../catalogue.service.js";
import { getBaselinePricing } from "./pricing.js";

function finite(value: number): number {
    if (!Number.isFinite(value)) {
        throw new RangeError("Baseline calculation exceeds the finite numeric range");
    }
    return value;
}

export function tokenCost(tokens: number, price: number): number {
    // Scale first only if the intermediate product would overflow.
    const product = tokens * price;
    return Number.isFinite(product) ? product / 1_000_000 : finite((tokens / 1_000_000) * price);
}

function calculateLine(workload: Workload): WorkloadBaseline {
    const { provider, model: id, requestsPerMonth, averageInputTokens, averageOutputTokens } = workload;
    const model = findModelById(id) ?? findModelById(`${provider}/${id}`);
    if (!model || model.provider !== provider) {
        throw new Error(`Unknown model for ${provider}: ${id}`);
    }

    const pricing = getBaselinePricing(model, averageInputTokens);
    const monthlyInputTokens = finite(requestsPerMonth * averageInputTokens);
    const monthlyOutputTokens = finite(requestsPerMonth * averageOutputTokens);
    const monthlyInputCost = tokenCost(monthlyInputTokens, pricing.effectivePrices.input);
    const monthlyOutputCost = tokenCost(monthlyOutputTokens, pricing.effectivePrices.output);
    const monthlyCost = finite(monthlyInputCost + monthlyOutputCost);

    return {
        ...(workload.name !== undefined && { name: workload.name }),
        provider: model.provider,
        modelId: model.id,
        ...pricing,
        monthlyInputTokens,
        monthlyOutputTokens,
        monthlyInputCost,
        monthlyOutputCost,
        monthlyCost,
        annualCost: finite(monthlyCost * 12)
    };
}

export function calculateWorkloadBaseline(workload: Workload): WorkloadBaseline {
    return calculateLine(workloadSchema.parse(workload));
}

export function calculateBaseline(workloads: readonly Workload[]): BaselineEstimate {
    const lines = workloadsSchema.parse(workloads).map(calculateLine);
    return {
        currency: "USD",
        workloads: lines,
        monthlyCost: finite(lines.reduce((sum, line) => sum + line.monthlyCost, 0)),
        annualCost: finite(lines.reduce((sum, line) => sum + line.annualCost, 0))
    };
}
