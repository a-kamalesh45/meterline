"use client";
import { useState, useEffect, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { extract, formValues, type Draft } from "@/services/intake";
import { analyze, sessionKey } from "@/services/analysis";
import {
  Controller,
  useForm,
  useFieldArray,
  useWatch,
  type UseFormReturn,
} from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ModelSearch, Quantity } from "./studio-controls";
import { Trash2, Plus, CircleHelp } from "lucide-react";
import { formSchema, type Workload } from "@/schemas/workload.schema";
import { getCatalogue, type Catalogue } from "@/services/catalogue.service";

type Form = z.infer<ReturnType<typeof formSchema>>;
const blank: Partial<Workload> = { provider: "", model: "" };
const tasks = {
  chat: "Chat",
  "classification-extraction": "Classification & extraction",
  summarization: "Summarization",
  "code-generation": "Code generation",
  "rag-qa": "RAG / Question answering",
  "agentic-multi-step": "Agentic / Multi-step",
} satisfies Record<Workload["taskType"], string>;
const quality = {
  frontier: "Must stay frontier",
  "good-enough": "Good enough is fine",
  cheapest: "Cheapest that works",
} satisfies Record<Workload["qualityRequirement"], string>;
function options(values: Record<string, string>) {
  return Object.entries(values).map(([id, label]) => (
    <option key={id} value={id}>
      {label}
    </option>
  ));
}
function Field({
  label,
  help,
  error,
  children,
}: {
  label: string;
  help?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <label>
      <span>
        {label}{" "}
        {help && (
          <span className="help" tabIndex={0} aria-label={help}>
            <CircleHelp size={14} />
            <span role="tooltip">{help}</span>
          </span>
        )}
      </span>
      {children}
      {error && <em role="alert">{error}</em>}
    </label>
  );
}
const numbers = [
  [
    "requestsPerMonth",
    "Monthly requests",
    "Number of calls in a typical month. Use a positive whole number.",
  ],
  [
    "averageInputTokens",
    "Avg. input tokens",
    "Include prompts, instructions and context per request.",
  ],
  [
    "averageOutputTokens",
    "Avg. output tokens",
    "Average generated tokens per response, including zero.",
  ],
  [
    "repeatedPrefixShare",
    "Repeated prefix (%)",
    "Repeated prefix share measures how much input is identical at the start of requests. Cache hit rate estimates how often that eligible prefix is reused from cache.",
  ],
  [
    "batchEligibleShare",
    "Batch eligible (%)",
    "Percentage of requests that can wait up to 24 hours for asynchronous processing, from 0 to 100. Unfinished requests may expire.",
  ],
] as const;

