import type { Model } from "../types/model.types.js";

/**
 * Pricing research snapshot checked against provider documentation on 2026-12-20.
 * Verify before submission. All token rates are USD per million tokens.
 * See PRICING_SOURCES.md for the official pricing URLs and calculation conditions.
 * Task suitability and evidence are documented in MODEL_TIERS.md.
 */
export const models: readonly Model[] = [
    {
        "id": "openai/gpt-6.3-astra",
        "limits": {
            "contextWindow": 1050000,
            "maxInputTokens": 922000,
            "maxOutputTokens": 128000,
            "mode": "shared"
        },
        "provider": "openai",
        "apiModelId": "gpt-6.3-astra",
        "name": "GPT-6.3 Astra",
        "category": "flagship",
        "pricing": {
            "standard": {
                "input": 8,
                "output": 40
            },
            "caching": {
                "read": 0.4,
                "writeOptions": [
                    {
                        "durationSeconds": 1800,
                        "price": 10
                    },
                    {
                        "durationSeconds": 43200,
                        "price": 20
                    }
                ],
                "minimumPrefixTokens": 1024,
                "storagePerMillionTokensHour": null,
                "mode": "both"
            },
            "batch": {
                "input": 4,
                "output": 20,
                "caching": {
                    "read": 0.2,
                    "writeOptions": [
                        {
                            "durationSeconds": 1800,
                            "price": 5
                        },
                        {
                            "durationSeconds": 43200,
                            "price": 10
                        }
                    ],
                    "minimumPrefixTokens": 1024,
                    "storagePerMillionTokensHour": null,
                    "mode": "both"
                },
                "cacheCombination": "verified"
            },
            "longContext": {
                "thresholdInputTokens": 272000,
                "inputMultiplier": 2,
                "outputMultiplier": 1.5,
                "cacheReadMultiplier": 2,
                "cacheWriteMultiplier": 2
            }
        },
        "quality": {
            "chat": "frontier",
            "classification-extraction": "good",
            "summarization": "good",
            "code-generation": "frontier",
            "rag-qa": "good",
            "agentic-multi-step": "frontier"
        },
        "pricingSource": "https://developers.openai.com/api/docs/pricing",
        "lastVerified": "2026-12-20",
        "pricingNotes": [
            "Listed standard short-context text prices. Above 272,000 input tokens the long-context multipliers apply to the whole request.",
            "Batch token and cache rates are half the corresponding standard rates.",
            "A cache write rate replaces the normal input charge for written tokens. Retention values are minimum lifetimes."
        ]
    },
    {
        "id": "openai/gpt-6.2-sol",
        "limits": {
            "contextWindow": 1050000,
            "maxInputTokens": 922000,
            "maxOutputTokens": 128000,
            "mode": "shared"
        },
        "provider": "openai",
        "apiModelId": "gpt-6.2-sol",
        "name": "GPT-6.2 Sol",
        "category": "mid-tier",
        "pricing": {
            "standard": {
                "input": 2,
                "output": 10
            },
            "caching": {
                "read": 0.1,
                "writeOptions": [
                    {
                        "durationSeconds": 1800,
                        "price": 2.5
                    },
                    {
                        "durationSeconds": 43200,
                        "price": 5
                    }
                ],
                "minimumPrefixTokens": 1024,
                "storagePerMillionTokensHour": null,
                "mode": "both"
            },
            "batch": {
                "input": 1,
                "output": 5,
                "caching": {
                    "read": 0.05,
                    "writeOptions": [
                        {
                            "durationSeconds": 1800,
                            "price": 1.25
                        },
                        {
                            "durationSeconds": 43200,
                            "price": 2.5
                        }
                    ],
                    "minimumPrefixTokens": 1024,
                    "storagePerMillionTokensHour": null,
                    "mode": "both"
                },
                "cacheCombination": "verified"
            },
            "longContext": {
                "thresholdInputTokens": 272000,
                "inputMultiplier": 2,
                "outputMultiplier": 1.5,
                "cacheReadMultiplier": 2,
                "cacheWriteMultiplier": 2
            }
        },
        "quality": {
            "chat": "good",
            "classification-extraction": "good",
            "summarization": "good",
            "code-generation": "good",
            "rag-qa": "good",
            "agentic-multi-step": "good"
        },
        "pricingSource": "https://developers.openai.com/api/docs/pricing",
        "lastVerified": "2026-12-20",
        "pricingNotes": [
            "Listed standard short-context text prices. Above 272,000 input tokens the long-context multipliers apply to the whole request.",
            "Batch token and cache rates are half the corresponding standard rates.",
            "A cache write rate replaces the normal input charge for written tokens. Retention values are minimum lifetimes."
        ]
    },
    {
        "id": "openai/gpt-6.1-terra",
        "limits": {
            "contextWindow": 1050000,
            "maxInputTokens": null,
            "maxOutputTokens": 128000,
            "mode": "shared"
        },
        "provider": "openai",
        "apiModelId": "gpt-6.1-terra",
        "name": "GPT-6.1 Terra",
        "category": "mid-tier",
        "pricing": {
            "standard": {
                "input": 1,
                "output": 5
            },
            "caching": {
                "read": 0.05,
                "writeOptions": [
                    {
                        "durationSeconds": 1800,
                        "price": 1.25
                    },
                    {
                        "durationSeconds": 43200,
                        "price": 2.5
                    }
                ],
                "minimumPrefixTokens": 1024,
                "storagePerMillionTokensHour": null,
                "mode": "both"
            },
            "batch": {
                "input": 0.5,
                "output": 2.5,
                "caching": {
                    "read": 0.025,
                    "writeOptions": [
                        {
                            "durationSeconds": 1800,
                            "price": 0.625
                        },
                        {
                            "durationSeconds": 43200,
                            "price": 1.25
                        }
                    ],
                    "minimumPrefixTokens": 1024,
                    "storagePerMillionTokensHour": null,
                    "mode": "both"
                },
                "cacheCombination": "verified"
            },
            "longContext": {
                "thresholdInputTokens": 272000,
                "inputMultiplier": 2,
                "outputMultiplier": 1.5,
                "cacheReadMultiplier": 2,
                "cacheWriteMultiplier": 2
            }
        },
        "quality": {
            "chat": "good",
            "classification-extraction": "basic",
            "summarization": "good",
            "code-generation": "basic",
            "rag-qa": "basic",
            "agentic-multi-step": "good"
        },
        "pricingSource": "https://developers.openai.com/api/docs/pricing",
        "lastVerified": "2026-12-20",
        "pricingNotes": [
            "Listed standard short-context text prices. Above 272,000 input tokens the long-context multipliers apply to the whole request.",
            "Batch token and cache rates are half the corresponding standard rates.",
            "A cache write rate replaces the normal input charge for written tokens. Retention values are minimum lifetimes."
        ]
    },
    {
        "id": "openai/gpt-6-luna",
        "limits": {
            "contextWindow": 1050000,
            "maxInputTokens": null,
            "maxOutputTokens": 128000,
            "mode": "shared"
        },
        "provider": "openai",
        "apiModelId": "gpt-6-luna",
        "name": "GPT-6 Luna",
        "category": "small",
        "pricing": {
            "standard": {
                "input": 0.1,
                "output": 0.5
            },
            "caching": {
                "read": 0.01,
                "writeOptions": [
                    {
                        "durationSeconds": 1800,
                        "price": 0.125
                    },
                    {
                        "durationSeconds": 43200,
                        "price": 0.25
                    }
                ],
                "minimumPrefixTokens": 1024,
                "storagePerMillionTokensHour": null,
                "mode": "both"
            },
            "batch": {
                "input": 0.05,
                "output": 0.25,
                "caching": {
                    "read": 0.005,
                    "writeOptions": [
                        {
                            "durationSeconds": 1800,
                            "price": 0.0625
                        },
                        {
                            "durationSeconds": 43200,
                            "price": 0.125
                        }
                    ],
                    "minimumPrefixTokens": 1024,
                    "storagePerMillionTokensHour": null,
                    "mode": "both"
                },
                "cacheCombination": "verified"
            },
            "longContext": {
                "thresholdInputTokens": 272000,
                "inputMultiplier": 2,
                "outputMultiplier": 1.5,
                "cacheReadMultiplier": 2,
                "cacheWriteMultiplier": 2
            }
        },
        "quality": {
            "chat": "basic",
            "classification-extraction": "good",
            "summarization": "basic",
            "code-generation": "basic",
            "rag-qa": null,
            "agentic-multi-step": "basic"
        },
        "pricingSource": "https://developers.openai.com/api/docs/pricing",
        "lastVerified": "2026-12-20",
        "pricingNotes": [
            "Listed standard short-context text prices. Above 272,000 input tokens the long-context multipliers apply to the whole request.",
            "Batch token and cache rates are half the corresponding standard rates.",
            "A cache write rate replaces the normal input charge for written tokens. Retention values are minimum lifetimes."
        ]
    },
    {
        "id": "anthropic/claude-fable-5-2",
        "limits": {
            "contextWindow": 1000000,
            "maxInputTokens": null,
            "maxOutputTokens": 128000,
            "mode": "shared"
        },
        "provider": "anthropic",
        "apiModelId": "claude-fable-5-2",
        "name": "Claude Fable 5.2",
        "category": "flagship",
        "pricing": {
            "standard": {
                "input": 8,
                "output": 40
            },
            "caching": {
                "read": 0.2,
                "writeOptions": [
                    {
                        "durationSeconds": 300,
                        "price": 10
                    },
                    {
                        "durationSeconds": 3600,
                        "price": 16
                    }
                ],
                "minimumPrefixTokens": 512,
                "storagePerMillionTokensHour": null,
                "mode": "explicit"
            },
            "batch": {
                "input": 4,
                "output": 20,
                "caching": {
                    "read": 0.1,
                    "writeOptions": [
                        {
                            "durationSeconds": 300,
                            "price": 5
                        },
                        {
                            "durationSeconds": 3600,
                            "price": 8
                        }
                    ],
                    "minimumPrefixTokens": 512,
                    "storagePerMillionTokensHour": null,
                    "mode": "explicit"
                },
                "cacheCombination": "verified"
            }
        },
        "quality": {
            "chat": "frontier",
            "classification-extraction": "good",
            "summarization": "good",
            "code-generation": "frontier",
            "rag-qa": "good",
            "agentic-multi-step": "frontier"
        },
        "pricingSource": "https://platform.claude.com/docs/en/about-claude/pricing",
        "lastVerified": "2026-12-20",
        "pricingNotes": [
            "Batch is 50% of ordinary rates and the provider confirms cache discounts can stack. Batch cache hits are best effort.",
            "Standard published prices apply across the model's context window."
        ]
    },
    {
        "id": "anthropic/claude-opus-5-5",
        "limits": {
            "contextWindow": 1000000,
            "maxInputTokens": null,
            "maxOutputTokens": 128000,
            "mode": "shared"
        },
        "provider": "anthropic",
        "apiModelId": "claude-opus-5-5",
        "name": "Claude Opus 5.5",
        "category": "flagship",
        "pricing": {
            "standard": {
                "input": 4,
                "output": 20
            },
            "caching": {
                "read": 0.2,
                "writeOptions": [
                    {
                        "durationSeconds": 300,
                        "price": 5
                    },
                    {
                        "durationSeconds": 3600,
                        "price": 8
                    }
                ],
                "minimumPrefixTokens": 512,
                "storagePerMillionTokensHour": null,
                "mode": "explicit"
            },
            "batch": {
                "input": 2,
                "output": 10,
                "caching": {
                    "read": 0.1,
                    "writeOptions": [
                        {
                            "durationSeconds": 300,
                            "price": 2.5
                        },
                        {
                            "durationSeconds": 3600,
                            "price": 4
                        }
                    ],
                    "minimumPrefixTokens": 512,
                    "storagePerMillionTokensHour": null,
                    "mode": "explicit"
                },
                "cacheCombination": "verified"
            }
        },
        "quality": {
            "chat": "frontier",
            "classification-extraction": "good",
            "summarization": "good",
            "code-generation": "frontier",
            "rag-qa": "good",
            "agentic-multi-step": "frontier"
        },
        "pricingSource": "https://platform.claude.com/docs/en/about-claude/pricing",
        "lastVerified": "2026-12-20",
        "pricingNotes": [
            "Batch is 50% of ordinary rates and the provider confirms cache discounts can stack. Batch cache hits are best effort.",
            "Standard published prices apply across the model's context window."
        ]
    },
    {
        "id": "anthropic/claude-sonnet-5-5",
        "limits": {
            "contextWindow": 1000000,
            "maxInputTokens": null,
            "maxOutputTokens": 128000,
            "mode": "shared"
        },
        "provider": "anthropic",
        "apiModelId": "claude-sonnet-5-5",
        "name": "Claude Sonnet 5.5",
        "category": "mid-tier",
        "pricing": {
            "standard": {
                "input": 2,
                "output": 10
            },
            "caching": {
                "read": 0.1,
                "writeOptions": [
                    {
                        "durationSeconds": 300,
                        "price": 2.5
                    },
                    {
                        "durationSeconds": 3600,
                        "price": 4
                    }
                ],
                "minimumPrefixTokens": 512,
                "storagePerMillionTokensHour": null,
                "mode": "explicit"
            },
            "batch": {
                "input": 1,
                "output": 5,
                "caching": {
                    "read": 0.05,
                    "writeOptions": [
                        {
                            "durationSeconds": 300,
                            "price": 1.25
                        },
                        {
                            "durationSeconds": 3600,
                            "price": 2
                        }
                    ],
                    "minimumPrefixTokens": 512,
                    "storagePerMillionTokensHour": null,
                    "mode": "explicit"
                },
                "cacheCombination": "verified"
            }
        },
        "quality": {
            "chat": "good",
            "classification-extraction": "good",
            "summarization": "good",
            "code-generation": "good",
            "rag-qa": "good",
            "agentic-multi-step": "good"
        },
        "pricingSource": "https://platform.claude.com/docs/en/about-claude/pricing",
        "lastVerified": "2026-12-20",
        "pricingNotes": [
            "Batch is 50% of ordinary rates and the provider confirms cache discounts can stack. Batch cache hits are best effort.",
            "Standard published prices apply across the model's context window."
        ]
    },
    {
        "id": "anthropic/claude-haiku-5-5",
        "limits": {
            "contextWindow": 1000000,
            "maxInputTokens": null,
            "maxOutputTokens": 128000,
            "mode": "shared"
        },
        "provider": "anthropic",
        "apiModelId": "claude-haiku-5-5",
        "name": "Claude Haiku 5.5",
        "category": "small",
        "pricing": {
            "standard": {
                "input": 0.1,
                "output": 0.5
            },
            "caching": {
                "read": 0.01,
                "writeOptions": [
                    {
                        "durationSeconds": 300,
                        "price": 0.125
                    },
                    {
                        "durationSeconds": 3600,
                        "price": 0.2
                    }
                ],
                "minimumPrefixTokens": 512,
                "storagePerMillionTokensHour": null,
                "mode": "explicit"
            },
            "batch": {
                "input": 0.05,
                "output": 0.25,
                "caching": {
                    "read": 0.005,
                    "writeOptions": [
                        {
                            "durationSeconds": 300,
                            "price": 0.0625
                        },
                        {
                            "durationSeconds": 3600,
                            "price": 0.1
                        }
                    ],
                    "minimumPrefixTokens": 512,
                    "storagePerMillionTokensHour": null,
                    "mode": "explicit"
                },
                "cacheCombination": "verified"
            },
            "longContext": {
                "thresholdInputTokens": 100000,
                "inputMultiplier": 5,
                "outputMultiplier": 5,
                "cacheReadMultiplier": 5,
                "cacheWriteMultiplier": 5
            }
        },
        "quality": {
            "chat": "basic",
            "classification-extraction": "good",
            "summarization": "basic",
            "code-generation": null,
            "rag-qa": "basic",
            "agentic-multi-step": "basic"
        },
        "pricingSource": "https://platform.claude.com/docs/en/about-claude/pricing",
        "lastVerified": "2026-12-20",
        "pricingNotes": [
            "Batch is 50% of ordinary rates and the provider confirms cache discounts can stack. Batch cache hits are best effort.",
            "Listed prices apply through 100,000 input tokens; the higher rates apply to the entire request above that threshold."
        ]
    },
    {
        "id": "google/gemini-4-carbon",
        "limits": {
            "contextWindow": 1048576,
            "maxInputTokens": null,
            "maxOutputTokens": 1048576,
            "mode": "shared",
            "standardOutputLimit": 65536
        },
        "provider": "google",
        "apiModelId": "gemini-4-carbon",
        "name": "Gemini 4 Carbon",
        "category": "flagship",
        "pricing": {
            "standard": {
                "input": 4,
                "output": 20
            },
            "caching": {
                "read": 0.2,
                "writeOptions": null,
                "minimumPrefixTokens": 4096,
                "storagePerMillionTokensHour": null,
                "mode": "implicit"
            },
            "batch": {
                "input": 2,
                "output": 10,
                "caching": {
                    "read": 0.1,
                    "writeOptions": null,
                    "minimumPrefixTokens": 4096,
                    "storagePerMillionTokensHour": null,
                    "mode": "implicit"
                },
                "cacheCombination": "verified"
            },
            "upcomingCacheWrite": {
                "effectiveDate": "2027-01-12",
                "inputRateMultiplier": 1.25,
                "minimumTtlSeconds": 300,
                "source": "https://aistudio.google.com/docs/caching#gemini-4-caching-pricing-changes"
            }
        },
        "quality": {
            "chat": "frontier",
            "classification-extraction": "good",
            "summarization": "good",
            "code-generation": "frontier",
            "rag-qa": "good",
            "agentic-multi-step": "frontier"
        },
        "pricingSource": "https://aistudio.google.com/docs/pricing",
        "lastVerified": "2026-12-20",
        "pricingNotes": [
            "Paid text API pricing including billable thinking tokens in output. As of the research date, implicit caching has no separate write or storage fee.",
            "A 1.25x cache-write rate was announced for 2027-01-12; future pricing is recorded but is not applied to this snapshot."
        ]
    },
    {
        "id": "google/gemini-4-neon",
        "limits": {
            "contextWindow": 1048576,
            "maxInputTokens": null,
            "maxOutputTokens": 1048576,
            "mode": "shared",
            "standardOutputLimit": 65536
        },
        "provider": "google",
        "apiModelId": "gemini-4-neon",
        "name": "Gemini 4 Neon",
        "category": "mid-tier",
        "pricing": {
            "standard": {
                "input": 3,
                "output": 15
            },
            "caching": {
                "read": 0.15,
                "writeOptions": null,
                "minimumPrefixTokens": 4096,
                "storagePerMillionTokensHour": null,
                "mode": "implicit"
            },
            "batch": {
                "input": 1.5,
                "output": 7.5,
                "caching": {
                    "read": 0.075,
                    "writeOptions": null,
                    "minimumPrefixTokens": 4096,
                    "storagePerMillionTokensHour": null,
                    "mode": "implicit"
                },
                "cacheCombination": "verified"
            },
            "upcomingCacheWrite": {
                "effectiveDate": "2027-01-12",
                "inputRateMultiplier": 1.25,
                "minimumTtlSeconds": 300,
                "source": "https://aistudio.google.com/docs/caching#gemini-4-caching-pricing-changes"
            }
        },
        "quality": {
            "chat": "frontier",
            "classification-extraction": "good",
            "summarization": "good",
            "code-generation": "frontier",
            "rag-qa": "good",
            "agentic-multi-step": "frontier"
        },
        "pricingSource": "https://aistudio.google.com/docs/pricing",
        "lastVerified": "2026-12-20",
        "pricingNotes": [
            "Paid text API pricing including billable thinking tokens in output. As of the research date, implicit caching has no separate write or storage fee.",
            "A 1.25x cache-write rate was announced for 2027-01-12; future pricing is recorded but is not applied to this snapshot."
        ]
    },
    {
        "id": "google/gemini-helium",
        "limits": {
            "contextWindow": 1048576,
            "maxInputTokens": null,
            "maxOutputTokens": 1048576,
            "mode": "shared",
            "standardOutputLimit": 65536
        },
        "provider": "google",
        "apiModelId": "gemini-helium",
        "name": "Gemini Helium",
        "category": "mid-tier",
        "pricing": {
            "standard": {
                "input": 1.5,
                "output": 7.5
            },
            "caching": {
                "read": 0.075,
                "writeOptions": null,
                "minimumPrefixTokens": 4096,
                "storagePerMillionTokensHour": null,
                "mode": "implicit"
            },
            "batch": {
                "input": 0.75,
                "output": 3.75,
                "caching": {
                    "read": 0.0375,
                    "writeOptions": null,
                    "minimumPrefixTokens": 4096,
                    "storagePerMillionTokensHour": null,
                    "mode": "implicit"
                },
                "cacheCombination": "verified"
            },
            "upcomingCacheWrite": {
                "effectiveDate": "2027-01-12",
                "inputRateMultiplier": 1.25,
                "minimumTtlSeconds": 300,
                "source": "https://aistudio.google.com/docs/caching#gemini-4-caching-pricing-changes"
            }
        },
        "quality": {
            "chat": "good",
            "classification-extraction": "good",
            "summarization": "good",
            "code-generation": "good",
            "rag-qa": "good",
            "agentic-multi-step": "good"
        },
        "pricingSource": "https://aistudio.google.com/docs/pricing",
        "lastVerified": "2026-12-20",
        "pricingNotes": [
            "Paid text API pricing including billable thinking tokens in output. As of the research date, implicit caching has no separate write or storage fee.",
            "A 1.25x cache-write rate was announced for 2027-01-12; future pricing is recorded but is not applied to this snapshot."
        ]
    },
    {
        "id": "google/gemini-3.1-flash-lite",
        "limits": {
            "contextWindow": 1048576,
            "maxInputTokens": 1048576,
            "maxOutputTokens": 65536,
            "mode": "separate"
        },
        "provider": "google",
        "apiModelId": "gemini-3.1-flash-lite",
        "name": "Gemini 3.1 Flash-Lite",
        "category": "small",
        "pricing": {
            "standard": {
                "input": 0.25,
                "output": 1.5
            },
            "caching": {
                "read": 0.025,
                "writeOptions": null,
                "minimumPrefixTokens": null,
                "storagePerMillionTokensHour": 1,
                "mode": "both"
            },
            "batch": {
                "input": 0.125,
                "output": 0.75,
                "caching": {
                    "read": 0.0125,
                    "writeOptions": null,
                    "minimumPrefixTokens": null,
                    "storagePerMillionTokensHour": 0.5,
                    "mode": "both"
                },
                "cacheCombination": "verified"
            }
        },
        "quality": {
            "chat": "basic",
            "classification-extraction": "good",
            "summarization": "basic",
            "code-generation": null,
            "rag-qa": "basic",
            "agentic-multi-step": null
        },
        "pricingSource": "https://aistudio.google.com/docs/pricing",
        "lastVerified": "2026-12-20",
        "pricingNotes": [
            "Paid text rates. Explicit cache storage is charged per million cached tokens per hour.",
            "Batch cached-input and storage rates are half the standard rates. Do not assume a cache lifetime or minimum for this model without evidence."
        ]
    },
    {
        "id": "mistral/mistral-large-4-0",
        "limits": {
            "contextWindow": 1000000,
            "maxInputTokens": null,
            "maxOutputTokens": null,
            "mode": "shared"
        },
        "provider": "mistral",
        "apiModelId": "mistral-large-4-0",
        "name": "Mistral Large 4",
        "category": "flagship",
        "availability": "ga",
        "pricing": {
            "standard": {
                "input": 0.7,
                "output": 2.1
            },
            "caching": {
                "read": 0.07,
                "writeOptions": null,
                "minimumPrefixTokens": 64,
                "storagePerMillionTokensHour": null,
                "mode": "implicit",
                "blockSizeTokens": 64
            },
            "batch": {
                "input": 0.35,
                "output": 1.05,
                "caching": null,
                "cacheCombination": "unverified"
            }
        },
        "quality": {
            "chat": "good",
            "classification-extraction": "good",
            "summarization": "good",
            "code-generation": "good",
            "rag-qa": "good",
            "agentic-multi-step": "good"
        },
        "pricingSource": "https://docs.mistral.ai/inference/pricing",
        "lastVerified": "2026-12-20",
        "pricingNotes": [
            "Batch input/output rates are derived from the published 50% reduction.",
            "No separate batch cache rate was verified; do not stack discounts without a verified rule.",
            "Cache hits are billed in 64-token blocks; no separate cache-write rate is listed."
        ]
    },
    {
        "id": "mistral/mistral-5-flash",
        "limits": {
            "contextWindow": 1000000,
            "maxInputTokens": 1000000,
            "maxOutputTokens": 256000,
            "mode": "shared"
        },
        "provider": "mistral",
        "apiModelId": "mistral-5-flash",
        "name": "Mistral 5 Flash",
        "category": "mid-tier",
        "availability": "preview",
        "pricing": {
            "standard": {
                "input": 0.21,
                "output": 0.6
            },
            "caching": {
                "read": 0.025,
                "writeOptions": null,
                "minimumPrefixTokens": 64,
                "storagePerMillionTokensHour": null,
                "mode": "implicit",
                "blockSizeTokens": 64
            },
            "batch": {
                "input": 0.105,
                "output": 0.3,
                "caching": null,
                "cacheCombination": "unverified"
            }
        },
        "quality": {
            "chat": null,
            "classification-extraction": null,
            "summarization": null,
            "code-generation": "good",
            "rag-qa": null,
            "agentic-multi-step": "good"
        },
        "pricingSource": "https://docs.mistral.ai/inference/pricing",
        "lastVerified": "2026-12-20",
        "pricingNotes": [
            "Batch input/output rates are derived from the published 50% reduction.",
            "No separate batch cache rate was verified; do not stack discounts without a verified rule.",
            "Public preview, announced 2026-12-17. Verify availability and pricing before submission.",
            "Cache hits are billed in 64-token blocks; no separate cache-write rate is listed."
        ]
    },
    {
        "id": "mistral/mistral-5-nano",
        "limits": {
            "contextWindow": 1000000,
            "maxInputTokens": 1000000,
            "maxOutputTokens": 256000,
            "mode": "shared"
        },
        "provider": "mistral",
        "apiModelId": "mistral-5-nano",
        "name": "Mistral 5 Nano",
        "category": "small",
        "availability": "preview",
        "pricing": {
            "standard": {
                "input": 0.105,
                "output": 0.3
            },
            "caching": {
                "read": 0.0125,
                "writeOptions": null,
                "minimumPrefixTokens": 64,
                "storagePerMillionTokensHour": null,
                "mode": "implicit",
                "blockSizeTokens": 64
            },
            "batch": {
                "input": 0.0525,
                "output": 0.15,
                "caching": null,
                "cacheCombination": "unverified"
            }
        },
        "quality": {
            "chat": "basic",
            "classification-extraction": "basic",
            "summarization": "basic",
            "code-generation": null,
            "rag-qa": null,
            "agentic-multi-step": "good"
        },
        "pricingSource": "https://docs.mistral.ai/inference/pricing",
        "lastVerified": "2026-12-20",
        "pricingNotes": [
            "Batch input/output rates are derived from the published 50% reduction.",
            "No separate batch cache rate was verified; do not stack discounts without a verified rule.",
            "Public preview, announced 2026-12-17. Verify availability and pricing before submission.",
            "Cache hits are billed in 64-token blocks; no separate cache-write rate is listed."
        ]
    },
    {
        "id": "mistral/ministral-3-3b-25-12",
        "limits": {
            "contextWindow": 256000,
            "maxInputTokens": null,
            "maxOutputTokens": null,
            "mode": "shared"
        },
        "provider": "mistral",
        "apiModelId": "ministral-3-3b-25-12",
        "name": "Ministral 3 (3B)",
        "category": "small",
        "availability": "ga",
        "pricing": {
            "standard": {
                "input": 0.1,
                "output": 0.1
            },
            "caching": null,
            "batch": {
                "input": 0.05,
                "output": 0.05,
                "caching": null,
                "cacheCombination": "unavailable"
            }
        },
        "quality": {
            "chat": "basic",
            "classification-extraction": "basic",
            "summarization": "basic",
            "code-generation": null,
            "rag-qa": "basic",
            "agentic-multi-step": null
        },
        "pricingSource": "https://docs.mistral.ai/inference/pricing",
        "lastVerified": "2026-12-20",
        "pricingNotes": [
            "Batch input/output rates are derived from the published 50% reduction.",
            "No separate batch cache rate was verified; do not stack discounts without a verified rule.",
            "No cached input price listed for this model."
        ]
    },
    {
        "id": "deepseek/deepseek-v4-pro",
        "limits": {
            "contextWindow": 1048576,
            "maxInputTokens": null,
            "maxOutputTokens": 393216,
            "mode": "shared"
        },
        "provider": "deepseek",
        "apiModelId": "deepseek-v4-pro",
        "name": "DeepSeek V4 Pro",
        "category": "flagship",
        "pricing": {
            "standard": {
                "input": 1.32,
                "output": 3.96
            },
            "caching": {
                "read": 0.044,
                "writeOptions": null,
                "minimumPrefixTokens": null,
                "storagePerMillionTokensHour": null,
                "mode": "implicit"
            },
            "batch": null,
            "offPeak": {
                "standard": {
                    "input": 0.66,
                    "output": 1.98
                },
                "cachedInput": 0.022,
                "timeZone": "UTC",
                "peakDays": [
                    "mon",
                    "tue",
                    "wed",
                    "thu",
                    "fri"
                ],
                "peakWindows": [
                    {
                        "start": "01:00",
                        "end": "04:00"
                    },
                    {
                        "start": "06:00",
                        "end": "10:00"
                    }
                ],
                "excludesChinesePublicHolidays": true
            }
        },
        "quality": {
            "chat": "good",
            "classification-extraction": "good",
            "summarization": "good",
            "code-generation": "good",
            "rag-qa": "good",
            "agentic-multi-step": "good"
        },
        "pricingSource": "https://api-docs.deepseek.com/quick_start/pricing/",
        "lastVerified": "2026-12-20",
        "pricingNotes": [
            "Standard baseline is conservatively recorded at peak rates; off-peak rates are half the peak rates.",
            "Peak hours are 01:00–04:00 and 06:00–10:00 UTC Monday–Friday, excluding Chinese public holidays.",
            "Caching is automatic; no separate batch rate was verified. Do not treat off-peak pricing as a batch discount."
        ]
    },
    {
        "id": "deepseek/deepseek-flash",
        "limits": {
            "contextWindow": 1048576,
            "maxInputTokens": null,
            "maxOutputTokens": 393216,
            "mode": "shared"
        },
        "provider": "deepseek",
        "apiModelId": "deepseek-flash",
        "name": "DeepSeek V4.1 Flash 1214",
        "category": "small",
        "pricing": {
            "standard": {
                "input": 0.3,
                "output": 1.2
            },
            "caching": {
                "read": 0.006,
                "writeOptions": null,
                "minimumPrefixTokens": null,
                "storagePerMillionTokensHour": null,
                "mode": "implicit"
            },
            "batch": null,
            "offPeak": {
                "standard": {
                    "input": 0.15,
                    "output": 0.6
                },
                "cachedInput": 0.003,
                "timeZone": "UTC",
                "peakDays": [
                    "mon",
                    "tue",
                    "wed",
                    "thu",
                    "fri"
                ],
                "peakWindows": [
                    {
                        "start": "01:00",
                        "end": "04:00"
                    },
                    {
                        "start": "06:00",
                        "end": "10:00"
                    }
                ],
                "excludesChinesePublicHolidays": true
            }
        },
        "quality": {
            "chat": "good",
            "classification-extraction": "good",
            "summarization": "good",
            "code-generation": "good",
            "rag-qa": "good",
            "agentic-multi-step": "good"
        },
        "pricingSource": "https://api-docs.deepseek.com/quick_start/pricing/",
        "lastVerified": "2026-12-20",
        "pricingNotes": [
            "Standard baseline is conservatively recorded at peak rates; off-peak rates are half the peak rates.",
            "Peak hours are 01:00–04:00 and 06:00–10:00 UTC Monday–Friday, excluding Chinese public holidays.",
            "Caching is automatic; no separate batch rate was verified. Do not treat off-peak pricing as a batch discount."
        ]
    },
    {
        "id": "together/moonshotai/Kimi-K3.1-Pro",
        "limits": {
            "contextWindow": 1048576,
            "maxInputTokens": null,
            "maxOutputTokens": null,
            "mode": null
        },
        "provider": "together",
        "apiModelId": "moonshotai/Kimi-K3.1-Pro",
        "name": "Kimi K3.1 Pro",
        "category": "flagship",
        "pricing": {
            "standard": {
                "input": 2,
                "output": 10
            },
            "caching": {
                "read": 0.2,
                "writeOptions": null,
                "minimumPrefixTokens": null,
                "storagePerMillionTokensHour": null,
                "mode": "unspecified"
            },
            "batch": {
                "input": 2,
                "output": 10,
                "caching": null,
                "cacheCombination": "unverified"
            }
        },
        "quality": {
            "chat": "good",
            "classification-extraction": "good",
            "summarization": "good",
            "code-generation": "frontier",
            "rag-qa": "good",
            "agentic-multi-step": "frontier"
        },
        "pricingSource": "https://docs.together.ai/docs/serverless/models",
        "lastVerified": "2026-12-20",
        "pricingNotes": [
            "Together serverless API rates. No published batch discount applies to this text model; batch is represented at the standard rate.",
            "No separate batch cache rate was established. Do not infer a stacking discount.",
            "Minimum cacheable prefix and separate cache-write charges were not established in the preceding research."
        ]
    },
    {
        "id": "together/meta-models/Muse-Glimmer-30B",
        "limits": {
            "contextWindow": 131072,
            "maxInputTokens": null,
            "maxOutputTokens": null,
            "mode": null
        },
        "provider": "together",
        "apiModelId": "meta-models/Muse-Glimmer-30B",
        "name": "Meta Muse Glimmer 30B",
        "category": "mid-tier",
        "pricing": {
            "standard": {
                "input": 0.35,
                "output": 1.5
            },
            "caching": {
                "read": 0.04,
                "writeOptions": null,
                "minimumPrefixTokens": null,
                "storagePerMillionTokensHour": null,
                "mode": "unspecified"
            },
            "batch": {
                "input": 0.35,
                "output": 1.5,
                "caching": null,
                "cacheCombination": "unverified"
            }
        },
        "quality": {
            "chat": "good",
            "classification-extraction": "basic",
            "summarization": "basic",
            "code-generation": "good",
            "rag-qa": "good",
            "agentic-multi-step": "good"
        },
        "pricingSource": "https://docs.together.ai/docs/serverless/models",
        "lastVerified": "2026-12-20",
        "pricingNotes": [
            "Together serverless API rates. No published batch discount applies to this text model; batch is represented at the standard rate.",
            "No separate batch cache rate was established. Do not infer a stacking discount.",
            "Minimum cacheable prefix and separate cache-write charges were not established in the preceding research."
        ]
    },
    {
        "id": "together/Qwen/Qwen3.5-9B",
        "limits": {
            "contextWindow": 262144,
            "maxInputTokens": null,
            "maxOutputTokens": null,
            "mode": null
        },
        "provider": "together",
        "apiModelId": "Qwen/Qwen3.5-9B",
        "name": "Qwen3.5 9B",
        "category": "small",
        "pricing": {
            "standard": {
                "input": 0.17,
                "output": 0.25
            },
            "caching": null,
            "batch": {
                "input": 0.17,
                "output": 0.25,
                "caching": null,
                "cacheCombination": "unavailable"
            }
        },
        "quality": {
            "chat": "good",
            "classification-extraction": "basic",
            "summarization": "basic",
            "code-generation": "basic",
            "rag-qa": "basic",
            "agentic-multi-step": "basic"
        },
        "pricingSource": "https://docs.together.ai/docs/serverless/models",
        "lastVerified": "2026-12-20",
        "pricingNotes": [
            "Together serverless API rates. No published batch discount applies to this text model; batch is represented at the standard rate.",
            "No separate batch cache rate was established. Do not infer a stacking discount.",
            "No cached input price listed."
        ]
    }
];
