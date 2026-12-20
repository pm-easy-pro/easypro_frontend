/**
 * Ангилал тус бүрийн зар оруулах формын схем (Хаус АОС, Үйлчилгээний талбай,
 * Объект, Оффис). Орон сууц, газар өөрийн тусдаа формтой.
 *
 * `column: true` талбар нь Property-ийн үндсэн багана руу (area_m2, floor,
 * total_floor, year_built, building_type, room_count, bathroom_count, condition)
 * бичигдэнэ — хайлт, шүүлтүүр ажиллахын тулд. Бусад нь `specs` JSON руу орно.
 */

export type SpecOption = { value: string; label: string };

type BaseField = {
  name: string;
  label: string;
  required?: boolean;
  column?: boolean;
  hint?: string;
  /** Зөвхөн энэ зарын төрөлд харагдана */
  onlyFor?: "sell" | "rent";
  /** Хоёр баганын торонд бүтэн мөр эзэлнэ */
  full?: boolean;
};

export type SpecField =
  | (BaseField & { type: "chips"; options: SpecOption[] })
  | (BaseField & { type: "select"; options: SpecOption[]; placeholder?: string })
  | (BaseField & { type: "number"; unit?: string; decimal?: boolean; placeholder?: string })
  | (BaseField & { type: "money"; unit?: string; placeholder?: string })
  | (BaseField & { type: "text"; placeholder?: string })
  | (BaseField & { type: "multi"; options: SpecOption[] });

export type SpecSection = {
  title: string;
  description?: string;
  fields: SpecField[];
  /** Хэсгийн доор харагдах мэдээллийн тэмдэглэл */
  note?: string;
  onlyFor?: "sell" | "rent";
};

export type CategorySpec = {
  title: string;
  description: string;
  /** area_m2 талбарын нэр */
  areaLabel: string;
  /** Өрөөний тоо асуух эсэх (зөвхөн хаус) */
  askRooms?: boolean;
  /** Гарчигт ашиглах "төрөл" талбар (chips) */
  kindField?: string;
  sections: SpecSection[];
};

const o = (value: string, label: string): SpecOption => ({ value, label });

const range = (from: number, to: number, label?: (n: number) => string): SpecOption[] =>
  Array.from({ length: to - from + 1 }, (_, i) => {
    const n = from + i;
    return { value: String(n), label: label ? label(n) : String(n) };
  });

const YEARS: SpecOption[] = Array.from({ length: 2027 - 1960 }, (_, i) => {
  const y = String(2026 - i);
  return { value: y, label: y };
});

const FLOORS: SpecOption[] = [
  o("-2", "B2 (-2)"),
  o("-1", "B1 (-1)"),
  o("0", "0 (цокол)"),
  ...range(1, 40),
];

const LAND_RIGHT = [o("ownership", "Өмчлөх"), o("possession", "Эзэмших"), o("use", "Ашиглах")];

const CURRENT_USE = [
  o("vacant", "Сул"),
  o("owner_occupied", "Өөрөө ашиглаж байгаа"),
  o("tenanted", "Түрээслэгчтэй"),
];

const RENT_TERMS: SpecSection = {
  title: "Түрээсийн нөхцөл",
  onlyFor: "rent",
  fields: [
    {
      name: "deposit_months",
      label: "Барьцаа",
      type: "select",
      options: [o("0", "Барьцаагүй"), ...range(1, 6, (n) => `${n} сарын түрээс`)],
    },
    {
      name: "min_lease_months",
      label: "Гэрээний доод хугацаа",
      type: "number",
      unit: "сар",
      placeholder: "12",
    },
  ],
};

