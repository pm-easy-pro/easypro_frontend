import {
  ArrowUpDown,
  Bath,
  Building2,
  Calendar,
  Car,
  Check,
  Compass,
  Droplets,
  FileText,
  Flame,
  Layers,
  LayoutGrid,
  ScrollText,
  Sofa,
  Square,
  Sun,
  TrendingUp,
  Trees,
  Wind,
  X,
  Zap,
} from "lucide-react";

import { formatArea, formatFloor, formatFloorLevel } from "@/lib/format";
import {
  getLandRightLabel,
  getLandUseLabel,
  getObjectConstructionLabel,
  getOptionLabels,
  landRightNeedsContract,
  OBJECT_ELECTRICITY_OPTIONS,
  OBJECT_HEATING_OPTIONS,
  OBJECT_WATER_OPTIONS,
} from "@/lib/land-options";
import {
  annualYieldPercent,
  getCategorySpec,
  showsRoomCount,
  specDisplaySections,
  specFieldLabel,
} from "@/lib/category-specs";
import type { Property } from "@/types";

interface PropertySpecificationsProps {
  property: Property;
}

type SpecItem = {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: React.ReactNode;
};

function SpecRow({ icon: Icon, label, value }: SpecItem) {
  return (
    <div className="flex items-center gap-3 border-b border-slate-100 py-3.5 last:border-b-0">
      <Icon className="h-4 w-4 shrink-0 text-[#183E95]/70" aria-hidden />
      <dt className="w-36 shrink-0 text-sm text-slate-500 sm:w-40">{label}</dt>
      <dd className="min-w-0 flex-1 text-sm font-semibold text-slate-900">{value}</dd>
    </div>
  );
}

function ChipList({ chips }: { chips: string[] }) {
  return (
    <div className="flex flex-wrap gap-1.5 pt-0.5">
      {chips.map((chip) => (
        <span
          key={chip}
          className="inline-flex items-center gap-1 rounded-lg bg-[#183E95]/[0.06] px-2.5 py-1 text-[13px] font-medium text-[#183E95]"
        >
          <Check className="h-3.5 w-3.5" aria-hidden />
          {chip}
        </span>
      ))}
    </div>
  );
}

function SpecSection({ title, items }: { title: string; items: SpecItem[] }) {
  const visible = items.filter((item) => item.value != null && item.value !== "");
  if (!visible.length) return null;

  return (
    <section>
      <h3 className="mb-1 text-xs font-bold uppercase tracking-[0.14em] text-slate-400">
        {title}
      </h3>
      <dl>
        {visible.map((item) => (
          <SpecRow key={item.label} {...item} />
        ))}
      </dl>
    </section>
  );
}

function formatContractRange(start?: string | null, end?: string | null) {
  if (!start && !end) return null;
  if (start && end) return `${start} → ${end}`;
  return start || end;
}

function DescriptionBlock({ property }: { property: Property }) {
  if (!property.description?.trim()) return null;
  return (
    <div className="border-t border-slate-100 pt-6">
      <h3 className="mb-2 text-xs font-bold uppercase tracking-[0.14em] text-slate-400">
        Тайлбар
      </h3>
      <p className="whitespace-pre-line text-[15px] leading-7 text-slate-600">
        {property.description}
      </p>
    </div>
  );
}

function AliasesBlock({ property }: { property: Property }) {
  const aliases = property.unofficial_addresses || [];
  if (!aliases.length) return null;
  return (
    <div className="border-t border-slate-100 pt-6">
      <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">
        Байршлын бусад нэршил
      </p>
      <div className="flex flex-wrap gap-2">
        {aliases.map((addr) => (
          <span
            key={addr}
            className="rounded-lg bg-slate-50 px-3 py-1.5 text-sm text-slate-600 ring-1 ring-slate-200/80"
          >
            {addr}
          </span>
        ))}
      </div>
    </div>
  );
}

