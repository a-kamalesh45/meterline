import { OpenReport } from "@/components/open-report";
import { Reports } from "@/components/reports";
import { Title } from "@/components/title";
export default function Page() {
  return (
    <>
      <Title
        name="Reports"
        sample={false}
        eyebrow="Sample reports and saved links"
      />
      <p className="mb-6">
        Sample reports use demonstration data. A saved report is one you created
        from your own analysis, and it opens only through its shareable link.
      </p>
      <OpenReport />
      <Reports />
    </>
  );
}
