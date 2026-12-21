"use client";
import { useEffect, useRef, useState } from "react";
import type { Snapshot } from "@/services/analysis";

const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 4,
});
const money = usd.format;
const labels = {
  switching: "Full model switch",
  routing: "Partial routing",
  batching: "Batch processing",
  caching: "Prompt caching",
} as const;

const counterFormat = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
}).format;
function Counter({ value }: { value: number }) {
  const el = useRef<HTMLSpanElement>(null);
  const previous = useRef(0);
  const format = counterFormat;
  useEffect(() => {
    const node = el.current;
    if (!node || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const start = performance.now(),
      from = previous.current;
    previous.current = value;
    let frame = 0;
    function draw(now: number) {
      const t = Math.min(1, Math.max(0, (now - start) / 240));
      if (node)
        node.textContent = format(
          t === 1 ? value : from + (value - from) * (1 - (1 - t) ** 3),
        );
      if (t < 1) frame = requestAnimationFrame(draw);
    }
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [value, format]);
  return <span ref={el}>{format(value)}</span>;
}
const actions = [
  [
    "switching",
    "Switch models",
    "Move eligible traffic to lower-priced models. Test output quality before migration.",
  ],
  [
    "routing",
    "Route simpler requests",
    "Use a smaller model for routine calls. Check classification errors and routing overhead.",
  ],
  [
    "batching",
    "Queue flexible requests",
    "Send non-urgent calls to batch endpoints. Allow up to 24 hours for completion.",
  ],
  [
    "caching",
    "Reuse shared prompts",
    "Keep repeated instructions first. Check hit rates and storage charges.",
  ],
] as const;

export function CombinedReport({
  result,
}: {
  result: Pick<Snapshot["result"], "baseline" | "combined">;
}) {
  const {
    technical,
    final,
    contributions,
    storage,
    committedCapacityDiscount,
  } = result.combined;
  const [optimized, setOptimized] = useState(true);
  const current = result.baseline.monthlyCost;
  const stages = (Object.keys(labels) as Array<keyof typeof labels>).reduce(
    (rows, key) => {
      const start = rows.at(-1)?.end ?? current;
      const end =
        key === "caching" ? technical.monthlyCost : start - contributions[key];
      rows.push({ key, start, end });
      return rows;
    },
    [] as { key: keyof typeof labels; start: number; end: number }[],
  );
  const scale = Math.max(
    current,
    ...stages.map((row) => row.end),
    Number.EPSILON,
  );

  const monthly = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format;
  const rows = [
    {
      label: "Current spend",
      from: 0,
      to: current,
      amount: current,
      kind: "total",
    },
    ...stages.map(({ key, start, end }) => ({
      label: labels[key],
      from: start,
      to: end,
      amount: contributions[key],
      kind: start < end ? "increase" : "saving",
    })),
    {
      label: "Optimized spend",
      from: 0,
      to: technical.monthlyCost,
      amount: technical.monthlyCost,
      kind: "total",
    },
  ];
  return (
    <>
      <section className="statement">
        <div className="summary-grid">
          <svg
            viewBox="0 0 620 360"
            aria-hidden="true"
            preserveAspectRatio="none"
          >
            {Array.from({ length: 29 }, (_, i) => (
              <path
                key={i}
                fill="none"
                stroke="currentColor"
                d={`M${-20 + i * 12} 390 C${390 + i * 4} 220 ${-40 + i * 10} ${
                  120 + i * 8
                } 670 ${-80 + i * 8}`}
              />
            ))}
          </svg>
          <div>
            <p>Potential monthly savings</p>
            <strong className="amount">
              <Counter value={technical.monthlySavings} />
            </strong>
            <p>
              <b>{technical.savingsPercentage.toFixed(2)}% reduction</b> ·{" "}
              {monthly(technical.annualSavings)} per year
            </p>
          </div>
          <div className="compare">
            <div className="line">
              {["Current", "Optimized"].map((label, i) => (
                <button
                  key={label}
                  aria-pressed={optimized === !!i}
                  onClick={() => setOptimized(!!i)}
                >
                  {label}
                  <strong>
                    <Counter value={i ? technical.monthlyCost : current} />
                  </strong>
                </button>
              ))}
            </div>
            <div className="split" aria-hidden>
              <i
                style={{
                  width:
                    ((optimized ? technical.monthlyCost : current) / scale) *
                      100 +
                    "%",
                }}
              />
            </div>
            <p aria-live="polite">
              {optimized
                ? monthly(technical.monthlyCost) +
                  " remaining · " +
                  monthly(technical.monthlySavings) +
                  " saved"
                : monthly(current) + " before optimization"}{" "}
              / mo
            </p>
          </div>
        </div>
        <div className="insights">
          <div className="pad">
            <div className="line">
              <h2>Monthly savings by contribution</h2>
              <p>USD · estimated</p>
            </div>
            <figure aria-label="Monthly cost waterfall">
              {rows.map(({ label, from, to, amount, kind }, i) => (
                <div
                  key={label}
                  className={"step " + kind + (amount === 0 ? " zero" : "")}
                  tabIndex={0}
                >
                  <span>{label}</span>
                  <div className="track" aria-hidden="true">
                    <i
                      style={{
                        left: (Math.min(from, to) / scale) * 100 + "%",
                        width: (Math.abs(from - to) / scale) * 100 + "%",
                        animationDelay: i * 45 + "ms",
                      }}
                    />
                    {i < rows.length - 1 && (
                      <b style={{ left: (to / scale) * 100 + "%" }} />
                    )}
                  </div>
                  <span>
                    {kind === "total"
                      ? ""
                      : amount > 0
                        ? "−"
                        : amount < 0
                          ? "+"
                          : ""}
                    {money(Math.abs(amount))}
                    {i === 0 && "/mo"}
                  </span>
                  <div className="tip" role="tooltip">
                    Monthly spend after this step · {money(to)}
                  </div>
                </div>
              ))}
            </figure>
            <p className="caption">
              Combined plan in execution order. Rounding may affect totals.
            </p>
          </div>
          <section className="pad actions-list">
            <h2>Recommended actions</h2>
            {actions
              .filter(([key]) => contributions[key] !== 0)
              .sort(([a], [b]) => contributions[b] - contributions[a])
              .map(([key, title, why]) => (
                <div key={key}>
                  <div>
                    <div className="line">
                      <h3>{title}</h3>
                      <strong>{money(contributions[key])}/mo</strong>
                    </div>
                    <p>{why}</p>
                  </div>
                </div>
              ))}
            {actions.every(([key]) => !contributions[key]) && (
              <p className="mt-4">
                Keep the current setup. Check eligibility and quality
                constraints in the workload breakdown.
              </p>
            )}
            <a href="#plans" className="action mt-5">
              Review workload plans ↓
            </a>
          </section>
        </div>
        <div className="pad">
          <div className="scenario">
            <div className="line">
              <h3>Hypothetical Meterline commitment</h3>
              <strong>
                Monthly cost with commitment ·{" "}
                <span>
                  {final.monthlyCost > 0 && final.monthlyCost < 0.01
                    ? money(final.monthlyCost)
                    : monthly(final.monthlyCost)}
                </span>
              </strong>
            </div>
            <p>
              Total potential savings of {monthly(final.monthlySavings)}/mo ·{" "}
              {monthly(final.annualSavings)}/yr (
              {final.savingsPercentage.toFixed(2)}%).
            </p>
            <p>
              An additional {money(contributions.committedCapacity)}/mo assumes
              a {committedCapacityDiscount * 100}% discount on remaining tokens.
              Storage of {money(storage)}/mo is excluded. Terms and stacking
              require confirmation.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}

export function SelectedPlan({
  plan,
}: {
  plan: Snapshot["result"]["workloads"][number]["combined"];
}) {
  const action = {
    keep: "Keep current model",
    switch: "Full model switch",
    route: "Partial routing",
  };
  return (
    <div className="mt-5 border-t border-stone-200 pt-4">
      <h2>Combined plan · {action[plan.allocation]}</h2>
      {plan.segments.map((segment) => (
        <div key={segment.modelId} className="my-3">
          <h3>
            {segment.modelName} · {segment.qualityTier ?? "Unrated"}
          </h3>
          <p className="capitalize">
            {segment.provider} · {segment.requests.toLocaleString("en-US")}{" "}
            requests
          </p>
          <p>
            {segment.batch ? "Batch eligible traffic" : "Standard processing"}
            {segment.standardCache ? " · Standard cache" : ""}
            {segment.batchCache ? " · Batch cache" : ""}
          </p>
          <details className="disclosure">
            <summary>Cost details</summary>
            <p>
              Tokens {money(segment.tokens)} · Storage {money(segment.storage)}{" "}
              · With commitment {money(segment.finalCost)}/mo
            </p>
          </details>
          {segment.warnings.map((text) => (
            <p key={text}>{text}</p>
          ))}
        </div>
      ))}
      <p>
        Technical cost {money(plan.technical.monthlyCost)}/mo · Savings{" "}
        {money(plan.technical.monthlySavings)}/mo
      </p>
      <p className="green">
        With hypothetical commitment {money(plan.final.monthlyCost)}/mo ·
        Savings {money(plan.final.monthlySavings)}/mo or{" "}
        {money(plan.final.annualSavings)}/yr
      </p>
      <details>
        <summary style={{ padding: "10px 0", fontSize: 14 }}>
          Why other strategies were excluded
        </summary>
        {plan.rejected.map((text) => (
          <p key={text}>{text}</p>
        ))}
        {plan.segments.map((s) =>
          s.rejected.map((text) => (
            <p key={s.modelId + text}>
              {s.modelName} · {text}
            </p>
          )),
        )}
      </details>
    </div>
  );
}
