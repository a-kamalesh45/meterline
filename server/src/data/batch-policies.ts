import type { Provider } from "../types/model.types.js";

// Processing rules only. Model-specific prices remain in models.ts.
// Sources and verification date are recorded in PRICING_SOURCES.md.
export interface BatchPolicy {
    windowHours: number | null;
    limitation: string;
}

export const batchPolicies: Record<Provider, BatchPolicy> = {
    openai: {
        windowHours: 24,
        limitation: "OpenAI batches expire after 24 hours. Unfinished requests may need a retry."
    },
    anthropic: {
        windowHours: 24,
        limitation: "Anthropic releases results on completion or at 24 hours. Unfinished requests expire."
    },
    mistral: {
        windowHours: 24,
        limitation: "Mistral defaults to a 24-hour timeout. Incomplete jobs can expire."
    },
    google: {
        windowHours: null,
        limitation: "Google targets 24 hours but does not establish a 24-hour cutoff."
    },
    together: {
        windowHours: null,
        limitation: "Together's 24-hour window is best effort and jobs may take longer."
    },
    deepseek: {
        windowHours: null,
        limitation: "No verified batch processing window is recorded for DeepSeek."
    }
};
