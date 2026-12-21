"use client";
import { useState, useRef } from "react";
import { Search, X } from "lucide-react";
import type { Catalogue } from "@/services/catalogue.service";
import type { ControllerRenderProps } from "react-hook-form";
export function ModelSearch({
  models,
  choose,
}: {
  models: Catalogue;
  choose: (model: Catalogue[number]) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");
  const matches = models.filter((m) =>
    query
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .every((q) => (m.providerName + " " + m.name).toLowerCase().includes(q)),
  );
  return (
    <>
      <button
        className="action search-trigger"
        type="button"
        onClick={() => {
          setQuery("");
          dialog.current?.showModal();
          dialog.current?.querySelector("input")?.focus();
        }}
      >
        <Search size={16} />
        Search catalogue
      </button>
      <dialog className="picker" aria-label="Model catalogue" ref={dialog}>
        <div className="line">
          <h2>Find a model</h2>
          <button
            type="button"
            aria-label="Close"
            onClick={() => dialog.current?.close()}
          >
            <X />
          </button>
        </div>
        <input
          type="search"
          aria-label="Search providers and models"
          placeholder="Search by provider or model"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              if (matches[0]) {
                choose(matches[0]);
                dialog.current?.close();
              }
            }
          }}
        />
        <p>
          {matches.length
            ? "Input / output per million tokens"
            : "No matching models"}
        </p>
        <div>
          {matches.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                choose(m);
                dialog.current?.close();
              }}
            >
              <span>
                {m.name}
                <small>
                  {m.providerName}
                  {m.preview ? " · Preview" : ""}
                </small>
              </span>
              <span>
                ${m.pricing.standard.input} / ${m.pricing.standard.output}
              </span>
            </button>
          ))}
        </div>
      </dialog>
    </>
  );
}
export function Quantity({
  field: { name, value: amount, onChange, onBlur, ref: inputRef },
  unit,
}: {
  field: Pick<ControllerRenderProps, "name" | "onChange" | "onBlur" | "ref"> & {
    value: number;
  };
  unit: string;
}) {
  const [raw, setRaw] = useState<string>();
  const value = Number.isFinite(amount) ? String(amount) : "";
  const formatted = value.replace(/^\d+/, (n) =>
    n.replace(/\B(?=(\d{3})+(?!\d))/g, ","),
  );
  return (
    <span className="quantity">
      <input
        name={name}
        ref={inputRef}
        inputMode="decimal"
        placeholder="—"
        value={raw ?? formatted}
        onFocus={(e) => {
          // Strip grouping before selection so replacement edits keep the full range.
          e.currentTarget.value = value;
          e.currentTarget.select();
          setRaw(value);
        }}
        onBlur={() => {
          onBlur();
          setRaw(undefined);
        }}
        onChange={(e) => {
          const text = e.target.value;
          setRaw(text);
          const normalized = /^\d{1,3}(,\d{3})+(\.\d+)?$/.test(text)
            ? text.replaceAll(",", "")
            : text;
          onChange(
            /^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(normalized)
              ? Number(normalized)
              : NaN,
          );
        }}
      />
      <small>{unit}</small>
    </span>
  );
}
