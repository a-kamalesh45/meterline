import { Overview } from "@/components/overview";
import { Reports } from "@/components/reports";
import { getReports } from "@/services/reports";
export default function Dashboard() {
  const latest = getReports()[0];
  return (
    <>
      <div className="title">
        <h1>Portfolio overview</h1>
        <p>Sample portfolio · {latest?.date}</p>
      </div>
      {latest && <Overview report={latest} />}
      <Reports recent />
    </>
  );
}
