/** Газар зар оруулах — эрхийн төрөл, ашиглалтын төрөл, объектын мэдээлэл */

export const LAND_RIGHT_OPTIONS = [
  {
    value: "ownership",
    label: "Өмчлөх",
    hint: "Хугацаагүй",
  },
  {
    value: "possession",
    label: "Эзэмших",
    hint: "Гэрээний хугацаатай",
  },
  {
    value: "use",
    label: "Ашиглах",
    hint: "Гэрээний хугацаатай",
  },
] as const;

export const LAND_USE_OPTIONS = [
  { value: "service_apartment", label: "Үйлчилгээтэй орон сууц" },
  { value: "household", label: "Аж, ахуйн" },
  { value: "residential_yard", label: "Гэр, орон сууц хашааны газар" },
  { value: "private_residence", label: "Амины орон сууц" },
  { value: "other", label: "Бусад" },
] as const;

export const OBJECT_CONSTRUCTION_OPTIONS = [
  { value: "cast_rc", label: "Цутгамал төмөр бетон" },
  { value: "precast_rc", label: "Угсармал төмөр бетон" },
  { value: "brick", label: "Тоосгон" },
  { value: "block", label: "Блокон" },
  { value: "steel_frame", label: "Төмөр карказан" },
  { value: "wood", label: "Модон" },
  { value: "mixed", label: "Холимог хийцлэл" },
  { value: "other", label: "Бусад" },
] as const;

export const OBJECT_ELECTRICITY_OPTIONS = [
  { value: "central", label: "Төвийн шугамд холбогдсон" },
  { value: "independent", label: "Бие даасан эх үүсвэртэй" },
  { value: "connectable", label: "Холбох боломжтой" },
  { value: "none", label: "Байхгүй" },
] as const;

export const OBJECT_WATER_OPTIONS = [
  { value: "central", label: "Төвийн шугамд холбогдсон" },
  { value: "septic", label: "Бохирын цооногтой" },
  { value: "well", label: "Гүний худагтай" },
  { value: "portable", label: "Зөөврийн ус" },
  { value: "connectable", label: "Холбох боломжтой" },
  { value: "none", label: "Байхгүй" },
] as const;

export const OBJECT_HEATING_OPTIONS = [
  { value: "central", label: "Төвлөрсөн халаалт" },
  { value: "low_pressure", label: "Нам даралтын зуух" },
  { value: "electric", label: "Цахилгаан халаалт" },
  { value: "stove", label: "Галлагаатай" },
  { value: "other", label: "Бусад" },
] as const;

export type LandRightType = (typeof LAND_RIGHT_OPTIONS)[number]["value"];
export type LandUseType = (typeof LAND_USE_OPTIONS)[number]["value"];
export type ObjectConstructionType =
  (typeof OBJECT_CONSTRUCTION_OPTIONS)[number]["value"];

export function getLandRightLabel(value?: string | null) {
  return LAND_RIGHT_OPTIONS.find((o) => o.value === value)?.label || value || "";
}

export function getLandUseLabel(value?: string | null) {
  return LAND_USE_OPTIONS.find((o) => o.value === value)?.label || value || "";
}

export function getObjectConstructionLabel(value?: string | null) {
  return (
    OBJECT_CONSTRUCTION_OPTIONS.find((o) => o.value === value)?.label ||
    value ||
    ""
  );
}

export function getOptionLabels(
  values: string[] | null | undefined,
  options: readonly { value: string; label: string }[],
) {
  if (!values?.length) return [];
  const map = new Map(options.map((o) => [o.value, o.label]));
  return values.map((v) => map.get(v) || v).filter(Boolean);
}

export function landRightNeedsContract(value?: string | null) {
  return value === "possession" || value === "use";
}

export function isTruthyFlag(value: unknown) {
  return value === true || value === "true" || value === 1 || value === "1";
}
