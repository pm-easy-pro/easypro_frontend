/**
 * Зарын дэлгэрэнгүй хуудасны «товч мэдээлэл» — ангилал тус бүрт худалдан
 * авагч / түрээслэгч хамгийн түрүүнд хардаг 4–6 үзүүлэлт.
 *
 *  Орон сууц   — өрөө, талбай, давхар, он, угаалга, м² үнэ
 *  Хаус АОС    — төрөл, байшин, газар, өрөө, давхрын тоо, он
 *  Үйлчилгээний талбай — дэд төрөл, талбай, давхар, орц, засвар, ашигтай талбай
 *  Объект      — дэд төрөл, барилга, газар, давхрын тоо, он, өгөөж / эрх
 *  Оффис       — талбай, багтаамж, давхар, ангилал, засвар, он
 *  Газар       — талбай, эрх, ашиглалт, гэрээ, нэгж талбар, объект
 */
import { formatArea, formatFloor, formatPriceShort } from "@/lib/format";
import { getLandRightLabel, getLandUseLabel, landRightNeedsContract } from "@/lib/land-options";
import { annualYieldPercent, specFieldLabel, specKindLabel, specValue } from "@/lib/category-specs";
import type { Property } from "@/types";

export type HighlightKey =
  | "kind"
  | "rooms"
  | "area"
  | "landArea"
  | "usableArea"
  | "floor"
  | "floors"
  | "year"
  | "bath"
  | "pricePerM2"
  | "entrance"
  | "renovation"
  | "capacity"
  | "officeClass"
  | "yield"
  | "landRight"
  | "landUse"
  | "contract"
  | "parcel"
  | "object";

export type Highlight = {
  key: HighlightKey;
  label: string;
  value: string;
  /** Онцлох (жишээ нь өгөөж) — ногоон өнгөөр */
  accent?: boolean;
};

const MAX_ITEMS = 6;

function hasValue(v: unknown) {
  return v != null && v !== "" && !(typeof v === "number" && !Number.isFinite(v));
}

function floorsLabel(total?: number | null) {
  return total ? `${total} давхар` : null;
}

function yearLabel(year?: number | null) {
  return year ? `${year} он` : null;
}

function pricePerM2(property: Property) {
  if (property.listing_type !== "sell") return null;
  const price = Number(property.price);
  const area = Number(property.area_m2);
  if (!(price > 0) || !(area > 0)) return null;
  return `${formatPriceShort(Math.round(price / area))}/м²`;
}

function landRightText(value?: string | null, display?: string | null) {
  if (!value) return null;
  if (value === "ownership") return "Өмчлөх";
  return display || getLandRightLabel(value) || null;
}

export function getPropertyHighlights(property: Property): Highlight[] {
  const t = property.property_type;
  const specs = property.specs;
  const s = (name: string) => specValue(t, specs, name);
  const items: (Highlight | null)[] = [];
  const add = (key: HighlightKey, label: string, value: string | null | undefined, accent?: boolean) => {
    items.push(hasValue(value) ? { key, label, value: value as string, accent } : null);
  };

  switch (t) {
    case "land": {
      add("area", "Талбай", formatArea(property.area_m2));
      add("landRight", "Эрхийн төрөл", landRightText(property.land_right_type, property.land_right_type_display));
      add(
        "landUse",
        "Зориулалт",
        property.land_use_type_display || getLandUseLabel(property.land_use_type) || null,
      );
      if (landRightNeedsContract(property.land_right_type) && property.land_contract_end) {
        add("contract", "Гэрээ дуусах", property.land_contract_end);
      }
      add("parcel", "Нэгж талбар", property.parcel_number || null);
      add(
        "object",
        "Объект",
        property.has_object
          ? property.object_area_m2
            ? `Объекттэй · ${formatArea(property.object_area_m2)}`
            : "Объекттэй"
          : "Объектгүй",
      );
      break;
    }

    case "house": {
      add("kind", "Төрөл", specKindLabel(t, specs));
      add("area", "Байшин", formatArea(property.area_m2));
      add("landArea", "Газар", s("land_area"));
      add("rooms", "Өрөө", property.room_count ? `${property.room_count} өрөө` : null);
      add("floors", "Давхар", floorsLabel(property.total_floor));
      add("year", "Баригдсан", yearLabel(property.year_built));
      add("bath", "Угаалга", property.bathroom_count != null ? `${property.bathroom_count}` : null);
      break;
    }

    case "commercial": {
      add("kind", "Зориулалт", specKindLabel(t, specs));
      add("area", "Нийт талбай", formatArea(property.area_m2));
      add("floor", "Давхар", formatFloor(property.floor, property.total_floor));
      add("entrance", "Орц", s("entrance"));
      add("renovation", "Засвар", s("renovation"));
      add("usableArea", "Ашигтай талбай", s("trade_area"));
      add("pricePerM2", "м² үнэ", pricePerM2(property));
      break;
    }

    case "object": {
      const yieldPct =
        property.listing_type === "sell" ? annualYieldPercent(property.price, specs) : null;
      add("kind", "Төрөл", specKindLabel(t, specs));
      add("area", "Барилга", formatArea(property.area_m2));
      add("landArea", "Газар", s("land_area"));
      add("yield", "Жилийн өгөөж", yieldPct != null ? `${yieldPct}%` : null, true);
      add("floors", "Давхар", floorsLabel(property.total_floor));
      add("year", "Ашиглалтад орсон", yearLabel(property.year_built));
      add("landRight", "Газрын эрх", s("land_right"));
      break;
    }

    case "office": {
      const cls = specs?.building_class;
      add("area", "Талбай", formatArea(property.area_m2));
      add("capacity", "Багтаамж", s("workstations"));
      add("floor", "Давхар", formatFloor(property.floor, property.total_floor));
      add(
        "officeClass",
        "Ангилал",
        cls && cls !== "unknown" ? `${String(cls)} зэрэглэл` : null,
      );
      add("renovation", "Засвар", s("fitout"));
      add("year", "Ашиглалтад орсон", yearLabel(property.year_built));
      add("pricePerM2", "м² үнэ", pricePerM2(property));
      break;
    }

    default: {
      // Орон сууц болон хуучин/бусад төрлүүд
      add("rooms", "Өрөө", property.room_count ? `${property.room_count} өрөө` : null);
      add("area", "Талбай", formatArea(property.area_m2));
      add("floor", "Давхар", formatFloor(property.floor, property.total_floor));
      add("year", "Баригдсан", yearLabel(property.year_built));
      add("pricePerM2", "м² үнэ", pricePerM2(property));
      add("bath", "Угаалга", property.bathroom_count != null ? `${property.bathroom_count}` : null);
      break;
    }
  }

  return (items.filter(Boolean) as Highlight[]).slice(0, MAX_ITEMS);
}

/** Гарчгийн дээрх мөрөнд харуулах нөхцөл (зөвхөн орон сууц, хаус асуудаг). */
export function headerConditionLabel(property: Property): string | null {
  if (property.property_type !== "apartment" && property.property_type !== "house") return null;
  return property.condition_display || null;
}

/** Схемийн дагуух баганын талбарын шошго */
export function columnLabel(property: Property, name: string, fallback: string) {
  return specFieldLabel(property.property_type, name, fallback);
}
