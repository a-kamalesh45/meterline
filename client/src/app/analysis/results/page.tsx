"use client";

import Link from "next/link";
import { CircleHelp } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Title } from "@/components/title";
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

export default function Page() {
  const [snapshot, setSnapshot] = useState<Snapshot | null>();
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      try {
        setSnapshot(JSON.parse(sessionStorage.getItem(sessionKey) ?? "null"));
        // Next can retain the previous results component across navigations.
        setRevision((previous) => previous + 1);
      } catch {
        setSnapshot(null);
      }
    });
    return () => {
      active = false;
    };
  }, []);
  return (
    <>
      <Title name="Analysis results" sample={false}>
        <Link className="primary" href="/analysis/new">
          Edit workloads
        </Link>
      </Title>
      {snapshot ? (
        <Results key={revision} initial={snapshot} />
      ) : (
        <p role="status">
          {snapshot === null
            ? "Submit a workload to see your analysis."
            : "Loading analysis…"}
        </p>
      )}
    </>
  );
}

function Results({ initial }: { initial: Snapshot }) {
  const [input, setInput] = useState(initial.input);
  const [result, setResult] = useState(initial.result);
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
        setResult(data);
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
  return (
    <>
      <div className="panel pad">
        <div className="line">
          <h2>Model switching</h2>
          <p>
            {input.allowProviderSwitch ? "All providers" : "Same provider only"}
          </p>
        </div>
        <div
          className="tabs mt-4 flex-wrap"
          role="group"
          aria-label="Ranking mode"
        >
          {(Object.keys(modes) as AnalysisRequest["mode"][]).map((mode) => (
            <button
              key={mode}
              aria-pressed={input.mode === mode}
              onClick={() => rerank({ ...input, mode })}
            >
              {modes[mode]}
            </button>
          ))}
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
          Savings use the first-ranked model per workload. Quality scores are
          ordinal estimates, not accuracy percentages.
        </p>
      </div>
      <section className="panel pad">
        <h2>Prompt caching · Standalone estimate</h2>
        <div className="flex items-center gap-2 mt-3">
          <label htmlFor="cache-hit">Cache hit rate {hitPercent}%</label>
          <button type="button" className="help border-0 p-1" aria-label="About cache hits" aria-describedby="cache-help">
            <CircleHelp size={16}/>
            <span role="tooltip" id="cache-help">Repeated prefix share is the portion of input repeated across requests. Hit rate estimates how often that eligible portion is served from cache.</span>
          </button>
        </div>
        <input id="cache-hit" type="range" min="0" max="100" value={hitPercent}
          aria-valuetext={hitPercent+"% cache hits"} aria-describedby="cache-help"
          style={{accentColor:"var(--accent)",padding:0}}
          onChange={e=>rerank({...input,cacheHitRate:e.target.valueAsNumber/100},300)}/>
        <p className="mt-2">Current models only. These savings cannot be added to model-switch savings.</p>
      </section>
      <div role="status">{pending ? "Updating recommendations…" : ""}</div>
      {error && (
        <div role="alert">
          {error}
          <button onClick={() => rerank(input)}>Retry</button>
        </div>
      )}
      {!pending && !error && (
        <>
          <div className="panel metrics">
            <div>
              <p>Current monthly cost</p>
              <strong>{money(result.baseline.monthlyCost)}</strong>
            </div>
            <div>
              <p>Current annual cost</p>
              <strong>{money(result.baseline.annualCost)}</strong>
            </div>
            <div>
              <p>Monthly switch savings</p>
              <strong>{money(result.modelSwitchSavings.monthly)}</strong>
              <p>{money(result.modelSwitchSavings.annual)} annually</p>
            </div>
          </div>
          {result.workloads.map(
            (
              { baseline: b, qualityTier, warnings, alternatives, reason, caching },
              index,
            ) => (
              <section className="panel pad" key={index}>
                <div className="line">
                  <h2>{b.name || "Workload " + (index + 1)}</h2>
                  <h3>
                    {money(b.monthlyCost)}/mo · {money(b.annualCost)}/yr
                  </h3>
                </div>
                <p className="my-2 break-all">
                  {b.modelId} · {input.workloads[index].taskType} ·{" "}
                  {qualityTier ?? "Unrated"}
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
                <CacheSummary caching={caching}/>
                <h3 className="mt-5">Model switching</h3>
                {!alternatives.length && <p className="mt-4">{reason}</p>}
                {alternatives.map((alt, i) => (
                  <div
                    key={alt.modelId}
                    className="border-t border-stone-200 mt-5 pt-4"
                  >
                    <div className="line">
                      <h3>
                        {i + 1}. {alt.modelName} · {alt.qualityTier}
                      </h3>
                      <span className="green">
                        Save {money(alt.monthlySavings)}/mo ·{" "}
                        {money(alt.annualSavings)}/yr (
                        {alt.savingsPercentage.toFixed(2)}%)
                      </span>
                    </div>
                    <p className="break-all">
                      {alt.modelId} · {money(alt.monthlyCost)}/mo ·{" "}
                      {money(alt.annualCost)}/yr
                    </p>
                    <p className="mt-2">{alt.reason}</p>
                    {alt.warnings.map((text) => (
                      <p key={text}>{text}</p>
                    ))}
                  </div>
                ))}
              </section>
            ),
          )}
        </>
      )}
      {result.assumptions.map((text) => (
        <p key={text}>{text}</p>
      ))}
    </>
  );
}

function CacheSummary({caching}:{caching:Snapshot["result"]["workloads"][number]["caching"]}){
  const e=caching.estimate;
  const status=!caching.supported?"Unsupported":!caching.applicable?"Ineligible":caching.recommended?"Recommended":"Not economical";
  return <div className="border-y border-stone-200 mt-5 py-4">
    <div className="line">
      <h3>Prompt caching · {status}</h3>
      {e && caching.recommended && <span className="green">Save {money(e.monthlySavings)}/mo · {money(e.annualSavings)}/yr ({e.savingsPercentage.toFixed(2)}%)</span>}
    </div>
    <p>{caching.reason}</p>
    {e && <>
      <p>{money(e.monthlyCost)}/mo with caching · {e.eligiblePrefixTokens.toLocaleString("en-US")} eligible tokens per request{e.retentionSeconds!==null && " · "+e.retentionSeconds+"s retention"}</p>
      <details className="mt-2">
        <summary style={{padding:0,fontSize:14}}>View costs and assumptions</summary>
        <p className="my-2">Uncached input {money(e.monthlyNonCacheableCost)} · Reads {money(e.monthlyCachedInputCost)} · {e.missBilling==="write"?"Writes":"Misses"} {money(e.monthlyMissCost)} · Storage {money(e.monthlyStorageCost)} · Output {money(e.monthlyOutputCost)}</p>
        {caching.assumptions.map(text=><p key={text}>{text}</p>)}
      </details>
    </>}
  </div>
}
