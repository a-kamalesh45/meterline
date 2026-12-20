import Link from "next/link";
import { Details } from "@/components/reports";
import { Title } from "@/components/title";
import { getReports } from "@/services/reports";
export default function Page() {
  const report = getReports()[0];
  return (
    <>
      <Title name="Analysis results">
        <Link className="primary" href={"/reports/" + report.id}>
          View report
        </Link>
      </Title>
      <p className="mb-4">
        Example only. These amounts are independent of your inputs.
      </p>
      <Details report={report} />
    </>
  );
}
