"use client";
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { extract, formValues, type Draft } from "@/services/intake";
import { analyze, sessionKey } from "@/services/analysis";
import {
  useForm,
  useFieldArray,
  useWatch,
  type UseFormReturn,
} from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ChevronDown, Trash2, Plus, CircleHelp } from "lucide-react";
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
  frontier: "Frontier",
  "good-enough": "Good enough",
  cheapest: "Cheapest",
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
  expanded,
  toggle,
  draft,
  models,
  form,
  index,
  remove,
}: {
  models: Catalogue;
  draft?: Draft;
  expanded: boolean;
  toggle: () => void;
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
        <input
          type="number"
          step="any"
          placeholder={i >= 3 ? "0–100" : "Required"}
          {...register(`${path}.${key}`, {
            setValueAs: (v) => (v === "" ? NaN : Number(v)),
          })}
        />
        {hint(key)}
      </Field>
      {i >= 3 && (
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
      )}
    </div>
  ));
  return (
    <div className="panel relative">
      {remove && (
        <button
          type="button"
          className="remove"
          aria-label={"Remove workload " + (index + 1)}
          onClick={remove}
        >
          <Trash2 size={17} />
        </button>
      )}
      <details open={expanded} className="editor">
        <summary
          onClick={(event) => {
            event.preventDefault();
            toggle();
          }}
        >
          <ChevronDown size={18} />
          {row?.name?.trim() || "Workload " + (index + 1)}{" "}
          <span className="caption">
            {selected?.name}{" "}
            {row?.requestsPerMonth > 0 &&
              " · " +
                row.requestsPerMonth.toLocaleString("en-US") +
                " calls/mo"}
          </span>
          {err && <em>Check fields</em>}
        </summary>
        <div className="fields">
          <h3>Model configuration</h3>
          <div className="model-fields">
            <Field label="Workload name (optional)" error={err?.name?.message}>
              <input
                placeholder="e.g. Support chat"
                {...register(`${path}.name`, {
                  setValueAs: (v) => (v === "" ? undefined : v),
                })}
              />
              {hint("name")}
            </Field>
            <div className="two">
              <Field
                label="Provider"
                error={err?.provider && "Select a provider."}
              >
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
              <Field
                label="Model"
                error={err?.model && "Select a matching model."}
              >
                <select
                  {...register(`${path}.model`)}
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
          </div>
          {selected && (
            <details className="price">
              <summary>
                <ChevronDown size={15} />
                Standard USD per million tokens · $
                {selected.pricing.standard.input} input / $
                {selected.pricing.standard.output} output
              </summary>
              <a
                className="action"
                href={selected.pricingSource}
                target="_blank"
                rel="noopener noreferrer"
              >
                Provider pricing ↗ · checked {selected.lastVerified}
              </a>
            </details>
          )}
          {models.some((m) => m.id === row?.model && m.preview) && (
            <p role="status">
              Preview model. Stability and availability may change.
            </p>
          )}
          <h3>Monthly usage</h3>
          <div className="three">{numeric.slice(0, 3)}</div>
          <h3>Quality & optimization</h3>
          <div className="two">
            <Field
              label="Task type"
              help="Choose the primary task performed by this workload."
              error={err?.taskType && "Select a task."}
            >
              <select {...register(`${path}.taskType`)}>
                <option value="">Select task</option>
                {options(tasks)}
              </select>
              {hint("taskType")}
            </Field>
            <Field
              label="Quality requirement"
              help="Your desired balance between quality and cost."
              error={err?.qualityRequirement && "Select a requirement."}
            >
              <select {...register(`${path}.qualityRequirement`)}>
                <option value="">Select quality</option>
                {options(quality)}
              </select>
              {hint("qualityRequirement")}
            </Field>
          </div>
          <details
            className="advanced"
            open={
              !!draft || !!err?.batchEligibleShare || !!err?.repeatedPrefixShare
            }
          >
            <summary>
              <ChevronDown size={16} /> Prompt reuse & batching{" "}
              <span className="caption">
                {Number.isFinite(row?.repeatedPrefixShare) &&
                Number.isFinite(row?.batchEligibleShare)
                  ? row.repeatedPrefixShare +
                    "% · " +
                    row.batchEligibleShare +
                    "%"
                  : "Required"}
              </span>
            </summary>
            <p className="mb-4">
              Use 0 for unique prompts or for requests that cannot wait.
            </p>
            <div className="two">{numeric.slice(3)}</div>
          </details>
        </div>
      </details>
    </div>
  );
}