function Section({
  draft,
  onChoose,
  models,
  form,
  index,
  remove,
}: {
  onChoose: () => void;
  models: Catalogue;
  draft?: Draft;
  form: UseFormReturn<Form>;
  index: number;
  remove?: () => void;
}) {
  const path = `workloads.${index}` as const;
  const {
    register,
    control,
    setValue,
    formState: { errors },
  } = form;
  const row = useWatch({ control, name: path });
  const original = draft && formValues(draft);
  function hint(key: keyof Workload) {
    if (!draft) return;
    const value = row?.[key];
    if (value == null || value === "" || Number.isNaN(value))
      return key !== "name" && <em>Missing · required</em>;
    const source = draft[key];
    if (source.provenance === "inferred" && original?.[key] === value)
      return (
        <small className="block mt-1">Inferred · {source.explanation}</small>
      );
  }
  const selected = models.find((m) => m.id === row?.model);
  const providers = Object.fromEntries(
    models.map((m) => [m.provider, m.providerName]),
  );
  const err = errors.workloads?.[index];
  const numeric = numbers.map(([key, label, help], i) => (
    <div key={key}>
      <Field
        label={label}
        help={help}
        error={
          err?.[key] &&
          (i >= 3
            ? "Enter a percentage from 0 to 100."
            : i === 0
              ? "Enter a positive safe integer."
              : i === 1
                ? "Enter a number above zero."
                : "Enter zero or more.")
        }
      >
        <Controller
          name={`${path}.${key}`}
          control={control}
          render={({ field }) => (
            <Quantity
              field={field}
              unit={i >= 3 ? "%" : i === 0 ? "calls" : "tokens"}
            />
          )}
        />
        {hint(key)}
      </Field>
      {i >= 3 && (
        <>
          <input
            aria-label={label + " slider"}
            type="range"
            min="0"
            max="100"
            value={Number.isFinite(row?.[key]) ? row[key] : 0}
            onChange={(e) =>
              setValue(`${path}.${key}`, e.target.valueAsNumber, {
                shouldDirty: true,
                shouldValidate: true,
              })
            }
          />
          <small>
            {Number.isFinite(row?.[key]) && row[key] >= 0 && row[key] <= 100
              ? (100 - row[key]).toLocaleString("en-US", {
                  maximumFractionDigits: 6,
                }) +
                "% " +
                (i === 3 ? "unique input" : "immediate requests")
              : i === 3
                ? "Share of input identical across prompts"
                : "Share of calls that can wait up to 24 hours"}
          </small>
        </>
      )}
    </div>
  ));

  const hasVolume =
    row?.averageInputTokens > 0 && row?.averageOutputTokens >= 0;
  const share = hasVolume
    ? (100 * row.averageInputTokens) /
      (row.averageInputTokens + row.averageOutputTokens)
    : 0;
  return (
    <div className="active-document">
      <div className="editor">
        <div className="name-row">
          <input
            aria-label="Workload name (optional)"
            placeholder={"Workload " + (index + 1)}
            {...register(`${path}.name`, {
              setValueAs: (v) => (v === "" ? undefined : v),
            })}
          />
          {remove && (
            <button
              type="button"
              aria-label={"Remove workload " + (index + 1)}
              onClick={remove}
            >
              <Trash2 size={17} />
            </button>
          )}
        </div>
        {hint("name")}
        {err?.name && <em role="alert">Enter a name or leave it blank.</em>}
        <div className="line">
          <h2>Model</h2>
          <ModelSearch
            models={models}
            choose={(m) => {
              onChoose();
              setValue(`${path}.provider`, m.provider, {
                shouldDirty: true,
                shouldValidate: true,
              });
              setValue(`${path}.model`, m.id, {
                shouldDirty: true,
                shouldValidate: true,
              });
            }}
          />
        </div>
        <div className="two">
          <Field label="Provider" error={err?.provider && "Select a provider."}>
            <select
              {...register(`${path}.provider`, {
                onChange: () => setValue(`${path}.model`, ""),
              })}
            >
              <option value="">Select provider</option>
              {options(providers)}
            </select>
            {hint("provider")}
          </Field>
          <Field label="Model" error={err?.model && "Select a matching model."}>
            <select
              {...register(`${path}.model`)}
              value={row?.model ?? ""}
              disabled={!row?.provider}
            >
              <option value="">Select model</option>
              {models
                .filter((m) => m.provider === row?.provider)
                .map((m) => (
                  <option value={m.id} key={m.id}>
                    {m.name}
                    {m.preview ? " (preview)" : ""}
                  </option>
                ))}
            </select>
            {hint("model")}
          </Field>
        </div>
        <h2>Usage</h2>
        <div className="usage">{numeric.slice(0, 3)}</div>
        {hasVolume && (
          <div className="volume">
            <div aria-hidden>
              <i style={{ width: share + "%" }} />
            </div>
            <small>
              Tokens per request · {share.toFixed(1)}% input /{" "}
              {(100 - share).toFixed(1)}% output
            </small>
          </div>
        )}
        <h2>Task & quality</h2>
        <Field label="Task type" error={err?.taskType && "Select a task."}>
          <select {...register(`${path}.taskType`)}>
            <option value="">Select task</option>
            {options(tasks)}
          </select>
          {hint("taskType")}
        </Field>
        <fieldset className="quality">
          <legend>Quality requirement</legend>
          {Object.entries(quality).map(([id, label], i) => (
            <label key={id}>
              <input
                type="radio"
                value={id}
                {...register(`${path}.qualityRequirement`)}
              />
              <span>
                {label}
                <small>
                  {["Leading performance", "Everyday tasks", "Basic tasks"][i]}
                </small>
              </span>
            </label>
          ))}
          {hint("qualityRequirement")}
          {err?.qualityRequirement && (
            <em role="alert">Select a quality requirement.</em>
          )}
        </fieldset>
        <details className="advanced" open>
          <summary>Prompt reuse & batching</summary>
          <p>Enter 0 for unique prompts or requests that cannot wait.</p>
          <div className="two">{numeric.slice(3)}</div>
        </details>
      </div>
      <aside className="inspector" key={row?.model}>
        {selected ? (
          <>
            <p>{selected.providerName}</p>
            <h2>{selected.name}</h2>
            {row.taskType && (
              <p>
                {tasks[row.taskType]} ·{" "}
                {selected.quality?.[row.taskType] ?? "Unrated"}
              </p>
            )}
            {selected.preview && (
              <p role="status">
                Preview model. Stability and availability may change.
              </p>
            )}
            <h3>Standard pricing</h3>
            <p>USD per million tokens</p>
            <dl>
              <dt>Input</dt>
              <dd>${selected.pricing.standard.input}</dd>
              <dt>Output</dt>
              <dd>${selected.pricing.standard.output}</dd>
            </dl>
            <a
              className="action"
              href={selected.pricingSource}
              target="_blank"
              rel="noopener noreferrer"
            >
              Provider pricing ↗
            </a>
            <small>Checked {selected.lastVerified}</small>
          </>
        ) : (
          <>
            <h2>Model guide</h2>
            <p>
              Choose your current model to see its token rates and task quality
              tier.
            </p>
            <button
              type="button"
              className="action"
              onClick={(e) =>
                e.currentTarget
                  .closest(".active-document")
                  ?.querySelector<HTMLButtonElement>(".search-trigger")
                  ?.click()
              }
            >
              Browse {models.length} models →
            </button>
          </>
        )}
        <details>
          <summary>How to count tokens</summary>
          <p>
            Include system instructions and context in the input. Use average
            generated tokens for output, including zero when appropriate.
          </p>
        </details>
      </aside>
    </div>
  );
}

