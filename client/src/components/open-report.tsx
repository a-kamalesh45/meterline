"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { z } from "zod";

const uuid = z.uuidv4();

// Accepts a bare report ID or a shareable URL. Only the ID is used, and the
// app navigates to its own /reports/<id> route, never to the pasted origin.
function reportId(value: string) {
  const text = value.trim();
  if (uuid.safeParse(text).success) return text.toLowerCase();
  try {
    const url = new URL(text);
    const match = /^\/reports\/([^/]+)\/?$/i.exec(url.pathname);
    if (["http:", "https:"].includes(url.protocol) && match && uuid.safeParse(match[1]).success)
      return match[1].toLowerCase();
  } catch {
    // Not a URL.
  }
  return null;
}

export function OpenReport() {
  const router = useRouter();
  const [error, setError] = useState("");
  return (
    <form
      className="open-report"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        const field = new FormData(event.currentTarget).get("report");
        const id = reportId(typeof field === "string" ? field : "");
        if (!id) return setError("Enter a report link or a valid report ID.");
        setError("");
        router.push("/reports/" + id);
      }}
    >
      <label htmlFor="open-report">Open a saved report</label>
      <div>
        <input
          id="open-report"
          name="report"
          autoComplete="off"
          spellCheck={false}
          placeholder="Paste a report link or ID"
          aria-invalid={!!error}
          aria-describedby={error ? "open-report-error" : undefined}
          onChange={() => error && setError("")}
        />
        <button className="action" type="submit">
          Open →
        </button>
      </div>
      {error && (
        <em id="open-report-error" role="alert">
          {error}
        </em>
      )}
    </form>
  );
}
