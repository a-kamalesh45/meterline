import type { Report } from "@/types/report";
import { money } from "@/lib/format";
import { ArrowDownRight } from "lucide-react";

export function Overview({ report: r }: { report: Report }) {
  const step = Math.ceil(Math.max(...r.rows.map((row) => row[1])) / 2000) * 500;
  return (
    <section className="panel">
      <div className="metrics">
        {[
          ["Current monthly cost", r.current],
          ["Optimized monthly cost", r.optimized],
          ["Potential savings", r.saved],
        ].map(([label, value], i) => (
          <div key={label}>
            <p>{label}</p>
            <strong>{money(Number(value))}</strong>
            {i === 2 && (
              <span>
                <ArrowDownRight size={16} />
                {r.percent}
              </span>
            )}
          </div>
        ))}
      </div>
      <div className="chart">
        <div className="line">
          <h2>Cost by workload</h2>
          <div className="legend">
            <i />
            Current
            <i />
            Optimized
          </div>
        </div>
        <div className="plot">
          {[0, 1, 2, 3, 4].map((n) => (
            <div key={n} className="tick" style={{ bottom: n * 25 + "%" }}>
              <span>{money(n * step)}</span>
            </div>
          ))}
          {r.rows.map(([name, a, b]) => (
            <div
              className="pair"
              key={name}
              tabIndex={0}
              aria-label={
                name + ", current " + money(a) + ", optimized " + money(b)
              }
            >
              <i style={{ height: (a * 25) / step + "%" }} />
              <i style={{ height: (b * 25) / step + "%" }} />
              <span>{name}</span>
              <div className="tip">
                {name}
                <br />
                Current {money(a)}
                <br />
                Optimized {money(b)}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
