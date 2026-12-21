"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Share2, Copy, X } from "lucide-react";
import type { Workload } from "@/schemas/workload.schema";

export function ShareReport({ url, annual }: { url: string; annual: number }) {
  const modal = useRef<HTMLDialogElement>(null);
  const [message, setMessage] = useState("");
  const [native, setNative] = useState(false);
  const title = "Meterline cost report";
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setMessage("Link copied.");
    } catch {
      setMessage("Select the link above and copy it manually.");
    }
  }
  async function share() {
    try {
      await navigator.share({ title, url });
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError"))
        setMessage("Sharing unavailable. Copy the link instead.");
    }
  }
  return (
    <>
      <button
        onClick={() => {
          setMessage("");
          setNative(typeof navigator.share === "function");
          modal.current?.showModal();
        }}
      >
        <Share2 size={17} />
        Share report
      </button>
      <dialog className="lead-dialog" ref={modal} aria-labelledby="share-title">
        <div className="line">
          <h2 id="share-title">Share report</h2>
          <button aria-label="Close" onClick={() => modal.current?.close()}>
            <X size={18} />
          </button>
        </div>
        <div className="preview">
          Meterline
          <strong>
            {annual.toLocaleString("en-US", {
              style: "currency",
              currency: "USD",
            })}
          </strong>
          Estimated annual savings
        </div>
        <p>
          Anyone with this link can see model choices, request volumes, token
          counts, quality requirements and savings. Workload names and contact
          details are hidden.
        </p>
        <input
          aria-label="Public report link"
          readOnly
          value={url}
          onFocus={(e) => e.target.select()}
        />
        <div className="flex gap-2 flex-wrap mt-4">
          <button className="primary" onClick={copy}>
            <Copy size={16} />
            Copy link
          </button>
          {native && <button onClick={share}>Share via device</button>}
        </div>
        <p role="status" key={message}>
          {message}
        </p>
        <div className="flex flex-wrap gap-5">
          <a
            className="action"
            target="_blank"
            rel="noopener noreferrer"
            href={
              "https://twitter.com/intent/tweet?url=" + encodeURIComponent(url)
            }
          >
            Share on X ↗
          </a>
          <a
            className="action"
            target="_blank"
            rel="noopener noreferrer"
            href={
              "https://www.linkedin.com/sharing/share-offsite/?url=" +
              encodeURIComponent(url)
            }
          >
            Share on LinkedIn ↗
          </a>
        </div>
      </dialog>
    </>
  );
}

export function Recreate({
  rows,
  allowProviderSwitch,
}: {
  rows: Workload[];
  allowProviderSwitch: boolean;
}) {
  const [error, setError] = useState("");
  const router = useRouter();
  function recreate() {
    try {
      const key = "meterline.draft.v1";
      if (
        localStorage.getItem(key) !== null &&
        !window.confirm(
          "Replace your saved workload draft with this report’s configuration? Your existing draft will be lost.",
        )
      )
        return;
      const workloads = rows.map((row) => ({
        ...row,
        repeatedPrefixShare: Number(
          (row.repeatedPrefixShare * 100).toPrecision(15),
        ),
        batchEligibleShare: Number(
          (row.batchEligibleShare * 100).toPrecision(15),
        ),
      }));
      localStorage.setItem(
        key,
        JSON.stringify({ workloads, allowProviderSwitch }),
      );
      router.push("/analysis/new?draft=" + crypto.randomUUID());
    } catch {
      setError(
        "Browser storage is unavailable. Your draft could not be created.",
      );
    }
  }
  return (
    <div>
      <button onClick={recreate}>Use as editable draft</button>
      {error && <em role="alert">{error}</em>}
    </div>
  );
}
