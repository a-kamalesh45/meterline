"use client";

import { useEffect, useState } from "react";
import { Results } from "@/components/results";
import { Title } from "@/components/title";
import {
  analyze,
  type AnalysisRequest,
  type Snapshot,
} from "@/services/analysis";

const input: AnalysisRequest = {
  workloads: [
    {
      name: "Support chat",
      provider: "openai",
      model: "openai/gpt-6.3-astra",
      requestsPerMonth: 20000,
      averageInputTokens: 4000,
      averageOutputTokens: 350,
      taskType: "chat",
      qualityRequirement: "good-enough",
      repeatedPrefixShare: 0.5,
      batchEligibleShare: 0,
    },
  ],
  allowProviderSwitch: false,
  costWeight: 0.5,
  cacheHitRate: 0.8,
  routingShare: 0.2,
  mode: "balanced",
};

export default function Page() {
  const [snapshot, setSnapshot] = useState<Snapshot>();
  const [error, setError] = useState("");
  const [attempt, retry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    analyze(input, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setSnapshot({ input, result });
      })
      .catch((e) => {
        if (!controller.signal.aborted) setError(e.message);
      });
    return () => controller.abort();
  }, [attempt]);
  return (
    <>
      <Title
        name="Sample analysis"
        sample={false}
        eyebrow="Illustrative sample · Not your account"
      />
      <p className="mb-5">
        Example only · 20,000 support chats per month with 4,000 input and 350
        output tokens each. Half the prompt repeats. Try different settings
        without changing your own analysis.
      </p>
      {snapshot ? (
        <Results initial={snapshot} sample />
      ) : error ? (
        <div role="alert">
          {error}
          <button
            onClick={() => {
              setError("");
              retry(attempt + 1);
            }}
          >
            Retry sample
          </button>
        </div>
      ) : (
        <p className="skeleton" role="status">
          Calculating sample report…
        </p>
      )}
    </>
  );
}
