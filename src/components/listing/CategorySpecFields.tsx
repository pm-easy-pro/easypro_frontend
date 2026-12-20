"use client";

import { useState } from "react";
import { Check, Info, TrendingUp } from "lucide-react";
import { Checkbox, Form, Input, Select } from "antd";

import {
  annualYieldPercent,
  specFieldPath,
  visibleSections,
  type CategorySpec,
  type SpecField,
  type SpecOption,
} from "@/lib/category-specs";

function ChipGroup({
  options,
  value,
  onChange,
}: {
  options: SpecOption[];
  value?: string;
  onChange?: (value: string | undefined) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((opt) => {
        const active = value === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange?.(active ? undefined : opt.value)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-1 ${
              active
                ? "border-brand bg-brand/8 text-brand"
                : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
            }`}
          >
            {active ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : null}
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

function UnitInput({
  value,
  onChange,
  unit,
  decimal,
  money,
  placeholder,
}: {
  value?: number | string | null;
  onChange?: (value: number | null) => void;
  unit?: string;
  decimal?: boolean;
  money?: boolean;
  placeholder?: string;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const formatted =
    value == null || value === ""
      ? ""
      : money
        ? String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ",")
        : String(value);
  const display = draft !== null ? draft : formatted;

  return (
    <div className="flex items-stretch overflow-hidden rounded-xl border border-slate-200 bg-white transition focus-within:border-brand focus-within:shadow-[0_0_0_3px_rgba(24,62,149,0.08)]">
      <input
        type="text"
        inputMode={decimal ? "decimal" : "numeric"}
        autoComplete="off"
        value={display}
        placeholder={placeholder}
        onFocus={() => setDraft(formatted)}
        onBlur={() => setDraft(null)}
        onChange={(e) => {
          let raw = e.target.value.replace(",", decimal ? "." : ",");
          if (money) {
            const digits = raw.replace(/[^\d]/g, "");
            setDraft(digits.replace(/\B(?=(\d{3})+(?!\d))/g, ","));
            onChange?.(digits ? Number(digits) : null);
            return;
          }
          raw = raw.replace(/[^\d.]/g, "");
          if (!decimal) raw = raw.replace(/\./g, "");
          if (decimal && !/^\d*\.?\d{0,2}$/.test(raw)) return;
          setDraft(raw);
          if (raw === "" || raw === ".") onChange?.(null);
          else if (!raw.endsWith(".")) onChange?.(Number(raw));
        }}
        className="min-w-0 flex-1 bg-transparent px-3 py-2.5 text-base font-semibold text-slate-900 outline-none placeholder:font-normal placeholder:text-slate-300"
      />
      {unit ? (
        <span className="flex shrink-0 items-center border-l border-slate-100 bg-slate-50 px-3 text-sm font-medium text-slate-500">
          {unit}
        </span>
      ) : null}
    </div>
  );
}

function fieldControl(field: SpecField) {
  switch (field.type) {
    case "chips":
      return <ChipGroup options={field.options} />;
    case "select":
      return (
        <Select
          size="large"
          allowClear
          showSearch
          optionFilterProp="label"
          placeholder={field.placeholder || "Сонгох"}
          options={field.options}
        />
      );
    case "number":
      return <UnitInput unit={field.unit} decimal={field.decimal} placeholder={field.placeholder} />;
    case "money":
      return <UnitInput money unit={field.unit || "₮"} placeholder={field.placeholder} />;
    case "text":
      return <Input size="large" placeholder={field.placeholder} allowClear maxLength={120} />;
    case "multi":
      return (
        <Checkbox.Group
          className="grid w-full grid-cols-1 gap-2.5 sm:grid-cols-2"
          options={field.options}
        />
      );
  }
}

function SpecFormItem({ field }: { field: SpecField }) {
  const requiredMessage =
    field.type === "chips" || field.type === "select" || field.type === "multi"
      ? `${field.label} сонгоно уу`
      : `${field.label} оруулна уу`;
  return (
    <Form.Item
      name={specFieldPath(field)}
      label={
        <span>
          {field.label}
          {field.required ? <span className="ml-0.5 text-red-500">*</span> : null}
        </span>
      }
      extra={field.hint}
      rules={field.required ? [{ required: true, message: requiredMessage }] : undefined}
      className={field.full || field.type === "multi" ? "sm:col-span-2" : undefined}
    >
      {fieldControl(field)}
    </Form.Item>
  );
}

/** Шаардлагатай талбаруудын name (алхам шалгахад) */
export function requiredSpecPaths(spec: CategorySpec, listingType: string) {
  return visibleSections(spec, listingType)
    .flatMap((s) => s.fields)
    .filter((f) => f.required)
    .map(specFieldPath);
}

export function CategorySpecFields({
  spec,
  listingType,
  price,
  specs,
}: {
  spec: CategorySpec;
  listingType: string;
  price?: unknown;
  specs?: Record<string, unknown>;
}) {
  const yieldPct = listingType === "sell" ? annualYieldPercent(price, specs) : null;

  return (
    <>
      {visibleSections(spec, listingType).map((section) => {
        const showYield = yieldPct != null && section.fields.some((f) => f.name === "annual_rent_income");
        return (
          <section
            key={section.title}
            className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4 sm:p-5"
          >
            <p className="text-sm font-bold text-slate-800">{section.title}</p>
            {section.description ? (
              <p className="mt-1 text-xs text-slate-500">{section.description}</p>
            ) : null}
            <div className="mt-4 grid grid-cols-1 gap-x-4 sm:grid-cols-2 [&_.ant-form-item:last-child]:mb-0">
              {section.fields.map((field) => (
                <SpecFormItem key={field.name} field={field} />
              ))}
            </div>
            {showYield ? (
              <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-100 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800">
                <TrendingUp className="h-4 w-4 shrink-0" />
                Жилийн цэвэр өгөөж: <span className="font-bold">{yieldPct}%</span>
              </div>
            ) : null}
            {section.note ? (
              <div className="mt-4 flex gap-2 rounded-xl border border-brand/10 bg-brand/4 px-3.5 py-2.5 text-xs leading-relaxed text-slate-600">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" />
                {section.note}
              </div>
            ) : null}
          </section>
        );
      })}
    </>
  );
}
