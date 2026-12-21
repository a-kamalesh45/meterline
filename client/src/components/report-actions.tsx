"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Mail, X } from "lucide-react";
import { ShareReport } from "./share-report";
import { analyze, type Snapshot } from "@/services/analysis";
import { captureLead, type Delivery, type Intent } from "@/services/leads";

const actions = {
  save_report: [
    "Email my report",
    "Receive a one-time email with your estimated savings and a report link. Anyone with the link can view workload volumes, models and costs. No marketing or alerts.",
    "Our email provider accepted your report. Inbox delivery is not guaranteed.",
  ],
  request_call: [
    "Request a call",
    "Share your contact details to discuss workload fit and commitment terms.",
    "Call request recorded. No meeting has been booked.",
  ],
  price_alert: [
    "Request price-drop notifications",
    "Register interest in lower prices for this workload. Automated monitoring is not yet available.",
    "Price alert request recorded. Monitoring is not active yet.",
  ],
} as const;

type Props = {
  snapshot: Snapshot;
  disabled: boolean;
  onSaved: (snapshot: Snapshot) => void;
};

export function ReportActions({ snapshot, disabled, onSaved }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const active = useRef<AbortController | null>(null);
  const retryForm = useRef<FormData | null>(null);
  const [intent, choose] = useState<Intent>("save_report");
  const [pending, setPending] = useState(false);
  const [inDialog, setInDialog] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [delivery, setDelivery] = useState<Delivery>();
  const [wait, setWait] = useState(0);
  const wantsEmail = intent === "save_report";
  useEffect(() => {
    if (!wait) return;
    const timer = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);
  const { result, input } = snapshot;
  const savings = result.combined.technical.monthlySavings;
  const high = savings > 1000;
  const low = savings < 50;
  const [title, description, confirmation] = actions[intent];

  useEffect(() => () => active.current?.abort(), []);

  function open(next: Intent) {
    setInDialog(true);
    choose(next);
    setError("");
    setDone(false);
    setDelivery(undefined);
    retryForm.current = null;
    setWait(0);
    dialog.current?.showModal();
  }

  async function submit(form?: FormData) {
    if (active.current || disabled || (form && (wait || delivery?.limited)))
      return;
    const controller = new AbortController();
    active.current = controller;
    setPending(true);
    setError("");
    try {
      let reportId = result.reportId;
      if (!reportId) {
        const saved = await analyze(input, controller.signal, {
          requestId: result.requestId,
          expectedRevision: result.revision,
        });
        if (controller.signal.aborted) return;
        reportId = saved.reportId;
        if (!reportId)
          throw new Error(
            "Report storage is unavailable. Your analysis is still visible. Please retry.",
          );
        onSaved({ input, result: saved });
      }
      if (form) {
        const field = (key: string) => String(form.get(key) ?? "").trim();
        const response = await captureLead(
          {
            reportId,
            intent,
            email: field("email"),
            companyName: field("companyName"),
            role: field("role"),
            monthlySpendBand: field("monthlySpendBand"),
          },
          controller.signal,
        );
        if (wantsEmail && response.email.status !== "sent") {
          retryForm.current = form;
          setDelivery(response.email);
          setWait(response.email.retryAfter ?? 0);
          return;
        }
      }
      setDone(true);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Could not save. Please retry.",
      );
    } finally {
      active.current = null;
      setPending(false);
    }
  }

  return (
    <>
      <section className={"panel pad lead-actions" + (high ? " capacity" : "")}>
        <div>
          <h2>
            {high
              ? "Explore committed capacity with Meterline"
              : low
                ? savings <= 0
                  ? "No lower-cost technical plan found"
                  : "Technical savings are below $50 a month"
                : "Keep your analysis"}
          </h2>
          <p>
            {high
              ? "Discuss volume requirements before committing. The extra discount is hypothetical."
              : low
                ? "Migration effort may outweigh these savings. You can register interest in price drops."
                : "Get your savings summary and a link to this report by email."}
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          {result.reportUrl && !disabled && (
            <ShareReport
              annual={result.combined.technical.annualSavings}
              url={result.reportUrl}
            />
          )}
          {high && (
            <button
              disabled={disabled || pending}
              className="primary"
              onClick={() => open("request_call")}
            >
              Request a call
            </button>
          )}
          {low && (
            <button
              disabled={disabled || pending}
              onClick={() => open("price_alert")}
            >
              Price-drop notifications
            </button>
          )}
          <button
            disabled={disabled || pending}
            className={high ? "" : "primary"}
            onClick={() => open("save_report")}
          >
            <Mail size={17} />
            Email my report
          </button>
        </div>
      </section>
      <div className="storage-status" role="status">
        {result.reportId ? (
          <span>
            Snapshot saved · Anyone with your link can view the public report.
          </span>
        ) : (
          <>
            <span>
              {result.storage === "preview"
                ? "Finalize this revision to share a separate report without email."
                : "Storage unavailable. Your calculation is still available in this tab."}
            </span>
            <button disabled={pending || disabled} onClick={() => submit()}>
              {pending
                ? "Saving…"
                : result.storage === "preview"
                  ? "Finalize revision"
                  : "Retry saving"}
            </button>
          </>
        )}
        {result.reportId && (
          <Link className="action" href={"/reports/" + result.reportId}>
            View report →
          </Link>
        )}
      </div>
      {error && !inDialog && <em role="alert">{error}</em>}
      <dialog
        className="lead-dialog"
        ref={dialog}
        aria-labelledby="lead-title"
        onCancel={(e) => {
          if (pending) e.preventDefault();
        }}
        onClose={() => {
          retryForm.current = null;
          setInDialog(false);
          setError("");
          dialog.current?.querySelector("form")?.reset();
          dialog.current?.querySelector("details")?.removeAttribute("open");
        }}
      >
        <div className="line">
          <h2 id="lead-title">
            {done
              ? wantsEmail
                ? "Report accepted"
                : "Request recorded"
              : title}
          </h2>
          <button
            type="button"
            aria-label="Close"
            disabled={pending}
            onClick={() => dialog.current?.close()}
          >
            <X size={18} />
          </button>
        </div>
        {done ? (
          <div role="status">
            <p>{confirmation}</p>
            <button
              className="primary mt-5"
              onClick={() => dialog.current?.close()}
            >
              Done
            </button>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void submit(retryForm.current ?? new FormData(e.currentTarget));
            }}
          >
            <p>{description}</p>
            {!result.reportId && (
              <p>This also saves the displayed analysis as a snapshot.</p>
            )}
            <fieldset disabled={pending || !!delivery}>
              <label>
                Email address
                <input
                  name="email"
                  type="email"
                  required
                  maxLength={254}
                  autoComplete="email"
                  placeholder="you@company.com"
                />
              </label>
              <details className="disclosure">
                <summary>Professional details (optional)</summary>
                <label>
                  Company
                  <input
                    name="companyName"
                    maxLength={120}
                    autoComplete="organization"
                  />
                </label>
                <label>
                  Role
                  <input
                    name="role"
                    maxLength={80}
                    autoComplete="organization-title"
                  />
                </label>
                <label>
                  Monthly LLM spend (USD)
                  <select name="monthlySpendBand" defaultValue="">
                    <option value="">Prefer not to say</option>
                    {[
                      "Under $1,000",
                      "$1,000–$4,999",
                      "$5,000–$19,999",
                      "$20,000+",
                    ].map((band) => (
                      <option key={band}>{band}</option>
                    ))}
                  </select>
                </label>
              </details>
            </fieldset>
            {delivery && (
              <div role="status" className="rate-line">
                Your report and email address are saved.{" "}
                {delivery.status === "failed"
                  ? "We couldn’t send the email."
                  : "Email acceptance is unconfirmed. Check your inbox before retrying."}
                {delivery.limited &&
                  " The retry limit or time window has been reached."}
              </div>
            )}
            {error && <em role="alert">{error}</em>}
            <button
              type="submit"
              className="primary"
              disabled={pending || !!wait || delivery?.limited}
            >
              {pending
                ? wantsEmail
                  ? "Sending…"
                  : "Submitting…"
                : delivery?.limited
                  ? "Retries unavailable"
                  : wait
                    ? "Retry in " + wait + "s"
                    : delivery
                      ? "Retry email"
                      : title}
            </button>
          </form>
        )}
      </dialog>
    </>
  );
}
