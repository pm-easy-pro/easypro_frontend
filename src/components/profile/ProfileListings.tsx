"use client";

import { useMemo, useState } from "react";
import { Building2, LayoutGrid, List } from "lucide-react";

import { PropertyCard } from "@/components/property/PropertyCard";
import { PropertyRowCard } from "@/components/property/PropertyRowCard";
import type { Property } from "@/types";

type DealFilter = "all" | "sell" | "rent";
type SortKey = "newest" | "price_asc" | "price_desc";

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "newest", label: "Шинэ эхэндээ" },
  { value: "price_asc", label: "Үнэ: багаас их" },
  { value: "price_desc", label: "Үнэ: ихээс бага" },
];

function sortTime(p: Property) {
  return new Date(p.bumped_at || p.created_at || 0).getTime();
}

function Pill({
  active,
  onClick,
  children,
  count,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
  count?: number;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition ${
        active
          ? "bg-[#183E95] text-white shadow-sm"
          : "bg-white text-slate-600 ring-1 ring-slate-200 hover:text-[#183E95] hover:ring-[#183E95]/40"
      }`}
    >
      {children}
      {count !== undefined ? (
        <span
          className={`rounded-full px-1.5 text-xs tabular-nums ${
            active ? "bg-white/20 text-white" : "bg-slate-100 text-slate-500"
          }`}
        >
          {count}
        </span>
      ) : null}
    </button>
  );
}

export function ProfileListings({ properties }: { properties: Property[] }) {
  const [deal, setDeal] = useState<DealFilter>("all");
  const [category, setCategory] = useState<string>("all");
  const [sort, setSort] = useState<SortKey>("newest");
  const [view, setView] = useState<"grid" | "list">("grid");

  const dealCounts = useMemo(
    () => ({
      all: properties.length,
      sell: properties.filter((p) => p.listing_type === "sell").length,
      rent: properties.filter((p) => p.listing_type === "rent").length,
    }),
    [properties],
  );

  const byDeal = useMemo(
    () => (deal === "all" ? properties : properties.filter((p) => p.listing_type === deal)),
    [properties, deal],
  );

  const categories = useMemo(() => {
    const map = new Map<string, { label: string; count: number }>();
    for (const p of byDeal) {
      const key = p.property_type;
      const prev = map.get(key);
      map.set(key, {
        label: p.property_type_display || key,
        count: (prev?.count || 0) + 1,
      });
    }
    return Array.from(map.entries()).sort((a, b) => b[1].count - a[1].count);
  }, [byDeal]);

  const visible = useMemo(() => {
    const list =
      category === "all" ? byDeal : byDeal.filter((p) => p.property_type === category);
    const sorted = [...list];
    if (sort === "price_asc") sorted.sort((a, b) => Number(a.price) - Number(b.price));
    else if (sort === "price_desc") sorted.sort((a, b) => Number(b.price) - Number(a.price));
    else sorted.sort((a, b) => sortTime(b) - sortTime(a));
    return sorted;
  }, [byDeal, category, sort]);

  if (!properties.length) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
        <Building2 className="mx-auto h-10 w-10 text-slate-300" />
        <p className="mt-3 font-semibold text-slate-700">Одоогоор идэвхтэй зар байхгүй</p>
        <p className="mt-1 text-sm text-slate-500">Шинэ зар нэмэгдэхэд энд харагдана.</p>
      </div>
    );
  }

  const showDealTabs = dealCounts.sell > 0 && dealCounts.rent > 0;

  return (
    <div>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0 sm:pb-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {showDealTabs ? (
            <>
              <Pill
                active={deal === "all"}
                count={dealCounts.all}
                onClick={() => {
                  setDeal("all");
                  setCategory("all");
                }}
              >
                Бүгд
              </Pill>
              <Pill
                active={deal === "sell"}
                count={dealCounts.sell}
                onClick={() => {
                  setDeal("sell");
                  setCategory("all");
                }}
              >
                Худалдах
              </Pill>
              <Pill
                active={deal === "rent"}
                count={dealCounts.rent}
                onClick={() => {
                  setDeal("rent");
                  setCategory("all");
                }}
              >
                Түрээслүүлэх
              </Pill>
            </>
          ) : (
            <p className="py-1.5 text-sm text-slate-500">
              <span className="font-semibold text-slate-900">{visible.length}</span> зар
            </p>
          )}
        </div>

        <div className="flex items-center gap-2">
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortKey)}
            className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-[#183E95]"
            aria-label="Эрэмбэлэх"
          >
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          <div className="hidden rounded-lg border border-slate-200 bg-white p-0.5 sm:flex">
            <button
              type="button"
              onClick={() => setView("grid")}
              aria-pressed={view === "grid"}
              aria-label="Хүснэгтээр"
              className={`rounded-md p-1.5 ${view === "grid" ? "bg-slate-100 text-[#183E95]" : "text-slate-400"}`}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setView("list")}
              aria-pressed={view === "list"}
              aria-label="Жагсаалтаар"
              className={`rounded-md p-1.5 ${view === "list" ? "bg-slate-100 text-[#183E95]" : "text-slate-400"}`}
            >
              <List className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {categories.length > 1 ? (
        <div className="-mx-4 mb-5 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <button
            type="button"
            onClick={() => setCategory("all")}
            className={`shrink-0 rounded-lg px-3 py-1 text-xs font-medium transition ${
              category === "all"
                ? "bg-slate-900 text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            Бүх төрөл
          </button>
          {categories.map(([key, { label, count }]) => (
            <button
              key={key}
              type="button"
              onClick={() => setCategory(key)}
              className={`shrink-0 rounded-lg px-3 py-1 text-xs font-medium transition ${
                category === key
                  ? "bg-slate-900 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {label} <span className="opacity-60">{count}</span>
            </button>
          ))}
        </div>
      ) : null}

      {view === "grid" ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((p) => (
            <PropertyCard key={p.id} property={p} />
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {visible.map((p) => (
            <PropertyRowCard key={p.id} property={p} />
          ))}
        </div>
      )}
    </div>
  );
}
