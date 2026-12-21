import { notFound } from "next/navigation";
import { getReport, getReports } from "@/services/reports";
import { Details, Sharing } from "@/components/reports";
import { Title } from "@/components/title";
import { Suspense } from "react";
import { PublicReport } from "@/components/public-report";
import { z } from "zod";

import type { Metadata } from "next";
import { getPublicReport } from "@/services/public-report";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const privacy: Metadata = {
    robots: { index: false, follow: false },
    referrer: "no-referrer",
  };
  const sample = getReport(id);
  if (sample)
    return {
      ...privacy,
      title: sample.name + " · Sample report | Meterline",
      description:
        "Illustrative sample report with demonstration data, not a real account. Estimated monthly savings: " +
        new Intl.NumberFormat("en-US", {
          style: "currency",
          currency: "USD",
          maximumFractionDigits: 0,
        }).format(sample.saved) +
        ".",
    };
  const report = await getPublicReport(id).catch(() => null);
  if (!report) return privacy;
  const plan = report.combined.technical;
  const url = report.reportUrl;
  const title =
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(plan.annualSavings) + " estimated annual savings | Meterline";
  const description =
    plan.savingsPercentage.toFixed(2) +
    "% estimated reduction in monthly LLM costs. Explore this saved optimization plan.";
  const image = url + "/og";
  return {
    ...privacy,
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      type: "website",
      images: [{ url: image, width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  };
}
export function generateStaticParams() {
  return getReports().map(({ id }) => ({ id }));
}
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (z.uuidv4().safeParse(id).success)
    return (
      <Suspense
        fallback={
          <p className="skeleton" role="status">
            Loading saved report…
          </p>
        }
      >
        <PublicReport id={id} />
      </Suspense>
    );
  const report = getReport(id);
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
