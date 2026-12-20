import type { FilterOption } from "@/types";

/**
 * Үл хөдлөхийн ангиллын нэг эх сурвалж: дараалал, нэр, богино нэр.
 * Backend-ийн `Property.PROPERTY_CHOICES`-тэй ижил утгатай байх ёстой.
 */
export const PROPERTY_CATEGORIES = [
  { value: "land", label: "Газар", short: "Газар" },
  { value: "apartment", label: "Орон сууц", short: "Орон сууц" },
  { value: "house", label: "Хаус АОС", short: "Хаус АОС" },
  { value: "commercial", label: "Үйлчилгээний талбай", short: "Үйлчилгээ" },
  { value: "object", label: "Объект", short: "Объект" },
  { value: "office", label: "Оффис", short: "Оффис" },
] as const;

export type PropertyCategoryValue = (typeof PROPERTY_CATEGORIES)[number]["value"];

export const CATEGORY_ORDER: string[] = PROPERTY_CATEGORIES.map((c) => c.value);

const BY_VALUE = new Map<string, (typeof PROPERTY_CATEGORIES)[number]>(
  PROPERTY_CATEGORIES.map((c) => [c.value, c]),
);

export const DEFAULT_PROPERTY_TYPES: FilterOption[] = PROPERTY_CATEGORIES.map(
  ({ value, label }) => ({ value, label }),
);

export function categoryLabel(value: string | undefined, fallback = ""): string {
  return (value && BY_VALUE.get(value)?.label) || fallback;
}

export function categoryShortLabel(value: string | undefined, fallback = ""): string {
  return (value && BY_VALUE.get(value)?.short) || fallback;
}

/** API-аас ирсэн жагсаалтыг манай нэрээр сольж, дарааллаар эрэмбэлнэ. */
export function normalizeCategories(types: FilterOption[]): FilterOption[] {
  return [...types]
    .map((t) => ({ ...t, label: categoryLabel(t.value, t.label) }))
    .sort((a, b) => {
      const ai = CATEGORY_ORDER.indexOf(a.value);
      const bi = CATEGORY_ORDER.indexOf(b.value);
      return (ai === -1 ? CATEGORY_ORDER.length : ai) - (bi === -1 ? CATEGORY_ORDER.length : bi);
    });
}

/**
 * Нүүр, хайлтын ангиллын жагсаалт: API-д хараахан ороогүй ангиллыг
 * (жишээ нь шинэ "Объект") бас харуулахын тулд үндсэн жагсаалттай нэгтгэнэ.
 */
export function displayCategories(types: FilterOption[]): FilterOption[] {
  const merged = new Map<string, FilterOption>();
  for (const t of DEFAULT_PROPERTY_TYPES) merged.set(t.value, t);
  for (const t of types) if (!merged.has(t.value)) merged.set(t.value, t);
  return normalizeCategories([...merged.values()]);
}
