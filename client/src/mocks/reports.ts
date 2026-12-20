import type { Report } from "@/types/report";

// Illustrative monthly totals only. No model rates or user data.
export const reports: Report[] = [
  {
    id: "production",
    name: "Production workloads",
    date: "Dec 18, 2026",
    current: 12840,
    optimized: 7980,
    saved: 4860,
    percent: "37.9%",
    rows: [
      ["Support chat", 3600, 2160],
      ["Document QA", 2450, 1680],
      ["Code review", 2980, 1820],
      ["Summaries", 1650, 870],
      ["Extraction", 920, 570],
      ["Agents", 1240, 880],
    ],
  },
  {
    id: "support",
    name: "Customer support",
    date: "Dec 15, 2026",
    current: 4280,
    optimized: 3020,
    saved: 1260,
    percent: "29.4%",
    rows: [
      ["Live chat", 2300, 1820],
      ["Triage", 980, 510],
      ["Summaries", 1000, 690],
    ],
  },
  {
    id: "developer",
    name: "Developer tools",
    date: "Dec 11, 2026",
    current: 6900,
    optimized: 4485,
    saved: 2415,
    percent: "35%",
    rows: [
      ["Review", 4300, 2700],
      ["Completion", 2600, 1785],
    ],
  },
  {
    id: "documents",
    name: "Document processing",
    date: "Dec 04, 2026",
    current: 3200,
    optimized: 2400,
    saved: 800,
    percent: "25%",
    rows: [
      ["Extraction", 2000, 1630],
      ["Indexing", 1200, 770],
    ],
  },
];

export const suggestions = [
  [
    "Review repeated prefixes",
    "Check whether stable instructions can be reused across requests. Confirm cache eligibility and retention with the provider.",
    "Keep user-specific context separate and check for stale responses.",
  ],
  [
    "Review asynchronous work",
    "Identify requests that can wait for a batch window. Verify provider terms before estimating savings.",
    "Delayed delivery may be unsuitable for interactive workloads. Compare output quality on representative inputs.",
  ],
];
