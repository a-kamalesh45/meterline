"use client";
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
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
    "Percentage of requests that can wait for asynchronous processing, from 0 to 100.",
  ],
] as const;

function Section({
  models,
  form,
  index,
  remove,
}: {
  models: Catalogue;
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
  const providers = Object.fromEntries(
    models.map((m) => [m.provider, m.providerName]),
  );
  const err = errors.workloads?.[index];
  const numeric = numbers.map(([key, label, help], i) => (
    <Field
      key={key}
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
    </Field>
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
      <details open>
        <summary>
          <ChevronDown size={18} />
          {row?.name?.trim() || "Workload " + (index + 1)} <p>{row?.model}</p>
        </summary>
        <div className="fields">
          <Field label="Workload name (optional)" error={err?.name?.message}>
            <input
              placeholder="e.g. Support chat"
              {...register(`${path}.name`, {
                setValueAs: (v) => (v === "" ? undefined : v),
              })}
            />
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
            </Field>
            <Field
              label="Model"
              error={err?.model && "Select a matching model."}
            >
              <select {...register(`${path}.model`)} disabled={!row?.provider}>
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
            </Field>
          </div>
          {models.some((m) => m.id === row?.model && m.preview) && (
            <p role="status">
              Preview model. Stability and availability may change.
            </p>
          )}
          <div className="three">{numeric.slice(0, 3)}</div>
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
            </Field>
            {numeric.slice(3)}
          </div>
        </div>
      </details>
    </div>
  );
}

export default function Workloads() {
  const [natural, setNatural] = useState(false);
  const [error, setError] = useState("");
  const [models, setModels] = useState<Catalogue>();
  const [failure, setFailure] = useState("");
  const [attempt, retry] = useState(0);
  const router = useRouter();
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
            )
              reset(draft);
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
  async function submit(values: Form) {
    if (busy.current) return;
    busy.current = true;
    setError("");
    const input = {
      ...values,
      mode: "balanced" as const,
      costWeight: 0.5,
      cacheHitRate: 0.8,
      workloads: values.workloads.map((row) => ({
        ...row,
        repeatedPrefixShare: row.repeatedPrefixShare / 100,
        batchEligibleShare: row.batchEligibleShare / 100,
      })),
    };
    try {
      const result = await analyze(input);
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
  return (
    <>
      <div className="tabs">
        {["Structured input", "Natural language"].map((label, i) => (
          <button
            key={label}
            aria-pressed={natural === !!i}
            onClick={() => setNatural(!!i)}
          >
            {label}
          </button>
        ))}
      </div>
      <section hidden={!natural} className="panel pad">
        <label>
          Describe your workloads
          <textarea
            rows={7}
            placeholder="Include provider, model, monthly volume, typical input and output lengths, and quality needs."
          />
        </label>
        <p className="my-4">
          Automatic extraction is unavailable. Use structured input to validate
          workloads.
        </p>
        <button disabled>Extract workloads</button>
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
          <p role="status">Loading models...</p>
        ))
      ) : (
        <form
          hidden={natural}
          noValidate
          onSubmit={(event) =>
            form.handleSubmit(submit, (errors) => {
              document.querySelectorAll("form details").forEach((el, i) => {
                if (errors.workloads?.[i]) el.setAttribute("open", "");
              });
            })(event)
          }
        >
          <div className="line mb-4">
            <h2>Workloads</h2>
            <p>{fields.length} of 20</p>
          </div>
          <fieldset disabled={form.formState.isSubmitting}>
            {fields.map((field, index) => (
              <Section
                models={models}
                key={field.id}
                index={index}
                form={form}
                remove={
                  fields.length > 1
                    ? () => {
                        remove(index);
                      }
                    : undefined
                }
              />
            ))}
            <label className="flex items-center gap-2 mb-5">
              <input
                style={{ width: "auto", margin: 0 }}
                type="checkbox"
                {...form.register("allowProviderSwitch")}
              />{" "}
              Allow switching providers
            </label>
          </fieldset>
          <div className="line">
            <button
              type="button"
              disabled={fields.length >= 20 || form.formState.isSubmitting}
              onClick={() => {
                append({ ...blank } as Workload);
              }}
            >
              <Plus size={16} />
              Add workload
            </button>
            <button
              type="submit"
              disabled={form.formState.isSubmitting}
              className="primary"
            >
              {form.formState.isSubmitting
                ? "Analyzing..."
                : "Analyze workloads"}
            </button>
          </div>
          {error && <em role="alert">{error}</em>}
          <p className="mt-4">
            Structured drafts are saved in this browser. Model switching and
            prompt caching are estimated separately.
          </p>
        </form>
      )}
    </>
  );
}