export const CATEGORY_SPECS: Record<string, CategorySpec> = {
  house: {
    title: "Хаус, АОС-ын үзүүлэлт",
    description: "Байшин, газар, дэд бүтцийн мэдээлэл. * тэмдэгтэй талбарыг заавал бөглөнө.",
    areaLabel: "Байшингийн талбай",
    askRooms: true,
    kindField: "house_kind",
    sections: [
      {
        title: "Байшин",
        fields: [
          {
            name: "house_kind",
            label: "Төрөл",
            required: true,
            full: true,
            type: "chips",
            options: [
              o("house", "Хаус"),
              o("townhouse", "Таунхаус"),
              o("private_house", "Амины орон сууц"),
              o("cottage", "Зуслангийн байшин"),
            ],
          },
          { name: "total_floor", column: true, label: "Давхрын тоо", type: "number", unit: "давхар", placeholder: "2" },
          { name: "year_built", column: true, label: "Баригдсан он", type: "select", options: YEARS, placeholder: "Он сонгох" },
          {
            name: "bathroom_count",
            column: true,
            label: "Угаалгын өрөө",
            type: "select",
            options: range(1, 6),
          },
          {
            name: "condition",
            column: true,
            label: "Нөхцөл байдал",
            type: "select",
            options: [
              o("new", "Шинэ"),
              o("excellent", "Маш сайн"),
              o("good", "Сайн"),
              o("fair", "Дундаж"),
              o("needs_renovation", "Засвар хэрэгтэй"),
            ],
          },
          {
            name: "building_type",
            column: true,
            label: "Барилгын хийц",
            full: true,
            type: "chips",
            options: [
              o("Тоосго", "Тоосго"),
              o("Блок", "Блок"),
              o("Модон", "Модон"),
              o("Бетон цутгамал", "Бетон цутгамал"),
              o("Сэндвич хавтан", "Сэндвич хавтан"),
              o("Бусад", "Бусад"),
            ],
          },
        ],
      },
      {
        title: "Газар ба эрх",
        fields: [
          { name: "land_area", label: "Газрын талбай", type: "number", unit: "м²", decimal: true, placeholder: "700" },
          { name: "land_right", label: "Газрын эрх", type: "chips", options: LAND_RIGHT },
        ],
      },
      {
        title: "Дэд бүтэц",
        fields: [
          {
            name: "heating",
            label: "Халаалт",
            type: "select",
            options: [
              o("central", "Төвийн шугам"),
              o("electric", "Цахилгаан халаагуур"),
              o("gas", "Хийн зуух"),
              o("stove", "Пийшин, зуух"),
              o("other", "Бусад"),
            ],
          },
          {
            name: "water",
            label: "Цэвэр ус",
            type: "select",
            options: [o("central", "Төвийн шугам"), o("well", "Худаг"), o("delivered", "Зөөврийн")],
          },
          {
            name: "sewage",
            label: "Бохир ус",
            type: "select",
            options: [o("central", "Төвийн шугам"), o("septic", "Септик / хуримтлуур"), o("none", "Байхгүй")],
          },
          { name: "parking", label: "Зогсоол", type: "number", unit: "машин", placeholder: "2" },
          {
            name: "features",
            label: "Онцлог",
            full: true,
            type: "multi",
            options: [
              o("garage", "Гараж"),
              o("fenced", "Хашаатай"),
              o("sauna", "Саун"),
              o("furnished", "Тавилгатай"),
              o("balcony", "Тагт, террас"),
              o("security", "Камер, хамгаалалт"),
              o("auto_gate", "Автомат хаалга"),
              o("garden", "Ногоон байгууламж"),
            ],
          },
        ],
      },
      RENT_TERMS,
    ],
  },

  commercial: {
    title: "Талбайн үзүүлэлт",
    description: "Бизнес эрхлэгч байршил, урсгал, техникийн нөхцөлөөр сонгодог. * тэмдэгтэй талбарыг заавал бөглөнө.",
    areaLabel: "Нийт талбай",
    kindField: "commercial_kind",
    sections: [
      {
        title: "Зориулалт",
        fields: [
          {
            name: "commercial_kind",
            label: "Дэд төрөл",
            required: true,
            full: true,
            type: "chips",
            options: [
              o("shop", "Дэлгүүр"),
              o("restaurant", "Ресторан, кафе"),
              o("service", "Үйлчилгээний цэг (салон, эмнэлэг)"),
              o("showroom", "Шоурум"),
              o("mall_kiosk", "Худалдааны төвийн лангуу"),
              o("other", "Бусад"),
            ],
          },
          { name: "current_use", label: "Одоогийн ашиглалт", required: true, type: "select", options: CURRENT_USE },
          {
            name: "renovation",
            label: "Засварын түвшин",
            required: true,
            type: "chips",
            options: [o("none", "Засваргүй"), o("basic", "Энгийн засвартай"), o("full", "Бүрэн тохижсон")],
          },
        ],
      },
      {
        title: "Байршил ба орц",
        description: "Худалдааны талбайн үнэд хамгийн их нөлөөлдөг хэсэг.",
        fields: [
          { name: "floor", column: true, label: "Байрлах давхар", required: true, type: "select", options: FLOORS, placeholder: "Сонгох" },
          { name: "total_floor", column: true, label: "Барилгын нийт давхар", type: "number", unit: "давхар", placeholder: "12" },
          {
            name: "entrance",
            label: "Орц",
            required: true,
            full: true,
            type: "chips",
            options: [
              o("separate", "Тусдаа гадна орц"),
              o("inside_building", "Барилгын дотор"),
              o("inside_mall", "Худалдааны төв дотор"),
            ],
          },
          { name: "street_facing", label: "Гол гудамж руу харсан", type: "chips", options: [o("yes", "Тийм"), o("no", "Үгүй")] },
          { name: "foot_traffic", label: "Явган хүний урсгал", type: "chips", options: [o("low", "Бага"), o("medium", "Дунд"), o("high", "Их")] },
        ],
      },
      {
        title: "Талбай ба техник",
        fields: [
          { name: "trade_area", label: "Худалдааны (ашигтай) талбай", type: "number", unit: "м²", decimal: true, placeholder: "95" },
          { name: "ceiling_height", label: "Таазны өндөр", type: "number", unit: "м", decimal: true, placeholder: "3.2" },
          { name: "storefront_length", label: "Витрины урт", type: "number", unit: "м", decimal: true, placeholder: "8" },
          { name: "power_kw", label: "Цахилгааны чадал", type: "number", unit: "кВт", decimal: true, placeholder: "30" },
          { name: "parking", label: "Зогсоол", type: "number", unit: "машин", placeholder: "6" },
          { name: "management_fee", label: "СӨХ / менежментийн төлбөр", type: "money", unit: "₮/сар", placeholder: "350,000" },
          {
            name: "features",
            label: "Онцлог",
            full: true,
            type: "multi",
            options: [
              o("water_sewage", "Ус, бохир"),
              o("ventilation", "Агааржуулалт, яндан"),
              o("loading_door", "Ачаа буулгах хаалга"),
              o("separate_meter", "Тусдаа тоолуур"),
              o("security", "Хамгаалалт, камер"),
              o("restroom", "Ариун цэврийн өрөө"),
              o("food_ready", "Хоолны үйлдвэрлэлд тохирсон"),
            ],
          },
        ],
      },
      RENT_TERMS,
    ],
  },

  object: {
    title: "Объектын үзүүлэлт",
    description:
      "Үйлдвэр, агуулах, зочид буудал, бүтэн барилга. Худалдан авагч ихэвчлэн хөрөнгө оруулагч тул орлого, дэд бүтэц чухал.",
    areaLabel: "Барилгын талбай",
    kindField: "object_kind",
    sections: [
      {
        title: "Төрөл ба эрх",
        fields: [
          {
            name: "object_kind",
            label: "Дэд төрөл",
            required: true,
            full: true,
            type: "chips",
            options: [
              o("warehouse", "Агуулах"),
              o("factory", "Үйлдвэрийн байр"),
              o("hotel", "Зочид буудал"),
              o("whole_building", "Бүтэн барилга"),
              o("auto_service", "Авто засвар, угаалга"),
              o("gas_station", "Шатахуун түгээх станц"),
              o("other", "Бусад"),
            ],
          },
          { name: "land_right", label: "Газрын эрх", required: true, type: "chips", options: LAND_RIGHT },
          {
            name: "collateral",
            label: "Барьцаа",
            type: "chips",
            options: [o("none", "Барьцаагүй"), o("bank", "Банкны барьцаанд")],
          },
        ],
      },
      {
        title: "Газар ба барилга",
        fields: [
          { name: "land_area", label: "Газрын талбай", required: true, type: "number", unit: "м²", decimal: true, placeholder: "5,000" },
          { name: "total_floor", column: true, label: "Давхрын тоо", required: true, type: "number", unit: "давхар", placeholder: "2" },
          { name: "year_built", column: true, label: "Ашиглалтад орсон он", required: true, type: "select", options: YEARS, placeholder: "Он сонгох" },
          {
            name: "building_type",
            column: true,
            label: "Барилгын бүтэц",
            required: true,
            full: true,
            type: "chips",
            options: [
              o("Төмөр бетон", "Төмөр бетон"),
              o("Металл каркас", "Металл каркас"),
              o("Тоосго", "Тоосго"),
              o("Сэндвич хавтан", "Сэндвич хавтан"),
              o("Бусад", "Бусад"),
            ],
          },
        ],
      },
      {
        title: "Техник ба дэд бүтэц",
        fields: [
          { name: "ceiling_height", label: "Таазны өндөр", type: "number", unit: "м", decimal: true, placeholder: "9" },
          { name: "power_kw", label: "Цахилгааны чадал", type: "number", unit: "кВт", decimal: true, placeholder: "250" },
          { name: "loading_doors", label: "Ачааны хаалга", type: "number", unit: "ширхэг", placeholder: "3" },
          {
            name: "road",
            label: "Зам",
            type: "select",
            options: [
              o("asphalt_heavy", "Асфальт, хүнд даацын"),
              o("asphalt", "Асфальт"),
              o("gravel", "Хайрган"),
              o("dirt", "Шороон"),
            ],
          },
          {
            name: "features",
            label: "Онцлог",
            full: true,
            type: "multi",
            options: [
              o("loading_dock", "Ачих тавцан"),
              o("central_heating", "Төвийн дулаан"),
              o("central_water", "Төвийн ус, бохир"),
              o("rail_spur", "Төмөр замын салбар"),
              o("crane", "Кран"),
              o("fenced", "Хашаатай, хамгаалалттай"),
              o("fire_system", "Гал унтраах систем"),
              o("staff_housing", "Ажилчдын байр"),
            ],
          },
        ],
      },
      {
        title: "Ашиглалт ба орлого",
        description: "Хөрөнгө оруулалтын объект бол өгөөжийг автоматаар тооцож зар дээр харуулна.",
        fields: [
          { name: "current_use", label: "Одоогийн ашиглалт", required: true, type: "select", options: CURRENT_USE },
          { name: "annual_rent_income", label: "Жилийн түрээсийн орлого", type: "money", unit: "₮", placeholder: "180,000,000" },
          { name: "lease_remaining_months", label: "Түрээсийн гэрээний үлдсэн хугацаа", type: "number", unit: "сар", placeholder: "18" },
          { name: "annual_operating_cost", label: "Жилийн үйл ажиллагааны зардал", type: "money", unit: "₮", placeholder: "25,000,000" },
        ],
        note:
          "Тусгай зөвшөөрөл (шатахуун, хоол, эм, зочид буудал) шилжих эсэхийг тайлбарт бичнэ үү. Санхүүгийн баримтыг зөвхөн баталгаажсан худалдан авагчид харуулна.",
      },
      RENT_TERMS,
    ],
  },

  office: {
    title: "Оффисын үзүүлэлт",
    description:
      "Компаниуд барилгын ангилал, багтаамж, үйлчилгээний зардлаар харьцуулдаг. * тэмдэгтэй талбарыг заавал бөглөнө.",
    areaLabel: "Нийт талбай",
    sections: [
      {
        title: "Барилга",
        fields: [
          { name: "building_name", label: "Барилга / бизнес төвийн нэр", full: true, type: "text", placeholder: "Жишээ: Central Tower" },
          {
            name: "building_class",
            label: "Барилгын ангилал",
            hint: "Мэдэхгүй бол баталгаажуулалтаар тогтооно.",
            type: "chips",
            options: [o("A", "A"), o("B", "B"), o("C", "C"), o("unknown", "Мэдэхгүй")],
          },
          { name: "year_built", column: true, label: "Ашиглалтад орсон он", required: true, type: "select", options: YEARS, placeholder: "Он сонгох" },
          { name: "floor", column: true, label: "Байрлах давхар", required: true, type: "select", options: FLOORS, placeholder: "Сонгох" },
          { name: "total_floor", column: true, label: "Барилгын нийт давхар", type: "number", unit: "давхар", placeholder: "16" },
        ],
      },
      {
        title: "Талбай ба зохион байгуулалт",
        fields: [
          { name: "workstations", label: "Ажлын байрны багтаамж", type: "number", unit: "хүн", placeholder: "30" },
          { name: "meeting_rooms", label: "Хурлын өрөө", type: "select", options: range(0, 10) },
          { name: "private_offices", label: "Хувийн (кабинет) өрөө", type: "select", options: range(0, 20) },
          {
            name: "layout",
            label: "Төлөвлөлт",
            required: true,
            type: "chips",
            options: [o("open", "Нээлттэй"), o("cabinet", "Кабинет"), o("mixed", "Холимог")],
          },
          {
            name: "fitout",
            label: "Засвар",
            required: true,
            type: "chips",
            options: [o("shell_core", "Shell & core"), o("fitted", "Засвартай"), o("furnished", "Тавилгатай")],
          },
        ],
      },
      {
        title: "Үйлчилгээ ба зардал",
        fields: [
          { name: "management_fee", label: "Менежментийн төлбөр", type: "money", unit: "₮/м²/сар", placeholder: "4,500" },
          { name: "parking", label: "Зогсоол", type: "number", unit: "машин", placeholder: "5" },
          {
            name: "features",
            label: "Онцлог",
            full: true,
            type: "multi",
            options: [
              o("elevator", "Лифт"),
              o("access_24_7", "24/7 нэвтрэх"),
              o("card_access", "Картаар нэвтрэх"),
              o("fiber", "Шилэн кабель интернет"),
              o("central_ac", "Төвийн агааржуулалт"),
              o("reception", "Хүлээн авах ажилтан"),
              o("fire_system", "Гал унтраах систем"),
              o("kitchen", "Гал тогоо, амралтын хэсэг"),
            ],
          },
        ],
      },
      RENT_TERMS,
    ],
  },
};