export default function Workloads() {
  const [expanded, expand] = useState(0);
  const [natural, setNatural] = useState(false);
  const [description, setDescription] = useState("");
  const [extracting, setExtracting] = useState(false);
  const [intakeError, setIntakeError] = useState("");
  const [reviewed, setReviewed] = useState(false);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [models, setModels] = useState<Catalogue>();
  const [failure, setFailure] = useState("");
  const [attempt, retry] = useState(0);
  const router = useRouter();
  const active = useRef<AbortController | null>(null);
  useEffect(() => () => active.current?.abort(), []);
  const busy = useRef(false);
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
        } catch {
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
      const result = await analyze(input, controller.signal);
      if (controller.signal.aborted) return;
      sessionStorage.setItem(sessionKey, JSON.stringify({ input, result }));
      busy.current = false;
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
  const providers = [
    ...new Set(
      rows
        .map(
          (r) => models?.find((m) => m.provider === r.provider)?.providerName,
        )
        .filter(Boolean),
    ),
  ];
  const requests = rows.reduce(
    (sum, r) =>
      sum +
      (Number.isSafeInteger(r.requestsPerMonth) && r.requestsPerMonth > 0
        ? r.requestsPerMonth
        : 0),
    0,
  );
  const needsReview = sources.some(Boolean);
  return (
    <>
      <div className="tabs">
        {["Enter workload manually", "Describe your workload"].map(
          (label, i) => (
            <button
              key={label}
              aria-pressed={natural === !!i}
              disabled={extracting || form.formState.isSubmitting}
              onClick={() => setNatural(!!i)}
            >
              {label}
            </button>
          ),
        )}
      </div>
      <section
        hidden={!natural}
        className="panel pad intake"
        aria-busy={extracting}
      >
        <div className="line mb-4">
          <h2>Start with a description</h2>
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
                Example · {label}
              </button>
            ))}
          </div>
        </div>
        <p className="mb-5">
          Include the model, traffic, tokens per call and quality needs. You’ll
          review each workload before analysis.
        </p>
        <label>
          Describe your workloads
          <textarea
            rows={7}
            value={description}
            disabled={extracting}
            maxLength={4000}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Include provider, model, monthly volume, typical input and output lengths, and quality needs."
          />
        </label>
        <p className="my-4">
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
            {extracting ? "Extracting…" : "Extract workloads"}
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
                      .querySelectorAll(".editor")
                      [first]?.scrollIntoView({ block: "start" }),
                );
              }
            })(event)
          }
        >
          <div>
            <div className="line mb-4">
              <h2>Workloads</h2>
              <p>{fields.length} of 20</p>
            </div>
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
              disabled={form.formState.isSubmitting}
              onChange={() => setReviewed(false)}
            >
              {fields.map((field, index) => (
                <Section
                  expanded={expanded === index}
                  toggle={() => expand(expanded === index ? -1 : index)}
                  models={models}
                  draft={sources[index]}
                  key={field.id}
                  index={index}
                  form={form}
                  remove={
                    fields.length > 1
                      ? () => {
                          remove(index);
                          expand(Math.max(0, index - 1));
                          setReviewed(false);
                        }
                      : undefined
                  }
                />
              ))}

              <button
                type="button"
                disabled={fields.length >= 20 || form.formState.isSubmitting}
                onClick={() => {
                  expand(fields.length);
                  append({ ...blank } as Workload, { shouldFocus: false });
                  requestAnimationFrame(
                    () =>
                      document
                        .querySelector(".editor[open]")
                        ?.scrollIntoView({ block: "nearest" }),
                  );
                  setReviewed(false);
                }}
              >
                <Plus size={16} />
                Add workload
              </button>
            </fieldset>
          </div>
          <section className="panel pad review">
            <h2>Analysis overview</h2>
            <dl>
              <dt>Workloads</dt>
              <dd>{fields.length}</dd>
              <dt>Providers</dt>
              <dd>{providers.join(", ") || "—"}</dd>
              <dt>Monthly requests</dt>
              <dd>{requests.toLocaleString("en-US")}</dd>
            </dl>
            <label className="check">
              <input
                style={{ width: "auto", margin: 0 }}
                type="checkbox"
                {...form.register("allowProviderSwitch")}
              />{" "}
              Allow switching providers
            </label>
            <p className="mb-5 mt-1">
              Compare eligible models across providers.
            </p>

            {needsReview && (
              <label className="flex items-center gap-2 mb-5">
                <input
                  type="checkbox"
                  style={{ width: "auto", margin: 0 }}
                  checked={reviewed}
                  onChange={(e) => setReviewed(e.target.checked)}
                />
                I reviewed the extracted workloads and checked the inferred
                values.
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
            {error && <em role="alert">{error}</em>}
            <p className="mt-4">Drafts are saved in this browser.</p>
          </section>
        </form>
      )}
    </>
  );
}
