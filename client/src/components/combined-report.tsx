import { useEffect, useRef } from "react";
import { ArrowRightLeft, Split, Layers, Database } from "lucide-react";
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
  committedCapacity: "Hypothetical commitment",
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
    ArrowRightLeft,
    "Switch models",
    "Move eligible traffic to lower-priced models. Test output quality before migration.",
  ],
  [
    "routing",
    Split,
    "Route simpler requests",
    "Use a smaller model for routine calls. Check classification errors and routing overhead.",
  ],
  [
    "batching",
    Layers,
    "Queue flexible requests",
    "Send non-urgent calls to batch endpoints. Allow up to 24 hours for completion.",
  ],
  [
    "caching",
    Database,
    "Reuse shared prompts",
    "Keep repeated instructions first. Check hit rates and storage charges.",
  ],
] as const;

export function CombinedReport({ result }: { result: Snapshot["result"] }) {
  const {
    technical,
    final,
    contributions,
    storage,
    committedCapacityDiscount,
  } = result.combined;
  const current = result.baseline.monthlyCost;
  const stages = (Object.keys(labels) as Array<keyof typeof labels>).reduce(
    (rows, key) => {
      const start = rows.at(-1)?.end ?? current;
      const end =
        key === "committedCapacity"
          ? final.monthlyCost
          : key === "caching"
            ? technical.monthlyCost
            : start - contributions[key];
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
  const efficient = technical.monthlySavings <= 0;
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
      kind:
        key === "committedCapacity"
          ? "contract"
          : start < end
            ? "increase"
            : "saving",
    })),
    {
      label: "With commitment",
      from: 0,
      to: final.monthlyCost,
      amount: final.monthlyCost,
      kind: "total",
    },
  ];
  return (
    <>
      <section className="panel statement">
        <div className="summary-grid">
          <div>
            <p>Potential monthly savings · technical plan</p>
            <strong>
              <Counter value={technical.monthlySavings} />
            </strong>
            <p>
              {technical.savingsPercentage.toFixed(2)}% reduction ·{" "}
              {monthly(technical.annualSavings)} per year
            </p>
          </div>
          <div>
            <p>Current monthly spend</p>
            <strong>
              <Counter value={current} />
            </strong>
          </div>
          <div>
            <p>Optimized monthly spend</p>
            <strong>
              <Counter value={technical.monthlyCost} />
            </strong>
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
              Monthly estimates in USD. Rounding may affect totals.
            </p>
          </div>
          <section className="pad actions-list">
            <h2>Recommended actions</h2>
            {actions
              .filter(([key]) => contributions[key] !== 0)
              .sort(([a], [b]) => contributions[b] - contributions[a])
              .map(([key, Icon, title, why]) => (
                <div key={key}>
                  <Icon size={20} />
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
              <strong>{money(final.monthlyCost)}/mo</strong>
            </div>
            <p>
              Total potential savings of {monthly(final.monthlySavings)}/mo ·{" "}
              {monthly(final.annualSavings)}/yr (
              {final.savingsPercentage.toFixed(2)}%).
            </p>
            <p>
              This assumes a {committedCapacityDiscount * 100}% discount on
              remaining tokens. Storage of {money(storage)}/mo is excluded.
              Terms and stacking require confirmation.
            </p>
          </div>
        </div>
      </section>
      {final.monthlySavings > 1000 && (
        <section className="panel pad capacity">
          <h2>Explore committed capacity with Meterline</h2>
          <p>
            Predictable usage could save an additional{" "}
            {money(contributions.committedCapacity)} per month under this
            scenario. Confirm volume requirements and terms before committing.
          </p>
          <button className="mt-3" disabled>
            Contact Meterline · Coming soon
          </button>
        </section>
      )}
      {(efficient || technical.monthlySavings < 50) && (
        <section className="panel pad">
          <h2>
            {efficient
              ? "No lower-cost technical plan found"
              : "Estimated savings are below $50 a month"}
          </h2>
          <p>
            {efficient
              ? "No eligible technical change reduced this estimate. Check any model limitations below."
              : "Consider migration effort before switching."}
          </p>
          <button disabled className="mt-3">
            Price-drop notifications · Coming soon
          </button>
        </section>
      )}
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
