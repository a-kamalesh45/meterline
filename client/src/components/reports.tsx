import Link from "next/link";
import { ArrowRight, ChevronRight, FileText, Mail, Share2 } from "lucide-react";
import { getReports, getSampleSuggestions } from "@/services/reports";
import type { Report } from "@/types/report";
import { money } from "@/lib/format";
import { Overview } from "./overview";

export function Reports({ recent = false }: { recent?: boolean }) {
  const reports = getReports().slice(0, recent ? 3 : undefined);
  return (
    <section className="panel">
      {recent && (
        <div className="line pad">
          <h2>Recent sample reports</h2>
          <Link className="action" href="/reports">
            View all <ArrowRight size={15} />
          </Link>
        </div>
      )}
      {reports.length ? (
        <div className="overflow-x-auto">
          <table className="reports-table">
            <thead>
              <tr>
                {[
                  "Report",
                  "Date",
                  "Workloads",
                  "Current",
                  "Optimized",
                  "Savings",
                  "",
                ].map((t) => (
                  <th key={t}>{t}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {reports.map((r) => (
                <tr key={r.id}>
                  <td>
                    <Link href={"/reports/" + r.id}>
                      <FileText size={17} />
                      {r.name}
                    </Link>
                  </td>
                  <td>{r.date}</td>
                  <td>{r.rows.length}</td>
                  <td>{money(r.current)}</td>
                  <td>{money(r.optimized)}</td>
                  <td className="green">{money(r.saved)}</td>
                  <td>
                    <ChevronRight size={15} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="pad">
          No sample reports available. Start an analysis with your own usage.
        </p>
      )}
    </section>
  );
}

export function Details({ report: r }: { report: Report }) {
  return (
    <>
      <Overview report={r} />
      <section className="panel overflow-x-auto">
        <h2 className="pad">Workload breakdown</h2>
        <table>
          <thead>
            <tr>
              <th>Workload</th>
              <th>Current</th>
              <th>Optimized</th>
              <th>Savings</th>
            </tr>
          </thead>
          <tbody>
            {r.rows.map(([name, a, b]) => (
              <tr key={name}>
                <td>{name}</td>
                <td>{money(a)}</td>
                <td>{money(b)}</td>
                <td className="green">{money(a - b)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <h2 className="mb-3">Sample recommendations</h2>
      <div className="grid gap-4 md:grid-cols-2">
        {getSampleSuggestions().map(([title, text, quality]) => (
          <article className="panel pad" key={title}>
            <h3>{title}</h3>
            <p>{text}</p>
            <details className="disclosure">
              <summary>Quality considerations</summary>
              <p>{quality}</p>
            </details>
          </article>
        ))}
      </div>
    </>
  );
}

export function Sharing() {
  return (
    <div>
      <div className="flex gap-2">
        <button disabled>
          <Share2 size={16} />
          Share
        </button>
        <button disabled>
          <Mail size={16} />
          Email
        </button>
      </div>
      <p className="mt-1 text-xs">Sharing and email unavailable</p>
    </div>
  );
}