export function getCategorySpec(propertyType: string | undefined): CategorySpec | undefined {
  return propertyType ? CATEGORY_SPECS[propertyType] : undefined;
}

/** Өрөөний тоо утга учиртай ангилал (Орон сууц + askRooms-той ангилал). */
export function showsRoomCount(propertyType: string | undefined): boolean {
  return propertyType === "apartment" || !!getCategorySpec(propertyType)?.askRooms;
}

/** Form.Item-ийн name: баганын талбар бол шууд, бусад нь specs доор */
export function specFieldPath(field: SpecField): string | [string, string] {
  return field.column ? field.name : ["specs", field.name];
}

export function visibleSections(spec: CategorySpec, listingType: string): SpecSection[] {
  return spec.sections
    .filter((s) => !s.onlyFor || s.onlyFor === listingType)
    .map((s) => ({
      ...s,
      fields: s.fields.filter((f) => !f.onlyFor || f.onlyFor === listingType),
    }))
    .filter((s) => s.fields.length > 0);
}

/** Онцлогоос Property-ийн boolean багана руу буулгах */
export const FEATURE_COLUMNS: Record<string, "garage" | "balcony" | "furnished" | "has_elevator"> = {
  garage: "garage",
  balcony: "balcony",
  furnished: "furnished",
  elevator: "has_elevator",
};

