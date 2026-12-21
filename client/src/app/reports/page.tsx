import { Reports } from "@/components/reports";
import { Title } from "@/components/title";
export default function Page() {
  return (
    <>
      <Title
        name="Reports"
        sample={false}
        eyebrow="Illustrative and saved reports"
      />
      <p className="mb-6">
        Explore these examples or open a saved analysis using its shareable
        link.
      </p>
      <Reports />
    </>
  );
}