function CategorySpecsBlock({ property }: { property: Property }) {
  const sections = specDisplaySections(property.property_type, property.specs);
  const yieldPct =
    property.listing_type === "sell"
      ? annualYieldPercent(property.price, property.specs)
      : null;
  if (!sections.length && yieldPct == null) return null;
  return (
    <>
      {yieldPct != null ? (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <TrendingUp className="h-4 w-4 shrink-0" aria-hidden />
          Жилийн цэвэр өгөөж: <span className="font-bold">{yieldPct}%</span>
        </div>
      ) : null}
      {sections.map((section) => (
        <section key={section.title}>
          <h3 className="mb-1 text-xs font-bold uppercase tracking-[0.14em] text-slate-400">
            {section.title}
          </h3>
          <dl>
            {section.rows.map((row) => (
              <SpecRow
                key={row.label}
                icon={LayoutGrid}
                label={row.label}
                value={row.chips ? <ChipList chips={row.chips} /> : row.value}
              />
            ))}
          </dl>
        </section>
      ))}
    </>
  );
}

export function PropertySpecifications({ property }: PropertySpecificationsProps) {
  const floorLabel = formatFloor(property.floor, property.total_floor);
  const categorySpec = getCategorySpec(property.property_type);
  const showRooms = showsRoomCount(property.property_type);
  const isApartment = property.property_type === "apartment";
  const isLand = property.property_type === "land";

  if (isLand) {
    const landItems: SpecItem[] = [
      {
        icon: Square,
        label: "Талбай",
        value: formatArea(property.area_m2),
      },
      {
        icon: ScrollText,
        label: "Нэгж талбар",
        value: property.parcel_number || null,
      },
      {
        icon: FileText,
        label: "Эрхийн төрөл",
        value: property.land_right_type
          ? property.land_right_type === "ownership"
            ? "Өмчлөх — хугацаагүй"
            : property.land_right_type_display || getLandRightLabel(property.land_right_type)
          : null,
      },
      {
        icon: Calendar,
        label: "Гэрээний хугацаа",
        value: landRightNeedsContract(property.land_right_type)
          ? formatContractRange(property.land_contract_start, property.land_contract_end)
          : null,
      },
      {
        icon: Building2,
        label: "Объект",
        value: property.has_object ? "Объекттэй" : "Объектгүй",
      },
      {
        icon: Trees,
        label: "Ашиглалтын төрөл",
        value:
          property.land_use_type_display ||
          getLandUseLabel(property.land_use_type) ||
          null,
      },
    ];

    const objectItems: SpecItem[] = property.has_object
      ? [
          {
            icon: Square,
            label: "Объектын хэмжээ",
            value:
              property.object_area_m2 != null && property.object_area_m2 !== ""
                ? formatArea(property.object_area_m2)
                : null,
          },
          {
            icon: Calendar,
            label: "Ашиглалтад орсон он",
            value: property.object_year_built
              ? `${property.object_year_built} он`
              : null,
          },
          {
            icon: Layers,
            label: "Хийцлэл",
            value:
              property.object_construction_display ||
              getObjectConstructionLabel(property.object_construction) ||
              null,
          },
          {
            icon: ArrowUpDown,
            label: "Давхар",
            value:
              property.object_floors != null ? `${property.object_floors}` : null,
          },
          {
            icon: Zap,
            label: "Тог цахилгаан",
            value:
              property.object_electricity_display ||
              getOptionLabels(
                property.object_electricity,
                OBJECT_ELECTRICITY_OPTIONS,
              ).join(", ") ||
              null,
          },
          {
            icon: Droplets,
            label: "Цэвэр бохир",
            value:
              property.object_water_display ||
              getOptionLabels(property.object_water, OBJECT_WATER_OPTIONS).join(
                ", ",
              ) ||
              null,
          },
          {
            icon: Flame,
            label: "Дулаан хангамж",
            value:
              property.object_heating_display ||
              getOptionLabels(
                property.object_heating,
                OBJECT_HEATING_OPTIONS,
              ).join(", ") ||
              null,
          },
        ]
      : [];

    return (
      <div className="space-y-6 rounded-2xl border border-slate-200/80 bg-white px-5 py-6 md:px-6">
        <div>
          <h2 className="text-lg font-bold text-slate-900 md:text-xl">Дэлгэрэнгүй мэдээлэл</h2>
          <p className="mt-1 text-sm text-slate-500">Талбай, эрх, ашиглалтын зориулалт</p>
        </div>
        <SpecSection title="Газар" items={landItems} />
        <SpecSection title="Объект" items={objectItems} />
        <DescriptionBlock property={property} />
        <AliasesBlock property={property} />
      </div>
    );
  }

  const type = property.property_type;
  const floorValue =
    property.floor != null
      ? property.total_floor
        ? `${formatFloorLevel(property.floor)}${property.floor > 0 ? "-р" : ""} давхар · нийт ${property.total_floor}`
        : floorLabel
      : null;

  const buildingItems: SpecItem[] = [
    floorValue
      ? {
          icon: Layers,
          label: specFieldLabel(type, "floor", "Давхар байрлал"),
          value: floorValue,
        }
      : {
          icon: Layers,
          label: specFieldLabel(type, "total_floor", "Давхрын тоо"),
          value: property.total_floor ? `${property.total_floor} давхар` : null,
        },
    {
      icon: Building2,
      label: specFieldLabel(type, "building_type", "Барилгын төрөл"),
      value: property.building_type || null,
    },
    {
      icon: Calendar,
      label: specFieldLabel(type, "year_built", "Баригдсан он"),
      value: property.year_built ? `${property.year_built} он` : null,
    },
    {
      icon: Sun,
      label: "Нөхцөл",
      value:
        !categorySpec || property.property_type === "house"
          ? property.condition_display
          : null,
    },
  ];

  const unitItems: SpecItem[] = [
    {
      icon: Square,
      label: categorySpec?.areaLabel || "Талбай",
      value: formatArea(property.area_m2),
    },
    {
      icon: LayoutGrid,
      label: "Өрөөний тоо",
      value: showRooms ? `${property.room_count} өрөө` : null,
    },
    {
      icon: Wind,
      label: "Цонхны тоо",
      value: property.window_count != null ? `${property.window_count} цонх` : null,
    },
    {
      icon: Bath,
      label: "Угаалгын өрөө",
      value: property.bathroom_count != null ? `${property.bathroom_count}` : null,
    },
    {
      icon: Compass,
      label: "Харагдац",
      value: property.view_directions_display || null,
    },
  ];

  const amenities = [
    { icon: ArrowUpDown, label: "Лифт", on: property.has_elevator },
    { icon: Car, label: "Гараж", on: property.garage },
    { icon: Building2, label: "Тагт", on: property.balcony },
    { icon: Sofa, label: "Тавилгатай", on: property.furnished },
  ];

  return (
    <div className="space-y-6 rounded-2xl border border-slate-200/80 bg-white px-5 py-6 md:px-6">
      <div>
        <h2 className="text-lg font-bold text-slate-900 md:text-xl">Дэлгэрэнгүй мэдээлэл</h2>
        <p className="mt-1 text-sm text-slate-500">
          {categorySpec ? "Барилга, талбай, үзүүлэлт" : "Барилга, орон сууц, тохь тух"}
        </p>
      </div>
      <div className="space-y-8">
        {categorySpec ? (
          <>
            <SpecSection title="Ерөнхий" items={[...unitItems, ...buildingItems]} />
            <CategorySpecsBlock property={property} />
          </>
        ) : (
          <>
            <SpecSection title="Барилга" items={buildingItems} />
            {(isApartment || property.window_count || (property.view_directions?.length ?? 0) > 0) && (
              <SpecSection title="Орон сууц" items={unitItems} />
            )}
            <section>
              <h3 className="mb-3 text-xs font-bold uppercase tracking-[0.14em] text-slate-400">
                Тохь тух
              </h3>
              <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {amenities.map(({ icon: Icon, label, on }) => (
                  <li
                    key={label}
                    className={
                      on
                        ? "flex items-center gap-2 rounded-xl border border-[#183E95]/15 bg-[#183E95]/[0.05] px-3 py-2.5 text-sm font-semibold text-slate-900"
                        : "flex items-center gap-2 rounded-xl border border-slate-200/80 px-3 py-2.5 text-sm text-slate-400"
                    }
                  >
                    <Icon className={on ? "h-4 w-4 text-[#183E95]" : "h-4 w-4"} aria-hidden />
                    <span className="flex-1">{label}</span>
                    {on ? (
                      <Check className="h-4 w-4 text-emerald-600" aria-label="Байгаа" />
                    ) : (
                      <X className="h-4 w-4" aria-label="Байхгүй" />
                    )}
                  </li>
                ))}
              </ul>
            </section>
          </>
        )}
      </div>
      <DescriptionBlock property={property} />
      <AliasesBlock property={property} />
    </div>
  );
}