function isEmpty(v: unknown) {
  return v == null || v === "" || (Array.isArray(v) && v.length === 0);
}

/** Зөвхөн тухайн ангиллын схемд байгаа, хоосон биш specs утгуудыг үлдээнэ. */
export function cleanSpecs(
  spec: CategorySpec,
  listingType: string,
  raw: Record<string, unknown> | undefined,
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (!raw) return out;
  for (const section of visibleSections(spec, listingType)) {
    for (const field of section.fields) {
      if (field.column) continue;
      const v = raw[field.name];
      if (isEmpty(v)) continue;
      if (field.type === "number" || field.type === "money") {
        const n = Number(v);
        if (Number.isFinite(n)) out[field.name] = n;
      } else if (field.type === "multi") {
        out[field.name] = (v as unknown[]).map(String);
      } else {
        out[field.name] = String(v).trim();
      }
    }
  }
  return out;
}

function optionLabel(options: SpecOption[], value: unknown) {
  return options.find((opt) => opt.value === String(value))?.label ?? String(value);
}

function formatNumber(n: number) {
  return n.toLocaleString("en-US", { maximumFractionDigits: 2 });
}

/** Нэг утгыг хүнд уншигдах текст болгоно (дэлгэрэнгүй хуудас, тойм) */
export function formatSpecValue(field: SpecField, value: unknown): string | null {
  if (isEmpty(value)) return null;
  switch (field.type) {
    case "chips":
    case "select":
      return optionLabel(field.options, value);
    case "multi":
      return (Array.isArray(value) ? value : [value]).map((v) => optionLabel(field.options, v)).join(", ");
    case "number": {
      const n = Number(value);
      if (!Number.isFinite(n)) return String(value);
      return field.unit ? `${formatNumber(n)} ${field.unit}` : formatNumber(n);
    }
    case "money": {
      const n = Number(value);
      if (!Number.isFinite(n)) return String(value);
      const unit = field.unit && field.unit !== "₮" ? field.unit : "₮";
      return `${formatNumber(n)} ${unit}`;
    }
    default:
      return String(value);
  }
}

