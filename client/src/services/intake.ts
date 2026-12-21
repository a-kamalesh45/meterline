import { z } from "zod";
import { request } from "./api";
import type { Workload } from "@/schemas/workload.schema";

const field = z.object({
  value: z.union([z.string(), z.number()]).nullable(),
  provenance: z.enum(["provided", "inferred", "missing"]),
  explanation: z.string().nullable(),
});
const draft = z.object({
  name: field,
  provider: field,
  model: field,
  requestsPerMonth: field,
  averageInputTokens: field,
  averageOutputTokens: field,
  taskType: field,
  qualityRequirement: field,
  repeatedPrefixShare: field,
  batchEligibleShare: field,
} satisfies Record<keyof Workload, typeof field>);
export type Draft = z.infer<typeof draft>;

export function formValues(row: Draft) {
  return Object.fromEntries(
    Object.entries(row).flatMap(([key, { value }]) => {
      if (value === null) return [];
      return [
        [
          key,
          key.endsWith("Share")
            ? Number((Number(value) * 100).toPrecision(15))
            : value,
        ],
      ];
    }),
  ) as Partial<Workload>;
}

export function extract(description: string, signal: AbortSignal) {
  return request(
    "intake",
    z.object({
      workloads: z.array(draft).min(1).max(20),
      warnings: z.array(z.string()),
    }),
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ description }),
      signal: AbortSignal.any([signal, AbortSignal.timeout(18000)]),
    },
  );
}
