import type { Report } from "@/types/report";
import { money } from "@/lib/format";
export function SplitBar({
  current,
  optimized,
}: {
  current: number;
  optimized: number;
}) {
  return (
    <div className="split" aria-hidden>
      <i style={{ width: (current ? optimized / current : 0) * 100 + "%" }} />
    </div>
  );
}
export function Overview({ report: r }: { report: Report }) {
  const peak = Math.max(...r.rows.map((row) => row[1]), 1);
  return (
    <>
      <section className="opportunity">
        <div>
          <p>Potential monthly savings</p>
          <strong className="amount">{money(r.saved)}</strong>
          <span>{r.percent} reduction</span>
        </div>
        <div>
          <p>Current spend</p>
          <strong>{money(r.current)}</strong>
        </div>
        <div>
          <p>Optimized spend</p>
          <strong>{money(r.optimized)}</strong>
        </div>
        <div>
          <p>Annual savings</p>
          <strong>{money(r.saved * 12)}</strong>
        </div>
      </section>
      <SplitBar current={r.current} optimized={r.optimized} />
      <div className="line keyline">
        <span>Optimized spend</span>
        <span>Recoverable savings</span>
      </div>
      <section className="division">
        <div className="line">
          <h2>{r.name}</h2>
          <p>Monthly estimates · USD</p>
        </div>
        <div className="distribution">
          {[...r.rows]
            .sort((a, b) => b[1] - b[2] - (a[1] - a[2]))
            .map(([name, a, b]) => (
              <div key={name}>
                <b>{name}</b>
                <div style={{ width: (a / peak) * 100 + "%" }}>
                  <SplitBar current={a} optimized={b} />
                </div>
                <span>
                  {money(a)} → {money(b)}
                </span>
                <strong className="green">Save {money(a - b)}</strong>
              </div>
            ))}
        </div>
      </section>
    </>
  );
}
