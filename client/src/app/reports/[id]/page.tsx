import { notFound } from "next/navigation";
import { getReport, getReports } from "@/services/reports";
import { Details, Sharing } from "@/components/reports";
import { Title } from "@/components/title";
export function generateStaticParams() {
  return getReports().map(({ id }) => ({ id }));
}
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const report = getReport((await params).id);
  if (!report) notFound();
  return (
    <>
      <Title name={report.name}>
        <Sharing />
      </Title>
      <Details report={report} />
    </>
  );
}
