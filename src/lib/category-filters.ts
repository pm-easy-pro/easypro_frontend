/**
 * Ангилал бүрийн хайлтын шүүлтүүр.
 *
 * Зар оруулах схемээс (category-specs) аль талбараар шүүхийг сонгож,
 * backend-ийн query параметр рүү хөрвүүлнэ:
 *   - specs JSON:  spec_<key>=a,b · spec_<key>_all=a,b · spec_<key>_min / _max
 *   - үндсэн багана: year_built_min, floor_min, building_type_in, condition_in ...
 */

import { CATEGORY_SPECS, type SpecField, type SpecOption } from "@/lib/category-specs";
import { LAND_RIGHT_OPTIONS, LAND_USE_OPTIONS } from "@/lib/land-options";

export type CategoryFilterDef =
  /** Олон сонголт, аль нэг нь таарвал (OR) */
  | { kind: "choice"; key: string; param: string; label: string; options: SpecOption[] }
  /** Олон сонголт, бүгд байх ёстой (AND) — онцлог */
  | { kind: "all"; key: string; param: string; label: string; options: SpecOption[] }
  /** Тоон муж */
  | {
      kind: "range";
      key: string;
      minParam: string;
      maxParam: string;
      label: string;
      unit?: string;
    }
  /** Тийм / үгүй */
  | { kind: "bool"; key: string; param: string; label: string };

/** Үндсэн баганын талбарын query параметр */
const COLUMN_PARAMS: Record<string, { choice?: string; min?: string; max?: string }> = {
  building_type: { choice: "building_type_in" },
  condition: { choice: "condition_in" },
  year_built: { min: "year_built_min", max: "year_built_max" },
  floor: { min: "floor_min", max: "floor_max" },
  total_floor: { min: "total_floor_min", max: "total_floor_max" },
  bathroom_count: { min: "bathroom_count_min" },
};

/** Ангилал бүрт шүүлтүүрт гаргах талбарууд (зар оруулах схемийн нэрээр) */
const CATEGORY_FILTER_FIELDS: Record<string, string[]> = {
  house: [
    "house_kind",
    "building_type",
    "year_built",
    "total_floor",
    "land_area",
    "land_right",
    "heating",
    "water",
    "features",
  ],
  commercial: [
    "commercial_kind",
    "current_use",
    "floor",
    "entrance",
    "street_facing",
    "foot_traffic",
    "renovation",
    "trade_area",
    "features",
  ],
  object: [
    "object_kind",
    "land_right",
    "land_area",
    "building_type",
    "year_built",
    "road",
    "current_use",
    "collateral",
    "features",
  ],
  office: [
    "building_class",
    "floor",
    "year_built",
    "workstations",
    "layout",
    "fitout",
    "features",
  ],
};

const RANGE_TYPES = new Set(["number", "money"]);

function findField(propertyType: string, name: string): SpecField | undefined {
  const spec = CATEGORY_SPECS[propertyType];
  if (!spec) return undefined;
  for (const section of spec.sections) {
    const field = section.fields.find((f) => f.name === name);
    if (field) return field;
  }
  return undefined;
}

function toDef(field: SpecField): CategoryFilterDef | null {
  const column = field.column ? COLUMN_PARAMS[field.name] : undefined;
  if (field.column && !column) return null;

  // Он, давхар зэрэг select боловч тоон утгатай талбарыг мужаар шүүнэ.
  const numericSelect =
    field.type === "select" && column && (column.min || column.max) && !column.choice;
  if (RANGE_TYPES.has(field.type) || numericSelect) {
    const unit = "unit" in field ? field.unit : undefined;
    return {
      kind: "range",
      key: field.name,
      label: field.label,
      unit,
      minParam: column?.min ?? `spec_${field.name}_min`,
      maxParam: column?.max ?? `spec_${field.name}_max`,
    };
  }
  if (field.type === "multi") {
    return {
      kind: "all",
      key: field.name,
      label: field.label,
      options: field.options,
      param: `spec_${field.name}_all`,
    };
  }
  if (field.type === "chips" || field.type === "select") {
    return {
      kind: "choice",
      key: field.name,
      label: field.label,
      options: field.options,
      param: column?.choice ?? `spec_${field.name}`,
    };
  }
  return null;
}

