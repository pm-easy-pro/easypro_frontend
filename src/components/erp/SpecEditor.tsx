"use client";

import { Field } from "@/components/erp/Field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { getCategorySpec, type SpecField, visibleSections } from "@/lib/category-specs";
import { cn } from "@/lib/utils";

type Specs = Record<string, unknown>;

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "h-7 rounded-md border px-2 text-xs font-medium transition-colors",
        active ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:bg-muted",
      )}
    >
      {children}
    </button>
  );
}

function SpecInput({
  field,
  value,
  onChange,
}: {
  field: SpecField;
  value: unknown;
  onChange: (v: unknown) => void;
}) {
  switch (field.type) {
    case "chips":
      return (
        <div className="flex flex-wrap gap-1">
          {field.options.map((o) => (
            <Chip
              key={o.value}
              active={String(value ?? "") === o.value}
              onClick={() => onChange(String(value ?? "") === o.value ? undefined : o.value)}
            >
              {o.label}
            </Chip>
          ))}
        </div>
      );
    case "multi": {
      const list = Array.isArray(value) ? (value as string[]) : [];
      return (
        <div className="flex flex-wrap gap-1">
          {field.options.map((o) => (
            <Chip
              key={o.value}
              active={list.includes(o.value)}
              onClick={() =>
                onChange(list.includes(o.value) ? list.filter((v) => v !== o.value) : [...list, o.value])
              }
            >
              {o.label}
            </Chip>
          ))}
        </div>
      );
    }
    case "select":
      return (
        <Select value={value == null || value === "" ? undefined : String(value)} onValueChange={onChange}>
          <SelectTrigger className="w-full">
            <SelectValue placeholder={field.placeholder ?? "Сонгох"} />
          </SelectTrigger>
          <SelectContent>
            {field.options.map((o) => (
              <SelectItem key={o.value} value={o.value}>
                {o.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      );
    case "number":
    case "money":
      return (
        <div className="relative">
          <Input
            type="number"
            inputMode="decimal"
            value={value == null ? "" : String(value)}
            placeholder={field.placeholder}
            className={field.unit ? "pr-14" : undefined}
            onChange={(e) => onChange(e.target.value === "" ? undefined : Number(e.target.value))}
          />
          {field.unit ? (
            <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
              {field.unit}
            </span>
          ) : null}
        </div>
      );
    case "text":
      return (
        <Input
          value={value == null ? "" : String(value)}
          placeholder={field.placeholder}
          onChange={(e) => onChange(e.target.value)}
        />
      );
  }
}

/**
 * Ангиллын нэмэлт мэдээлэл (specs JSON) засах. Үндсэн баганын талбарыг
 * (давхар, он, хийц ...) үндсэн формд засдаг тул энд алгасна.
 */
export function SpecEditor({
  propertyType,
  listingType,
  value,
  onChange,
}: {
  propertyType: string;
  listingType: string;
  value: Specs;
  onChange: (next: Specs) => void;
}) {
  const spec = getCategorySpec(propertyType);
  if (!spec) return null;
  const sections = visibleSections(spec, listingType)
    .map((s) => ({ ...s, fields: s.fields.filter((f) => !f.column) }))
    .filter((s) => s.fields.length);

  return (
    <div className="space-y-3">
      {sections.map((section) => (
        <div key={section.title} className="space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{section.title}</p>
          <div className="grid gap-x-3 gap-y-2 sm:grid-cols-2">
            {section.fields.map((field) => {
              const wide = field.type === "multi" || field.type === "chips" || field.full;
              return (
                <Field key={field.name} label={field.label} className={wide ? "sm:col-span-2" : undefined}>
                  <SpecInput
                    field={field}
                    value={value[field.name]}
                    onChange={(v) => {
                      const next = { ...value };
                      if (v === undefined || v === "" || (Array.isArray(v) && !v.length)) delete next[field.name];
                      else next[field.name] = v;
                      onChange(next);
                    }}
                  />
                </Field>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
