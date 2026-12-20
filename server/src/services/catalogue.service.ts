import { models } from "../data/models.js";
import type { Model, Provider } from "../types/model.types.js";

const modelById = new Map<string, Model>(
    models.map((model) => [model.id, model])
);

export function getAllModels(): readonly Model[] {
    return models;
}

export function findModelById(id: string): Model | undefined {
    return modelById.get(id);
}

export function getModelsByProvider(provider: Provider): readonly Model[] {
    return models.filter((model) => model.provider === provider);
}

/**
 * Accept either a canonical composite ID or the exact API model ID,
 * provided it belongs to the selected provider.
 */
export function isValidProviderModel(provider: string, model: string): boolean {
    const exact = modelById.get(model);
    if (exact) return exact.provider === provider;

    return modelById.get(`${provider}/${model}`)?.provider === provider;
}
