import Link from "next/link";
import { Overview } from "@/components/overview";
import { Reports } from "@/components/reports";
import { Title } from "@/components/title";
import { getReports } from "@/services/reports";
export default function Dashboard() {
  const latest = getReports()[0];
  return (
    <>
      <Title
        name="Portfolio overview"
        eyebrow="Sample portfolio · Demonstration data"
      >
        {latest && <p>Illustrative figures · {latest.date}</p>}
      </Title>
      <p className="mb-6">
        These figures are invented to show how a report reads. They do not
        describe your usage or any saved report.{" "}
        <Link className="action" href="/analysis/new">
          Start your own analysis →
        </Link>
      </p>
      {latest && <Overview report={latest} />}
      {latest && (
        <Link className="action mt-5" href={"/reports/" + latest.id}>
          Open the full sample report →
        </Link>
      )}
      <Reports recent />
    </>
  );
}
