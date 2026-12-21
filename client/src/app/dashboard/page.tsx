import { Overview } from "@/components/overview";
import { Reports } from "@/components/reports";
import { Title } from "@/components/title";
import { getReports } from "@/services/reports";

export default function Dashboard() {
  const latest = getReports()[0];
  return (
    <>
      <Title name="Dashboard" />
      <p className="mb-6">Explore an example portfolio. Your analyses stay in the current browser tab and are not added to these reports.</p>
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
