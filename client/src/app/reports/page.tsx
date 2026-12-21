import { Reports } from "@/components/reports";
import { Title } from "@/components/title";
export default function Page() {
  return (
    <>
      <Title name="Reports" />
      <p className="mb-6">
        Explore example portfolios and compare monthly costs. Personal analyses
        are not saved here.
      </p>
      <Reports />
    </>
  );
}