const APARTMENT_FILTERS: CategoryFilterDef[] = [
  { kind: "range", key: "floor", label: "Давхар", minParam: "floor_min", maxParam: "floor_max" },
  {
    kind: "range",
    key: "year_built",
    label: "Баригдсан он",
    minParam: "year_built_min",
    maxParam: "year_built_max",
  },
  { kind: "bool", key: "has_elevator", param: "has_elevator", label: "Лифттэй" },
  { kind: "bool", key: "balcony", param: "balcony", label: "Тагттай" },
  { kind: "bool", key: "garage", param: "garage", label: "Гаражтай" },
  { kind: "bool", key: "furnished", param: "furnished", label: "Тавилгатай" },
];

const LAND_FILTERS: CategoryFilterDef[] = [
  {
    kind: "choice",
    key: "land_right_type",
    param: "land_right_type",
    label: "Эрхийн төрөл",
    options: LAND_RIGHT_OPTIONS.map(({ value, label }) => ({ value, label })),
  },
  {
    kind: "choice",
    key: "land_use_type",
    param: "land_use_type",
    label: "Ашиглалтын төрөл",
    options: LAND_USE_OPTIONS.map(({ value, label }) => ({ value, label })),
  },
];

/** Тухайн ангиллын шүүлтүүрүүд (ангилал сонгоогүй бол хоосон). */
export function categoryFilters(propertyType: string | undefined): CategoryFilterDef[] {
  if (!propertyType) return [];
  if (propertyType === "apartment") return APARTMENT_FILTERS;
  if (propertyType === "land") return LAND_FILTERS;
  const names = CATEGORY_FILTER_FIELDS[propertyType] ?? [];
  return names
    .map((name) => findField(propertyType, name))
    .filter((f): f is SpecField => !!f)
    .map(toDef)
    .filter((d): d is CategoryFilterDef => !!d);
}

export function filterParams(def: CategoryFilterDef): string[] {
  return def.kind === "range" ? [def.minParam, def.maxParam] : [def.param];
}

/** Ангилал солигдоход цэвэрлэх ёстой бүх параметр */
export function isCategoryFilterParam(key: string): boolean {
  if (key.startsWith("spec_")) return true;
  return ALL_CATEGORY_PARAMS.has(key);
}

const ALL_CATEGORY_PARAMS = new Set<string>(
  ["apartment", "land", ...Object.keys(CATEGORY_FILTER_FIELDS)].flatMap((type) =>
    categoryFilters(type).flatMap(filterParams),
  ),
);

export type ActiveCategoryFilter = { def: CategoryFilterDef; label: string; params: string[] };

function optionLabels(options: SpecOption[], csv: string) {
  return csv
    .split(",")
    .filter(Boolean)
    .map((v) => options.find((o) => o.value === v)?.label ?? v)
    .join(", ");
}

function formatNum(v: string) {
  const n = Number(v);
  return Number.isFinite(n) ? n.toLocaleString("en-US") : v;
}

/** Идэвхтэй шүүлтүүрийн chip-ийн текст */
export function activeCategoryFilters(
  propertyType: string | undefined,
  values: Record<string, unknown>,
): ActiveCategoryFilter[] {
  const out: ActiveCategoryFilter[] = [];
  for (const def of categoryFilters(propertyType)) {
    if (def.kind === "range") {
      const min = values[def.minParam] ? String(values[def.minParam]) : "";
      const max = values[def.maxParam] ? String(values[def.maxParam]) : "";
      if (!min && !max) continue;
      const unit = def.unit ? ` ${def.unit}` : "";
      const text = min && max
        ? `${formatNum(min)}–${formatNum(max)}`
        : min
          ? `${formatNum(min)}+`
          : `≤ ${formatNum(max)}`;
      out.push({ def, label: `${def.label}: ${text}${unit}`, params: filterParams(def) });
      continue;
    }
    const raw = values[def.param];
    if (raw == null || raw === "") continue;
    if (def.kind === "bool") {
      if (String(raw) === "true") out.push({ def, label: def.label, params: [def.param] });
      continue;
    }
    out.push({
      def,
      label: `${def.label}: ${optionLabels(def.options, String(raw))}`,
      params: [def.param],
    });
  }
  return out;
}
