"use client";

import Link from "next/link";
import { CircleHelp, ChevronDown, SlidersHorizontal } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { CombinedReport, SelectedPlan } from "@/components/combined-report";
import { ReportActions } from "./report-actions";
import {
  analyze,
  sessionKey,
  type AnalysisRequest,
  type Snapshot,
} from "@/services/analysis";

const modes = {
  "cost-first": "Lowest cost",
  "quality-first": "Highest quality",
  balanced: "Balanced",
} as const;
const dollars = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});
const money = (value: number) =>
  value > 0 && value < 0.01 ? "<$0.01" : dollars.format(value);

export function Results({
  initial,
  sample = false,
}: {
  initial: Snapshot;
  sample?: boolean;
}) {
  const [input, setInput] = useState(initial.input);
  const [applied, setApplied] = useState(initial);
  const result = applied.result;
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const active = useRef<AbortController | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(
    () => () => {
      active.current?.abort();
      clearTimeout(timer.current);
    },
    [],
  );

  function rerank(next: AnalysisRequest, delay = 0) {
    active.current?.abort();
    clearTimeout(timer.current);
    const controller = new AbortController();
    active.current = controller;
    setInput(next);
    setPending(true);
    setError("");
    timer.current = setTimeout(async () => {
      try {
        const data = await analyze(next, controller.signal);
        if (controller.signal.aborted) return;
        setApplied({ input: next, result: data });
        if (!sample)
          sessionStorage.setItem(
            sessionKey,
            JSON.stringify({ input: next, result: data }),
          );
      } catch (e) {
        if (!controller.signal.aborted)
          setError(e instanceof Error ? e.message : "Reranking failed.");
      } finally {
        if (!controller.signal.aborted) setPending(false);
      }
    }, delay);
  }
  const weight = Math.round(input.costWeight * 100);
  const hitPercent = Math.round(input.cacheHitRate * 100);
  const routingPercent = Math.round(input.routingShare * 100);
  return (
    <>
      <div className="results">
        {!error && (
          <div aria-busy={pending} className="report-body">
            <CombinedReport result={result} />
          </div>
        )}
        <details className="controls">
          <summary>
            <SlidersHorizontal size={18} /> Optimization settings{" "}
            <span className="caption">
              {modes[input.mode]} · {hitPercent}% cache hits · {routingPercent}%
              routed
            </span>
          </summary>
          <div className="control-grid">
            <div>
              <div className="line">
                <h2>Model switching</h2>
                <label className="check">
                  <input
                    type="checkbox"
                    checked={input.allowProviderSwitch}
                    onChange={(e) =>
                      rerank({
                        ...input,
                        allowProviderSwitch: e.target.checked,
                      })
                    }
                  />
                  Allow provider switching
                </label>
              </div>
              <div
                className="tabs mt-4 flex-wrap"
                role="group"
                aria-label="Ranking mode"
              >
                {(Object.keys(modes) as AnalysisRequest["mode"][]).map(
                  (mode) => (
                    <button
                      key={mode}
                      aria-pressed={input.mode === mode}
                      onClick={() => rerank({ ...input, mode })}
                    >
                      {modes[mode]}
                    </button>
                  ),
                )}
              </div>
              {input.mode === "balanced" && (
                <label>
                  Cost {weight}% · Quality {100 - weight}%
                  <input
                    aria-label="Cost weight"
                    aria-valuetext={weight + "% cost"}
                    type="range"
                    min="0"
                    max="100"
                    value={weight}
                    style={{ accentColor: "var(--accent)", padding: 0 }}
                    onChange={(e) =>
                      rerank(
                        { ...input, costWeight: e.target.valueAsNumber / 100 },
                        300,
                      )
                    }
                  />
                </label>
              )}
              <p className="mt-3">
                This ranking affects standalone alternatives. The combined plan
                always compares all eligible models by cost. Quality tiers are
                estimates.
              </p>
            </div>
            <section>
              <h2>Prompt caching</h2>
              <div className="flex items-center gap-2 mt-3">
                <label htmlFor="cache-hit">Cache hit rate {hitPercent}%</label>
                <button
                  type="button"
                  className="help border-0 p-1"
                  aria-label="About cache hits"
                  aria-describedby="cache-help"
                >
                  <CircleHelp size={16} />
                  <span role="tooltip" id="cache-help">
                    Repeated prefix share is the portion of input repeated
                    across requests. Hit rate estimates how often that eligible
                    portion is served from cache.
                  </span>
                </button>
              </div>
              <input
                id="cache-hit"
                type="range"
                min="0"
                max="100"
                value={hitPercent}
                aria-valuetext={hitPercent + "% cache hits"}
                aria-describedby="cache-help"
                style={{ accentColor: "var(--accent)", padding: 0 }}
                onChange={(e) =>
                  rerank(
                    { ...input, cacheHitRate: e.target.valueAsNumber / 100 },
                    300,
                  )
                }
              />
              <p className="mt-2">
                Applied to eligible prefixes in the combined plan and standalone
                comparison.
              </p>
            </section>
            <section>
              <h2>Request routing</h2>
              <label className="block mt-3" htmlFor="routing-share">
                Simpler requests {routingPercent}%
              </label>
              <input
                id="routing-share"
                type="range"
                min="0"
                max="100"
                value={routingPercent}
                aria-valuetext={routingPercent + "% simpler requests"}
                style={{ accentColor: "var(--accent)", padding: 0 }}
                onChange={(event) =>
                  rerank(
                    {
                      ...input,
                      routingShare: event.target.valueAsNumber / 100,
                    },
                    300,
                  )
                }
              />
              <p className="mt-2">
                The default 20% is an assumption. Routing uses the cheapest
                qualifying small model regardless of switch ranking. At 100%
                this becomes a complete switch.
              </p>
            </section>
          </div>
        </details>
        <div className="update" role="status">
          {pending ? "Updating recommendations…" : ""}
        </div>
      </div>
      {error && (
        <div role="alert">
          {error}
          <button onClick={() => rerank(input)}>Retry</button>
        </div>
      )}
      {!error && (
        <>
          <h2 className="mb-4" id="plans">
            Workload plans
          </h2>
          {result.workloads.map(
            (
              {
                baseline: b,
                qualityTier,
                warnings,
                alternatives,
                reason,
                caching,
                batch,
                routing,
                combined,
              },
              index,
            ) => (
              <details className="panel workload-plan" key={index}>
                <summary>
                  <ChevronDown size={18} />
                  <span>
                    {b.name || "Workload " + (index + 1)}
                    <span className="caption">{routing.current.modelName}</span>
                  </span>
                  <span>
                    <span className="caption">Selected plan</span>
                    {combined.segments.map((s) => s.modelName).join(" + ")}
                    <span className="caption">
                      {[
                        combined.allocation === "route"
                          ? "Route"
                          : combined.allocation === "keep"
                            ? "Keep"
                            : "Switch",
                        combined.segments.some((s) => s.batch) && "Batch",
                        combined.segments.some(
                          (s) => s.standardCache || s.batchCache,
                        ) && "Cache",
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </span>
                  <span>
                    <span className="caption">Current</span>
                    {money(b.monthlyCost)}/mo
                  </span>
                  <span>
                    <span className="caption">Optimized</span>
                    {money(combined.technical.monthlyCost)}/mo
                  </span>
                  <span className="green">
                    <span className="caption">Savings</span>
                    {money(combined.technical.monthlySavings)}/mo
                  </span>
                </summary>
                <div className="pad">
                  <p>
                    Current task tier · {qualityTier ?? "Unrated"} ·{" "}
                    {input.workloads[index].taskType}
                  </p>
                  <p>
                    Monthly input {money(b.monthlyInputCost)} · Output{" "}
                    {money(b.monthlyOutputCost)}
                    {b.conditions.longContext?.applied
                      ? " · Long-context rate"
                      : ""}
                  </p>
                  {warnings.map((text) => (
                    <p key={text}>{text}</p>
                  ))}
                  <SelectedPlan plan={combined} />

                  <h3 className="mt-5">Ranked model alternatives</h3>
                  {!alternatives.length && <p className="mt-4">{reason}</p>}
                  {!!alternatives.length && (
                    <div className="overflow-x-auto mt-3">
                      <table
                        className="comparison"
                        aria-label="Standalone model alternatives"
                      >
                        <thead>
                          <tr>
                            <th>Model</th>
                            <th>Task tier</th>
                            <th>Monthly cost</th>
                            <th>Monthly savings</th>
                          </tr>
                        </thead>
                        <tbody>
                          {alternatives.slice(0, 3).map((alt, i) => (
                            <tr key={alt.modelId}>
                              <td>
                                {i === 0 && (
                                  <span className="green">
                                    Top ranked · {modes[applied.input.mode]}
                                  </span>
                                )}
                                <h3>
                                  {i + 1}. {alt.modelName}
                                </h3>
                                <p>{alt.modelId.split("/")[0]}</p>
                                <details className="disclosure">
                                  <summary>
                                    Why this model?{" "}
                                    {alt.warnings.length > 0 &&
                                      "Review trade-offs"}
                                  </summary>
                                  <p>{alt.reason}</p>
                                  {alt.warnings.map((text) => (
                                    <p key={text}>{text}</p>
                                  ))}
                                </details>
                              </td>
                              <td>{alt.qualityTier}</td>
                              <td>{money(alt.monthlyCost)}</td>
                              <td>
                                {money(alt.monthlySavings)}
                                <p>{alt.savingsPercentage.toFixed(2)}%</p>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                  <details className="disclosure mt-5">
                    <summary>
                      <ChevronDown size={16} />
                      Standalone estimates & assumptions
                    </summary>
                    <CacheSummary caching={caching} />
                    <BatchSummary batch={batch} />
                    <RoutingSummary routing={routing} />
                  </details>
                </div>
              </details>
            ),
          )}
        </>
      )}
      <details className="panel">
        <summary>
          <ChevronDown size={16} /> Pricing, quality and assumptions
        </summary>
        <div className="pad space-y-2">
          <p>
            Estimates are not guaranteed. Preview models may change or
            disappear. Switching providers can require API, security and data
            residency reviews. Include migration and evaluation costs in your
            decision.
          </p>
          <Link href="/#methodology" className="action">
            Pricing sources and tier methodology →
          </Link>
          <p>
            Switching alone to the top-ranked alternatives saves{" "}
            {money(result.modelSwitchSavings.monthly)}/mo ·{" "}
            {money(result.modelSwitchSavings.annual)}/yr.
          </p>
          {result.assumptions.map((text) => (
            <p key={text}>{text}</p>
          ))}
        </div>
      </details>
      {!error && !sample && (
        <ReportActions
          key={result.requestId}
          snapshot={applied}
          disabled={pending}
          onSaved={(saved) => {
            setApplied(saved);
            sessionStorage.setItem(sessionKey, JSON.stringify(saved));
          }}
        />
      )}
      <div className="line panel pad">
        <div>
          <h2>{sample ? "Run your own analysis" : "Validate the plan"}</h2>
          <p>
            Test the selected models on real examples. This analysis is
            available in this tab.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link className="primary" href="/analysis/new">
            {sample ? "New analysis" : "Adjust workloads"}
          </Link>
        </div>
      </div>
    </>
  );
}

const volume = new Intl.NumberFormat("en-US", { maximumFractionDigits: 6 });

function RoutingSummary({
  routing: r,
}: {
  routing: Snapshot["result"]["workloads"][number]["routing"];
}) {
  const labels = {
    disabled: "Off",
    unavailable: "Unavailable",
    partial: "Estimated split",
    "complete-switch": "Complete switch",
  };
  return (
    <section className="border-b border-stone-200 py-4">
      <div className="line">
        <h3>Routing · {labels[r.status]}</h3>
        {r.recommended && (
          <span className="green">
            Save {money(r.monthlySavings)}/mo · {money(r.annualSavings)}/yr (
            {r.savingsPercentage.toFixed(2)}%)
          </span>
        )}
      </div>
      <p>{r.reason}</p>
      <div
        className="flex h-2 my-3 overflow-hidden rounded-sm bg-stone-200"
        aria-hidden="true"
      >
        <div
          className="bg-stone-400"
          style={{ flexGrow: r.retainedRequests }}
        />
        <div
          className="bg-emerald-800"
          style={{ flexGrow: r.routedRequests }}
        />
      </div>
      <p>
        Retained {volume.format(r.retainedRequests)} · {r.current.modelName} (
        {r.current.provider}) · {r.current.qualityTier ?? "Unrated"} ·{" "}
        {money(r.retainedCost)}/mo
      </p>
      {r.target && (
        <p className="green">
          Routed {volume.format(r.routedRequests)} · {r.target.modelName} (
          {r.target.provider}) · {r.target.qualityTier} · {money(r.routedCost)}
          /mo
        </p>
      )}
      {r.recommended && (
        <p>
          Estimated total {money(r.monthlyCost)}/mo before routing overhead.
        </p>
      )}
      {r.warnings.map((text) => (
        <p key={text}>{text}</p>
      ))}
      <details>
        <summary style={{ padding: "8px 0", fontSize: 14 }}>
          Routing assumptions
        </summary>
        {r.assumptions.map((text) => (
          <p key={text}>{text}</p>
        ))}
      </details>
    </section>
  );
}
const rate = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 6,
});

function BatchSummary({
  batch,
}: {
  batch: Snapshot["result"]["workloads"][number]["batch"];
}) {
  const { estimate, standardPrices, batchPrices } = batch;
  return (
    <section className="border-b border-stone-200 py-4">
      <div className="line">
        <h3>Batch processing · Standalone estimate</h3>
        {estimate && batch.recommended && (
          <span className="green">
            Save {money(estimate.monthlySavings)}/mo ·{" "}
            {money(estimate.annualSavings)}/yr (
            {estimate.savingsPercentage.toFixed(2)}%)
          </span>
        )}
      </div>
      <p>{batch.reason}</p>
      <p className="mt-2">
        {volume.format(batch.batchEligibleShare * 100)}% declared eligible ·
        Proposed monthly split: {volume.format(batch.standardRequests)} standard
        / {volume.format(batch.batchRequests)} batch requests
      </p>
      {estimate && (
        <p>
          {money(estimate.monthlyCost)}/mo total ·{" "}
          {money(estimate.standardCost)} standard · {money(estimate.batchCost)}{" "}
          batch
        </p>
      )}
      <p className="my-2">
        USD per million tokens (input / output) · Standard{" "}
        {rate.format(standardPrices.input)} /{" "}
        {rate.format(standardPrices.output)} · Batch{" "}
        {batchPrices
          ? rate.format(batchPrices.input) +
            " / " +
            rate.format(batchPrices.output)
          : "unavailable"}
      </p>
      {batch.assumptions.map((text) => (
        <p key={text}>{text}</p>
      ))}
    </section>
  );
}

function CacheSummary({
  caching,
}: {
  caching: Snapshot["result"]["workloads"][number]["caching"];
}) {
  const e = caching.estimate;
  const status = !caching.supported
    ? "Unsupported"
    : !caching.applicable
      ? "Ineligible"
      : caching.recommended
        ? "Recommended"
        : "Not economical";
  return (
    <div className="border-y border-stone-200 mt-5 py-4">
      <div className="line">
        <h3>Prompt caching · {status}</h3>
        {e && caching.recommended && (
          <span className="green">
            Save {money(e.monthlySavings)}/mo · {money(e.annualSavings)}/yr (
            {e.savingsPercentage.toFixed(2)}%)
          </span>
        )}
      </div>
      <p>{caching.reason}</p>
      {e && (
        <>
          <p>
            {money(e.monthlyCost)}/mo with caching ·{" "}
            {e.eligiblePrefixTokens.toLocaleString("en-US")} eligible tokens per
            request
            {e.retentionSeconds !== null &&
              " · " + e.retentionSeconds + "s retention"}
          </p>
          <details className="mt-2">
            <summary style={{ padding: 0, fontSize: 14 }}>
              View costs and assumptions
            </summary>
            <p className="my-2">
              Uncached input {money(e.monthlyNonCacheableCost)} · Reads{" "}
              {money(e.monthlyCachedInputCost)} ·{" "}
              {e.missBilling === "write" ? "Writes" : "Misses"}{" "}
              {money(e.monthlyMissCost)} · Storage {money(e.monthlyStorageCost)}{" "}
              · Output {money(e.monthlyOutputCost)}
            </p>
            {caching.assumptions.map((text) => (
              <p key={text}>{text}</p>
            ))}
          </details>
        </>
      )}
    </div>
  );
}
