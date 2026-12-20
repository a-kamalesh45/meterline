import { Overview } from "@/components/overview";
import { Reports } from "@/components/reports";
import { Title } from "@/components/title";
import { getReports } from "@/services/reports";

export default function Dashboard() {
  const latest = getReports()[0];
  return (
    <>
      <Title name="Dashboard" />
      {latest && (
        <>
          <div className="line mb-3">
            <h2>{latest.name}</h2>
            <p>{latest.date}</p>
          </div>
          <Overview report={latest} />
        </>
      )}
      <Reports recent />
    </>
  );
}
