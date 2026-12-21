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
        <Link className="primary" href="/analysis/new">
          Edit workloads
        </Link>
      </Title>
      {snapshot ? (
        <Results key={revision} initial={snapshot} />
      ) : (
        <p role="status" className={snapshot === undefined ? "skeleton" : ""}>
          {snapshot === null
            ? "Submit a workload to see your analysis."
            : "Loading analysis…"}
        </p>
      )}
    </>
  );
}
