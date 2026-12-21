import { z } from "zod";
import { request } from "./api";

const catalogue = z.array(
  z.object({
    id: z.string(),
    apiModelId: z.string(),
    name: z.string(),
    provider: z.string(),
    providerName: z.string(),
    pricing: z.object({
      standard: z.object({ input: z.number(), output: z.number() }),
    }),
    pricingSource: z.url(),
    lastVerified: z.string(),
    preview: z.boolean(),
  }),
);
export type Catalogue = z.infer<typeof catalogue>;
export const getCatalogue = (signal: AbortSignal) =>
  request("models", catalogue, { signal });