export default function Workloads() {
  const search = useSearchParams();
  return <WorkloadEditor key={search.get("draft") ?? "current"} />;
}

function WorkloadEditor() {
  const [saved, setSaved] = useState<boolean>();
  const [expanded, expand] = useState(0);
  const [natural, setNatural] = useState(false);
  const [description, setDescription] = useState("");
  const [extracting, setExtracting] = useState(false);
  const [intakeError, setIntakeError] = useState("");
  const [reviewed, setReviewed] = useState(false);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [models, setModels] = useState<Catalogue>();
  const entryList = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const list = entryList.current;
    if (!list) return;
    const reveal = () => {
      const active = list.querySelector<HTMLElement>('[aria-pressed="true"]');
      if (!active) return;
      const rect = active.getBoundingClientRect(),
        bounds = list.getBoundingClientRect();
      if (rect.top < bounds.top || rect.bottom > bounds.bottom)
        list.scrollTop += rect.top - bounds.top;
      if (rect.left < bounds.left || rect.right > bounds.right)
        list.scrollLeft += rect.left - bounds.left;
    };
    const observer = new ResizeObserver(reveal);
    observer.observe(list);
    return () => observer.disconnect();
  }, [expanded, models, natural]);

  const [failure, setFailure] = useState("");
  const [attempt, retry] = useState(0);
  const router = useRouter();
  const active = useRef<AbortController | null>(null);
  useEffect(() => () => active.current?.abort(), []);
  const busy = useRef(false);
  const attemptKey = useRef<{ input: string; requestId: string } | null>(null);
  useEffect(() => {
    busy.current = false;
    attemptKey.current = null;
  }, []);
  const form = useForm<Form>({
    resolver: zodResolver(formSchema(models ?? [])),
    defaultValues: { workloads: [blank], allowProviderSwitch: false },
  });
  const { reset, subscribe } = form;
  useEffect(() => {
    if (models) return;
    const controller = new AbortController();
    getCatalogue(controller.signal)
      .then((items) => {
        if (controller.signal.aborted) return;
        if (!items.length) {
          setFailure("The model catalogue is empty.");
          return;
        }
        try {
          const raw = localStorage.getItem("meterline.draft.v1");
          if (raw) {
            const draft = JSON.parse(raw, (_, value) =>
              value === null ? undefined : value,
            );
            if (
              Array.isArray(draft.workloads) &&
              draft.workloads.length > 0 &&
              draft.workloads.length <= 20
            ) {
              reset(draft);
              setSaved(true);
            }
          }
        } catch {
          setError("Could not restore the saved draft.");
        }
        setModels(items);
      })
      .catch((e) => {
        if (!controller.signal.aborted) setFailure(e.message);
      });
    return () => controller.abort();
  }, [attempt, reset, models]);
  useEffect(() => {
    if (!models) return;
    return subscribe({
      formState: { values: true },
      callback: ({ values: value }) => {
        try {
          localStorage.setItem("meterline.draft.v1", JSON.stringify(value));
          setSaved(true);
        } catch {
          setSaved(false);
          setError("Browser storage is unavailable. Changes may not persist.");
        }
      },
    });
  }, [models, subscribe]);
  async function runExtraction() {
    setExtracting(true);
    setIntakeError("");
    try {
      const controller = new AbortController();
      active.current = controller;
      const data = await extract(description, controller.signal);
      if (controller.signal.aborted) return;
      setReviewed(false);
      setError("");
      expand(0);
      setWarnings(data.warnings);
      reset({
        allowProviderSwitch: form.getValues("allowProviderSwitch"),
        workloads: data.workloads.map((intake) => ({
          ...blank,
          ...formValues(intake),
          intake,
        })),
      });
      setNatural(false);
    } catch (e) {
      setIntakeError(e instanceof Error ? e.message : "Extraction failed.");
    } finally {
      setExtracting(false);
    }
  }
  async function submit(values: Form) {
    if (extracting || (needsReview && !reviewed)) return;
    if (busy.current) return;
    busy.current = true;
    setError("");
    const input = {
      ...values,
      mode: "balanced" as const,
      costWeight: 0.5,
      cacheHitRate: 0.8,
      routingShare: 0.2,
      workloads: values.workloads.map((row) => ({
        ...row,
        repeatedPrefixShare: row.repeatedPrefixShare / 100,
        batchEligibleShare: row.batchEligibleShare / 100,
      })),
    };
    try {
      const controller = new AbortController();
      active.current = controller;
      const serialized = JSON.stringify(input);
      if (attemptKey.current?.input !== serialized)
        attemptKey.current = {
          input: serialized,
          requestId: crypto.randomUUID(),
        };
      const result = await analyze(input, controller.signal, {
        requestId: attemptKey.current.requestId,
      });
      if (controller.signal.aborted) return;
      sessionStorage.setItem(sessionKey, JSON.stringify({ input, result }));
      router.push("/analysis/results");
    } catch (e) {
      busy.current = false;
      setError(e instanceof Error ? e.message : "Unable to analyze workloads.");
    }
  }
  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "workloads",
  });
  const sources = fields.map(
    (field) => (field as Workload & { intake?: Draft }).intake,
  );
  const rows = useWatch({ control: form.control, name: "workloads" });
  const needsReview = sources.some(Boolean);
  return (
    <>
      <div className="tabs">
        {["Manual entry", "Describe your workload"].map((label, i) => (
          <button
            key={label}
            aria-pressed={natural === !!i}
            disabled={extracting || form.formState.isSubmitting}
            onClick={() => setNatural(!!i)}
          >
            {label}
          </button>
        ))}
      </div>
      <section hidden={!natural} className="intake" aria-busy={extracting}>
        <div className="line mb-4">
          <h2>Describe your workload.</h2>
          <div className="flex flex-wrap gap-2">
            {["Support chat", "Document summaries"].map((label, i) => (
              <button
                key={label}
                disabled={extracting}
                onClick={() =>
                  setDescription(
                    i
                      ? "We summarize 50k documents monthly using GPT-6.1 Terra. Each has 4000 input and 500 output tokens. 80% can wait a day. No shared prefix. Good enough quality."
                      : "Our support chat uses OpenAI GPT-6.3 Astra for 100k requests per month, averaging 2000 input and 350 output tokens. Half the input is a shared prefix. All requests are real time. We need frontier quality.",
                  )
                }
              >
                Insert {label}
              </button>
            ))}
          </div>
        </div>
        <p className="mb-5">
          Include the model, traffic, tokens per call and quality needs. You’ll
          review each workload before analysis.
        </p>
        <label>
          <span className="sr-only">Describe your workloads</span>
          <textarea
            rows={6}
            value={description}
            disabled={extracting}
            maxLength={4000}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Our support team handles 100,000 conversations each month…"
          />
        </label>
        <p className="my-4" aria-live="polite">
          {description.length} / 4,000 · Extraction sends this text to OpenAI
          and replaces your saved workloads on success. Omit secrets and
          personal data.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <button
            className="primary"
            onClick={runExtraction}
            disabled={!description.trim() || extracting || !models}
          >
            {extracting ? "Preparing workloads…" : "Extract workloads"}
          </button>
          {intakeError && <em role="alert">{intakeError}</em>}
          {failure && <p role="alert">{failure}</p>}
          <button disabled={extracting} onClick={() => setNatural(false)}>
            Enter manually
          </button>
        </div>
      </section>
      {!models ? (
        !natural &&
        (failure ? (
          <div role="alert">
            {failure}
            <button
              onClick={() => {
                setFailure("");
                retry(attempt + 1);
              }}
            >
              Retry catalogue
            </button>
          </div>
        ) : (
          <p className="skeleton" role="status">
            Loading models...
          </p>
        ))
      ) : (
        <form
          hidden={natural}
          className="workspace"
          noValidate
          onSubmit={(event) =>
            form.handleSubmit(submit, (errors) => {
              const first = fields.findIndex((_, i) => errors.workloads?.[i]);
              if (first >= 0) {
                expand(first);
                requestAnimationFrame(
                  () =>
                    document
                      .querySelector(".editor")
                      ?.scrollIntoView({ block: "start" }),
                );
              }
            })(event)
          }
        >
          {needsReview && (
            <p role="status" className="rate-line mb-4">
              Draft ready for review. Check inferred values and complete the
              missing fields.
            </p>
          )}
          {warnings.map((message) => (
            <p role="status" key={message}>
              {message}
            </p>
          ))}

          <fieldset
            className="studio"
            disabled={form.formState.isSubmitting}
            onChange={() => setReviewed(false)}
          >
            <div className="navigator">
              <div className="line">
                <h3>Workloads</h3>
                <small>{fields.length} / 20</small>
              </div>
              <div className="entries" ref={entryList}>
                {fields.map((f, i) => {
                  const row = rows[i];
                  const model = models.find((m) => m.id === row?.model);
                  const incomplete =
                    sources[i] &&
                    Object.keys(sources[i]).some(
                      (k) =>
                        k !== "name" &&
                        (!row ||
                          row[k as keyof Workload] == null ||
                          row[k as keyof Workload] === "" ||
                          Number.isNaN(row[k as keyof Workload])),
                    );
                  return (
                    <button
                      key={f.id}
                      type="button"
                      aria-pressed={i === expanded}
                      onClick={() => expand(i)}
                    >
                      {row?.name?.trim() || "Workload " + (i + 1)}
                      <small>
                        {model?.name || "Choose model"}
                        {row?.requestsPerMonth > 0 &&
                          " · " +
                            row.requestsPerMonth.toLocaleString("en-US") +
                            " calls/mo"}
                      </small>
                      {(form.formState.errors.workloads?.[i] || incomplete) && (
                        <em>Check fields</em>
                      )}
                    </button>
                  );
                })}
              </div>
              <button
                className="action"
                type="button"
                disabled={fields.length >= 20}
                onClick={() => {
                  expand(fields.length);
                  append({ ...blank } as Workload, { shouldFocus: false });
                  setReviewed(false);
                }}
              >
                <Plus size={16} />
                Add workload
              </button>
            </div>
            {fields[expanded] && (
              <Section
                onChoose={() => setReviewed(false)}
                key={fields[expanded].id}
                index={expanded}
                form={form}
                draft={sources[expanded]}
                models={models}
                remove={
                  fields.length > 1
                    ? () => {
                        remove(expanded);
                        expand(Math.max(0, expanded - 1));
                        setReviewed(false);
                      }
                    : undefined
                }
              />
            )}
          </fieldset>
          <section className="review">
            <div>
              <b>
                {fields.length} workload{fields.length > 1 ? "s" : ""}
              </b>
              <small>
                {saved === false
                  ? "Draft unavailable"
                  : saved
                    ? "Draft saved in this browser"
                    : "Draft stays in this browser"}
              </small>
            </div>
            <label className="check">
              <input
                style={{ width: "auto", margin: 0 }}
                type="checkbox"
                {...form.register("allowProviderSwitch")}
              />{" "}
              Allow switching providers
            </label>

            {needsReview && (
              <label className="check">
                <input
                  type="checkbox"
                  style={{ width: "auto", margin: 0 }}
                  checked={reviewed}
                  onChange={(e) => setReviewed(e.target.checked)}
                />
                I reviewed the extracted values.
              </label>
            )}

            <button
              type="submit"
              disabled={
                form.formState.isSubmitting || (needsReview && !reviewed)
              }
              className="primary"
            >
              {form.formState.isSubmitting
                ? "Analyzing..."
                : "Analyze workloads"}
            </button>
            {form.formState.errors.workloads && (
              <em role="alert">Check the marked workload fields.</em>
            )}
            {error && <em role="alert">{error}</em>}
            <small>
              Analysis saves a shareable report when storage is available. No
              email required.
            </small>
          </section>
        </form>
      )}
    </>
  );
}