export type SpecDisplayRow = { label: string; value: string; chips?: string[] };
export type SpecDisplaySection = { title: string; rows: SpecDisplayRow[] };

/**
 * specs-ээс дэлгэрэнгүй хуудсанд харуулах хэсгүүд. Баганын талбаруудыг
 * (давхар, он гэх мэт) энд оруулахгүй — тэд үндсэн хэсэгт аль хэдийн харагдана.
 */
export function specDisplaySections(
  propertyType: string | undefined,
  specs: Record<string, unknown> | null | undefined,
): SpecDisplaySection[] {
  const spec = getCategorySpec(propertyType);
  if (!spec || !specs) return [];
  const sections: SpecDisplaySection[] = [];
  for (const section of spec.sections) {
    const rows: SpecDisplayRow[] = [];
    for (const field of section.fields) {
      if (field.column) continue;
      const raw = specs[field.name];
      const value = formatSpecValue(field, raw);
      if (!value) continue;
      if (field.type === "multi") {
        const chips = (Array.isArray(raw) ? raw : [raw]).map((v) => optionLabel(field.options, v));
        rows.push({ label: field.label, value, chips });
      } else {
        rows.push({ label: field.label, value });
      }
    }
    if (rows.length) sections.push({ title: section.title, rows });
  }
  return sections;
}

