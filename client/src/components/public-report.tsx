import { notFound } from "next/navigation";
import Link from "next/link";
import { Title } from "./title";
import { CombinedReport } from "./combined-report";
import { Recreate, ShareReport } from "./share-report";
import { getPublicReport } from "@/services/public-report";

const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
}).format;
const count = new Intl.NumberFormat("en-US").format;
export async function PublicReport({ id }: { id: string }) {
  const report = await getPublicReport(id);
  if (!report) notFound();
  const prefs = report.preferences;
  return (
    <>
      <Title
        name="Saved report"
        sample={false}
        eyebrow="Public financial snapshot"
      >
        <div className="flex flex-wrap gap-3">
          <ShareReport
            annual={report.combined.technical.annualSavings}
            url={report.reportUrl}
          />
          <Link className="primary" href="/analysis/new">
            Analyze your workload
          </Link>
        </div>
      </Title>
      <p className="mb-4">
        Read-only snapshot · Estimates use the original workload and prices.
        Actual costs may vary.
      </p>
      <CombinedReport result={report} />
      <h2 id="plans" className="mb-4">
        Workload plans
      </h2>
      {report.workloads.map(
        (
          { input, current, baseline, combined, alternatives, pricing },
          index,
        ) => (
          <details
            className="panel workload-plan"
            key={index}
            open={index === 0}
          >
            <summary>
              <span>
                Workload {index + 1}
                <span className="caption">
                  {current.provider} · {current.modelName}
                </span>
              </span>
              <span>
                <span className="caption">
                  {combined.allocation === "keep"
                    ? "Keep"
                    : combined.allocation === "route"
                      ? "Route"
                      : "Switch"}
                </span>
                {combined.segments.map((s) => s.modelName).join(" + ")}
              </span>
              <span>
                <span className="caption">Current</span>
                {money(baseline.monthlyCost)}/mo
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
              <h3>
                {input.taskType} · {input.qualityRequirement} quality
              </h3>
              <p>
                {count(input.requestsPerMonth)} requests/mo ·{" "}
                {count(input.averageInputTokens)} input and{" "}
                {count(input.averageOutputTokens)} output tokens per call
              </p>
              <p>
                Monthly tokens · {count(baseline.monthlyInputTokens)} input /{" "}
                {count(baseline.monthlyOutputTokens)} output
              </p>
              <p>
                Effective rates per million · ${baseline.effectivePrices.input}{" "}
                input / ${baseline.effectivePrices.output} output · Current task
                tier {current.qualityTier ?? "unrated"}
                {baseline.conditions.longContext?.applied &&
                  " · Long-context rate"}
              </p>
              {pricing && (
                <a
                  className="action"
                  href={pricing.pricingSource}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Provider pricing ↗ · checked {pricing.lastVerified}
                </a>
              )}
              <p>
                Repeated prefix {input.repeatedPrefixShare * 100}% · Batch
                eligible {input.batchEligibleShare * 100}%
              </p>
              <h3 className="mt-5">Recommended allocation</h3>
              {combined.segments.map((s, i) => (
                <p key={i}>
                  {s.provider} · {s.modelName} · {count(s.requests)} requests ·{" "}
                  {s.qualityTier ?? "unrated"} tier {s.batch && " · Batch"}
                  {(s.standardCache || s.batchCache) && " · Cache"}
                </p>
              ))}
              <h3 className="mt-5">Standalone alternatives</h3>
              {alternatives.length ? (
                <table className="comparison mt-3">
                  <thead>
                    <tr>
                      <th>Model</th>
                      <th>Task tier</th>
                      <th>Monthly cost</th>
                      <th>Monthly savings</th>
                    </tr>
                  </thead>
                  <tbody>
                    {alternatives.map((a, i) => (
                      <tr key={i}>
                        <td>
                          {i === 0 && (
                            <small className="green">Top ranked</small>
                          )}
                          {a.modelName}
                          <p>
                            {a.provider}
                            {a.providerSwitch ? " · Migration required" : ""}
                          </p>
                        </td>
                        <td>{a.qualityTier}</td>
                        <td>{money(a.monthlyCost)}</td>
                        <td>{money(a.monthlySavings)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p>No cheaper eligible alternatives.</p>
              )}
            </div>
          </details>
        ),
      )}
      <details className="panel">
        <summary>Pricing and quality assumptions</summary>
        <div className="pad space-y-2">
          <p>
            USD list prices at peak rates. Average input length determines
            long-context pricing. Comparisons assume unchanged token usage.
            Standalone savings cannot be added to the combined plan.
          </p>
          <p>
            Ranking · {prefs.mode}
            {prefs.mode === "balanced"
              ? " · " + Math.round(prefs.costWeight * 100) + "% cost weight"
              : ""}{" "}
            ·{" "}
            {prefs.allowProviderSwitch ? "All providers" : "Same provider only"}
            . Task tiers are estimates. Validate quality on representative
            examples.
          </p>
          <p>
            Assumed cache hits {Math.round(prefs.cacheHitRate * 100)}% · Simpler
            requests {Math.round(prefs.routingShare * 100)}%. Separate models
            use independent caches.
          </p>
        </div>
      </details>
      <section className="panel pad line">
        <div>
          <h2>Try your own numbers</h2>
          <p>
            Copy the workload inputs into a new draft. New estimates use the
            current catalogue.
          </p>
        </div>
        <Recreate
          rows={report.workloads.map((w) => w.input)}
          allowProviderSwitch={prefs.allowProviderSwitch}
        />
      </section>
    </>
  );
}
