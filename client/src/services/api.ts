import { z } from "zod";

const base = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

export async function request<T>(
  path: string,
  schema: z.ZodType<T>,
  options: RequestInit,
) {
  let response: Response;
  try {
    response = await fetch(base + "/api/" + path, {
      ...options,
      signal: AbortSignal.any([
        AbortSignal.timeout(20000),
        ...(options.signal ? [options.signal] : []),
      ]),
    });
  } catch {
    throw new Error(
      "Cannot reach Meterline. Check your connection and API URL.",
    );
  }
  const body = await response.json().catch(() => null);
  if (!response.ok || !body?.success) {
    const issue = body?.error?.issues?.[0];
    throw new Error(
      issue
        ? issue.path.join(".") + " — " + issue.message
        : body?.error?.message || "The API returned an unexpected response.",
    );
  }
  const parsed = schema.safeParse(body.data);
  if (!parsed.success)
    throw new Error("The API response is incomplete. Please retry.");
  return parsed.data;
}