/** Жилийн цэвэр өгөөж (%), объектод: (орлого − зардал) / үнэ */
export function annualYieldPercent(
  price: unknown,
  specs: Record<string, unknown> | null | undefined,
): number | null {
  const p = Number(price);
  const income = Number(specs?.annual_rent_income);
  if (!Number.isFinite(p) || p <= 0 || !Number.isFinite(income) || income <= 0) return null;
  const cost = Number(specs?.annual_operating_cost) || 0;
  const pct = ((income - cost) / p) * 100;
  return Number.isFinite(pct) ? Math.round(pct * 10) / 10 : null;
}

/** Гарчигт ашиглах дэд төрлийн нэр */
export function specKindLabel(
  propertyType: string | undefined,
  specs: Record<string, unknown> | null | undefined,
): string | null {
  const spec = getCategorySpec(propertyType);
  if (!spec?.kindField || !specs) return null;
  for (const section of spec.sections) {
    const field = section.fields.find((f) => f.name === spec.kindField);
    if (field && (field.type === "chips" || field.type === "select")) {
      const v = specs[field.name];
      if (isEmpty(v) || v === "other") return null;
      return optionLabel(field.options, v);
    }
  }
  return null;
}

/** Ангиллын схемээс нэг талбарыг нэрээр нь олно. */
export function findSpecField(
  propertyType: string | undefined,
  name: string,
): SpecField | undefined {
  const spec = getCategorySpec(propertyType);
  if (!spec) return undefined;
  for (const section of spec.sections) {
    const field = section.fields.find((f) => f.name === name);
    if (field) return field;
  }
  return undefined;
}

/** Схемд байгаа талбарын шошго (жишээ: year_built → «Ашиглалтад орсон он»). */
export function specFieldLabel(
  propertyType: string | undefined,
  name: string,
  fallback: string,
): string {
  return findSpecField(propertyType, name)?.label ?? fallback;
}

/** specs доторх нэг утгыг хүнд уншигдах текст болгоно. */
export function specValue(
  propertyType: string | undefined,
  specs: Record<string, unknown> | null | undefined,
  name: string,
): string | null {
  const field = findSpecField(propertyType, name);
  if (!field || !specs) return null;
  return formatSpecValue(field, specs[name]);
}
