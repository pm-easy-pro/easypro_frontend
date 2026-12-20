"use client";

import { useState } from "react";
import { Checkbox, InputNumber, Select } from "antd";

import { type CategoryFilterDef, categoryFilters } from "@/lib/category-filters";

type Values = Record<string, unknown>;

interface CategoryFilterFieldsProps {
  propertyType?: string;
  values: Values;
  onChange: (next: Record<string, string | undefined>) => void;
  /** Зөвхөн эхний N шүүлтүүрийг харуулна (compact bar) */
  limit?: number;
  /** Compact bar-д label-гүй, placeholder-тэй харуулна */
  inline?: boolean;
  selectClassName?: string;
}

function csvToArray(v: unknown): string[] {
  return v ? String(v).split(",").filter(Boolean) : [];
}

function numOrUndef(v: unknown): number | undefined {
  if (v == null || v === "") return undefined;
  const n = Number(v);
  return Number.isFinite(n) ? n : undefined;
}

/** Доод/дээд утга: бичиж дуусаад (blur, Enter) URL-д хадгална. */
function RangeField({
  min,
  max,
  unit,
  label,
  onCommit,
}: {
  min?: number;
  max?: number;
  unit?: string;
  label?: string;
  onCommit: (min: number | null, max: number | null) => void;
}) {
  const [draftMin, setDraftMin] = useState<number | null>(min ?? null);
  const [draftMax, setDraftMax] = useState<number | null>(max ?? null);
  const commit = () => {
    if ((draftMin ?? undefined) === min && (draftMax ?? undefined) === max) return;
    onCommit(draftMin, draftMax);
  };
  const suffix = unit ? <span className="text-xs text-slate-400">{unit}</span> : null;
  return (
    <div className="grid grid-cols-2 gap-2">
      <InputNumber
        className="w-full!"
        placeholder={label ? `${label} (доод)` : "Доод"}
        value={draftMin}
        suffix={suffix}
        onChange={(v) => setDraftMin(v == null ? null : Number(v))}
        onBlur={commit}
        onPressEnter={commit}
      />
      <InputNumber
        className="w-full!"
        placeholder={label ? `${label} (дээд)` : "Дээд"}
        value={draftMax}
        suffix={suffix}
        onChange={(v) => setDraftMax(v == null ? null : Number(v))}
        onBlur={commit}
        onPressEnter={commit}
      />
    </div>
  );
}

export function CategoryFilterField({
  def,
  values,
  onChange,
  inline,
  selectClassName,
}: {
  def: CategoryFilterDef;
  values: Values;
  onChange: CategoryFilterFieldsProps["onChange"];
  inline?: boolean;
  selectClassName?: string;
}) {
  if (def.kind === "bool") {
    return (
      <Checkbox
        checked={String(values[def.param] ?? "") === "true"}
        onChange={(e) => onChange({ [def.param]: e.target.checked ? "true" : undefined })}
      >
        {def.label}
      </Checkbox>
    );
  }

  if (def.kind === "range") {
    return (
      <RangeField
        // Remount when the URL value changes so local drafts reset.
        key={`${values[def.minParam] ?? ""}-${values[def.maxParam] ?? ""}`}
        min={numOrUndef(values[def.minParam])}
        max={numOrUndef(values[def.maxParam])}
        unit={def.unit}
        label={inline ? def.label : undefined}
        onCommit={(min, max) =>
          onChange({
            [def.minParam]: min == null ? undefined : String(min),
            [def.maxParam]: max == null ? undefined : String(max),
          })
        }
      />
    );
  }

  return (
    <Select
      mode="multiple"
      allowClear
      maxTagCount="responsive"
      placeholder={inline ? def.label : "Бүгд"}
      className={selectClassName ?? "w-full"}
      value={csvToArray(values[def.param])}
      options={def.options}
      optionFilterProp="label"
      onChange={(v: string[]) => onChange({ [def.param]: v.length ? v.join(",") : undefined })}
    />
  );
}

/** Сонгосон ангиллын нэмэлт шүүлтүүрүүд (drawer дотор) */
export function CategoryFilterFields({
  propertyType,
  values,
  onChange,
  limit,
}: CategoryFilterFieldsProps) {
  const defs = categoryFilters(propertyType).slice(0, limit);
  if (!defs.length) return null;

  const bools = defs.filter((d) => d.kind === "bool");
  const others = defs.filter((d) => d.kind !== "bool");

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {others.map((def) => (
        <div key={def.key} className={`space-y-1 ${def.kind === "choice" ? "" : "sm:col-span-2"}`}>
          <label className="text-xs font-medium text-slate-500">
            {def.label}
            {def.kind === "range" && def.unit ? ` (${def.unit})` : ""}
          </label>
          <CategoryFilterField def={def} values={values} onChange={onChange} />
        </div>
      ))}
      {bools.length ? (
        <div className="flex flex-wrap gap-x-4 gap-y-2 sm:col-span-2">
          {bools.map((def) => (
            <CategoryFilterField key={def.key} def={def} values={values} onChange={onChange} />
          ))}
        </div>
      ) : null}
    </div>
  );
}
