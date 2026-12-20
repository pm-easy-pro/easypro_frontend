import {
  Bath,
  BedDouble,
  Building2,
  Calendar,
  CalendarClock,
  DoorOpen,
  FileText,
  Layers,
  LayoutGrid,
  Maximize2,
  Paintbrush,
  ScrollText,
  Shapes,
  Star,
  Tag,
  TrendingUp,
  Trees,
  Users,
  Warehouse,
} from "lucide-react";

import { getPropertyHighlights, type HighlightKey } from "@/lib/property-highlights";
import type { Property } from "@/types";

const ICONS: Record<HighlightKey, React.ComponentType<{ className?: string }>> = {
  kind: Shapes,
  rooms: BedDouble,
  area: Maximize2,
  landArea: Trees,
  usableArea: LayoutGrid,
  floor: Layers,
  floors: Building2,
  year: Calendar,
  bath: Bath,
  pricePerM2: Tag,
  entrance: DoorOpen,
  renovation: Paintbrush,
  capacity: Users,
  officeClass: Star,
  yield: TrendingUp,
  landRight: FileText,
  landUse: Trees,
  contract: CalendarClock,
  parcel: ScrollText,
  object: Warehouse,
};

interface PropertyQuickStatsProps {
  property: Property;
}

export function PropertyQuickStats({ property }: PropertyQuickStatsProps) {
  const items = getPropertyHighlights(property);
  if (!items.length) return null;

  return (
    <section aria-label="Товч мэдээлэл">
      <dl className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3">
        {items.map(({ key, label, value, accent }) => {
          const Icon = ICONS[key];
          return (
            <div
              key={key}
              className={
                accent
                  ? "flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-3 sm:px-4"
                  : "flex items-center gap-3 rounded-xl border border-slate-200/80 bg-white px-3.5 py-3 sm:px-4"
              }
            >
              <span
                className={
                  accent
                    ? "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700"
                    : "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#183E95]/[0.07] text-[#183E95]"
                }
              >
                <Icon className="h-[18px] w-[18px]" aria-hidden />
              </span>
              <div className="min-w-0">
                <dt className="text-xs leading-tight text-slate-500">{label}</dt>
                <dd
                  className={
                    accent
                      ? "break-words text-[15px] font-semibold leading-snug text-emerald-800"
                      : "break-words text-[15px] font-semibold leading-snug text-slate-900"
                  }
                >
                  {value}
                </dd>
              </div>
            </div>
          );
        })}
      </dl>
    </section>
  );
}
