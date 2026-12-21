"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Title } from "@/components/title";
import { Results } from "@/components/results";
import { sessionKey, type Snapshot } from "@/services/analysis";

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
        {snapshot && (
          <Link className="primary" href="/analysis/new">
            Edit workloads
          </Link>
        )}
      </Title>
      {snapshot ? (
        <Results key={revision} initial={snapshot} />
      ) : snapshot === null ? (
        <section className="panel pad empty" role="status">
          <h2>No active analysis</h2>
          <p>
            Results appear here after you submit workloads, and they are kept
            only for this browser tab. Start a new analysis, or look at an
            example first.
          </p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <Link className="primary" href="/analysis/new">
              Start a new analysis
            </Link>
            <Link className="action" href="/analysis/sample">
              Explore the sample analysis →
            </Link>
          </div>
        </section>
      ) : (
        <p role="status" className="skeleton">
          Loading analysis…
        </p>
      )}
    </>
  );
}
