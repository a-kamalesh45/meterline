import { z } from "zod";
import { request } from "./api";

export type Intent = "save_report" | "request_call" | "price_alert";
export type Lead = {
  reportId: string;
  intent: Intent;
  email: string;
  companyName?: string;
  role?: string;
  monthlySpendBand?: string;
};

const delivery = z.object({
  status: z.enum(["sent", "not_requested", "pending", "failed", "unknown"]),
  retryAfter: z.number().int().positive().optional(),
  limited: z.boolean().optional(),
});
export type Delivery = z.infer<typeof delivery>;

export function captureLead(lead: Lead, signal: AbortSignal) {
  return request(
    "leads",
    z.object({ accepted: z.literal(true), email: delivery }),
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...lead,
        sendReport: lead.intent === "save_report",
      }),
      signal,
    },
  );
}
