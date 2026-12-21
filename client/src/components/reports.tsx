import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { getReports, getSampleSuggestions } from "@/services/reports";
import type { Report } from "@/types/report";
import { money } from "@/lib/format";
import { Overview } from "./overview";
export function Reports({ recent = false }: { recent?: boolean }) {
  const reports = getReports().slice(0, recent ? 3 : undefined);
  return (
    <section className="division">
      <div className="line">
        <h2>{recent ? "Recent sample reports" : "Sample reports"}</h2>
        {recent ? (
          <Link className="action" href="/reports">
            View all →
          </Link>
        ) : (
          <p>Demonstration data · Monthly estimates · USD</p>
        )}
      </div>
      <div className="journal">
        {reports.map((r) => (
          <Link href={"/reports/" + r.id} key={r.id}>
            <div>
              <h3>{r.name}</h3>
              <p>
                {r.date} · {r.rows.length} workloads
              </p>
            </div>
            <span>
              {money(r.current)} → {money(r.optimized)}
            </span>
            <strong className="green">
              {money(r.saved)} saved <small>{r.percent} reduction</small>
            </strong>
            <ArrowUpRight size={19} />
          </Link>
        ))}
      </div>
      {!reports.length && <p>No sample reports available.</p>}
    </section>
  );
}
export function Details({ report: r }: { report: Report }) {
  return (
    <>
      <Overview report={r} />
      <section className="division">
        <h2>Sample recommendations</h2>
        {getSampleSuggestions().map(([title, text, quality]) => (
          <article className="recommend" key={title}>
            <h3>{title}</h3>
            <div>
              <p>{text}</p>
              <details>
                <summary>Quality considerations</summary>
                <p>{quality}</p>
              </details>
            </div>
          </article>
        ))}
        <Link className="action" href="/analysis/sample">
          Try the interactive analysis →
        </Link>
      </section>
    </>
  );
}
export function Sharing() {
  return <p>Illustrative only · Start your own analysis to share results.</p>;
}
