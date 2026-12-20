"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Baby,
  Bus,
  Coffee,
  GraduationCap,
  Pill,
  ShoppingBag,
  Store,
} from "lucide-react";

import { useAmenityPin } from "@/components/property/AmenityPinContext";

/** Free OpenStreetMap POI search (no key). Second URL is a fallback mirror. */
const OVERPASS_URLS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
];
const OVERPASS_TIMEOUT_MS = 12000;
const CACHE_PREFIX = "easypro:nearby:";
const RADIUS_M = 2000;
const PER_CATEGORY = 5;

type AmenityCategory =
  | "school"
  | "kindergarten"
  | "shopping"
  | "cafe"
  | "pharmacy"
  | "bus_stop";

interface NearbyPlace {
  id: string;
  name: string;
  address: string;
  distanceM: number;
  rating?: number;
  category: AmenityCategory;
  lat: number;
  lng: number;
}

interface NearbyAmenitiesProps {
  latitude?: string | number | null;
  longitude?: string | number | null;
  className?: string;
}

const CATEGORY_META: Record<
  AmenityCategory,
  { label: string; icon: typeof GraduationCap; color: string }
> = {
  school: {
    label: "Сургууль",
    icon: GraduationCap,
    color: "text-[#183E95] bg-blue-50",
  },
  kindergarten: {
    label: "Цэцэрлэг",
    icon: Baby,
    color: "text-amber-700 bg-amber-50",
  },
  shopping: {
    label: "Худалдаа, үйлчилгээ",
    icon: ShoppingBag,
    color: "text-emerald-700 bg-emerald-50",
  },
  cafe: {
    label: "Кофе шоп",
    icon: Coffee,
    color: "text-orange-700 bg-orange-50",
  },
  pharmacy: {
    label: "Эмийн сан",
    icon: Pill,
    color: "text-rose-700 bg-rose-50",
  },
  bus_stop: {
    label: "Автобусны буудал",
    icon: Bus,
    color: "text-sky-700 bg-sky-50",
  },
};

function haversineMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
) {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(a)));
}

function formatDistance(m: number) {
  if (m < 1000) return `${m} м`;
  return `${(m / 1000).toFixed(1)} км`;
}

const CATEGORY_FILTERS: Record<AmenityCategory, string> = {
  school: '["amenity"="school"]',
  kindergarten: '["amenity"="kindergarten"]',
  shopping: '["shop"~"^(mall|supermarket|department_store)$"]',
  cafe: '["amenity"="cafe"]',
  pharmacy: '["amenity"="pharmacy"]',
  bus_stop: '["highway"="bus_stop"]',
};

interface OverpassElement {
  type: string;
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

function categorize(tags: Record<string, string>): AmenityCategory | null {
  if (tags.amenity === "school") return "school";
  if (tags.amenity === "kindergarten") return "kindergarten";
  if (tags.amenity === "cafe") return "cafe";
  if (tags.amenity === "pharmacy") return "pharmacy";
  if (tags.highway === "bus_stop") return "bus_stop";
  if (tags.shop && /^(mall|supermarket|department_store)$/.test(tags.shop)) return "shopping";
  return null;
}

/** Public Overpass servers are sometimes busy: try each mirror with a timeout. */
async function fetchOverpass(query: string, signal: AbortSignal): Promise<OverpassElement[]> {
  let lastErr: unknown;
  for (const url of OVERPASS_URLS) {
    if (signal.aborted) throw new DOMException("Aborted", "AbortError");
    const ctrl = new AbortController();
    const onAbort = () => ctrl.abort();
    signal.addEventListener("abort", onAbort);
    const timer = setTimeout(() => ctrl.abort(), OVERPASS_TIMEOUT_MS);
    try {
      const res = await fetch(url, {
        method: "POST",
        body: new URLSearchParams({ data: query }),
        signal: ctrl.signal,
      });
      if (!res.ok) throw new Error(`Overpass ${res.status}`);
      const json = (await res.json()) as { elements?: OverpassElement[]; remark?: string };
      if (!json.elements || (json.elements.length === 0 && json.remark)) {
        throw new Error(json.remark || "Overpass empty");
      }
      return json.elements;
    } catch (err) {
      if (signal.aborted) throw err;
      lastErr = err;
    } finally {
      clearTimeout(timer);
      signal.removeEventListener("abort", onAbort);
    }
  }
  throw lastErr;
}

function NearbyAmenitiesInner({
  latitude,
  longitude,
}: {
  latitude: number;
  longitude: number;
}) {
  const amenityPin = useAmenityPin();
  const [places, setPlaces] = useState<NearbyPlace[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [activeTab, setActiveTab] = useState<AmenityCategory | "all">("all");
  const selectedId = amenityPin?.selectedPin?.id ?? null;

  useEffect(() => {
    const controller = new AbortController();
    const around = `(around:${RADIUS_M},${latitude},${longitude})`;
    const query =
      "[out:json][timeout:25];" +
      (Object.keys(CATEGORY_FILTERS) as AmenityCategory[])
        .map((c) => `nwr${around}${CATEGORY_FILTERS[c]}[name];out center 60;`)
        .join("");

    const cacheKey = `${CACHE_PREFIX}${latitude.toFixed(4)},${longitude.toFixed(4)}`;

    async function load() {
      try {
        const cached = sessionStorage.getItem(cacheKey);
        if (cached) {
          setPlaces(JSON.parse(cached) as NearbyPlace[]);
          setError(false);
          setLoading(false);
          return;
        }
      } catch {
        /* ignore storage errors */
      }
      setLoading(true);
      setError(false);
      try {
        const elements = await fetchOverpass(query, controller.signal);
        const seen = new Set<string>();
        const byCategory: Partial<Record<AmenityCategory, NearbyPlace[]>> = {};

        for (const el of elements) {
          const tags = el.tags || {};
          const category = categorize(tags);
          const lat = el.lat ?? el.center?.lat;
          const lng = el.lon ?? el.center?.lon;
          const name = tags["name:mn"] || tags.name;
          if (!category || lat == null || lng == null || !name) continue;
          const id = `${el.type}/${el.id}`;
          if (seen.has(id)) continue;
          seen.add(id);
          const address = [tags["addr:street"], tags["addr:housenumber"]]
            .filter(Boolean)
            .join(" ");
          (byCategory[category] ||= []).push({
            id,
            name,
            address,
            distanceM: haversineMeters(latitude, longitude, lat, lng),
            category,
            lat,
            lng,
          });
        }

        const all = Object.values(byCategory)
          .flatMap((list) =>
            (list || []).sort((a, b) => a.distanceM - b.distanceM).slice(0, PER_CATEGORY),
          )
          .sort((a, b) => a.distanceM - b.distanceM);

        try {
          sessionStorage.setItem(cacheKey, JSON.stringify(all));
        } catch {
          /* ignore storage errors */
        }
        setPlaces(all);
        setLoading(false);
      } catch (err) {
        if ((err as Error)?.name === "AbortError") return;
        setError(true);
        setLoading(false);
      }
    }

    load();
    return () => controller.abort();
  }, [latitude, longitude]);

  const filtered = useMemo(() => {
    if (activeTab === "all") return places;
    return places.filter((p) => p.category === activeTab);
  }, [places, activeTab]);

  const counts = useMemo(
    () => ({
      all: places.length,
      school: places.filter((p) => p.category === "school").length,
      kindergarten: places.filter((p) => p.category === "kindergarten").length,
      shopping: places.filter((p) => p.category === "shopping").length,
      cafe: places.filter((p) => p.category === "cafe").length,
      pharmacy: places.filter((p) => p.category === "pharmacy").length,
      bus_stop: places.filter((p) => p.category === "bus_stop").length,
    }),
    [places],
  );

  const tabs: { key: AmenityCategory | "all"; label: string }[] = [
    { key: "all", label: "Бүгд" },
    { key: "school", label: "Сургууль" },
    { key: "kindergarten", label: "Цэцэрлэг" },
    { key: "shopping", label: "Худалдаа" },
    { key: "cafe", label: "Кофе шоп" },
    { key: "pharmacy", label: "Эмийн сан" },
    { key: "bus_stop", label: "Автобус" },
  ];

  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white px-5 py-6 md:px-6">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 md:text-xl">Ойролцоох байршил</h2>
          <p className="mt-1 text-sm text-slate-500">
            {RADIUS_M / 1000} км радиус дахь сургууль, цэцэрлэг, худалдаа, кофе шоп, эмийн сан,
            автобусны буудал · OpenStreetMap
          </p>
        </div>
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition ${
              activeTab === tab.key
                ? "bg-[#183E95] text-white shadow"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            {tab.label}
            <span className="ml-1.5 opacity-70">{counts[tab.key]}</span>
          </button>
        ))}
      </div>

      {loading && (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-16 animate-pulse rounded-2xl bg-slate-100"
            />
          ))}
        </div>
      )}

      {!loading && error && (
        <p className="rounded-2xl bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">
          Ойролцоох газрын мэдээлэл ачаалахад алдаа гарлаа. Дараа дахин оролдоно уу.
        </p>
      )}

      {!loading && !error && filtered.length === 0 && (
        <p className="rounded-2xl bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">
          Ойролцоо хайлтад тохирох газар олдсонгүй
        </p>
      )}

      {!loading && !error && filtered.length > 0 && (
        <ul className="divide-y divide-slate-100">
          {filtered.map((place) => {
            const meta = CATEGORY_META[place.category];
            const Icon =
              place.category === "shopping" ? Store : meta.icon;
            const isSelected = selectedId === place.id;
            return (
              <li key={`${place.category}-${place.id}`}>
                <button
                  type="button"
                  onClick={() => {
                    amenityPin?.selectPin({
                      id: place.id,
                      name: place.name,
                      address: place.address,
                      lat: place.lat,
                      lng: place.lng,
                      categoryLabel: meta.label,
                    });
                    const desktop = window.matchMedia("(min-width: 1024px)").matches;
                    const target = document.getElementById(
                      desktop ? "property-location-map" : "property-location-map-mobile",
                    );
                    target?.scrollIntoView({ behavior: "smooth", block: "nearest" });
                  }}
                  className={`flex w-full items-start gap-3 py-3.5 text-left transition first:pt-0 last:pb-0 ${
                    isSelected
                      ? "-mx-2 rounded-xl bg-[#183E95]/[0.06] px-2 ring-1 ring-[#183E95]/20"
                      : "hover:bg-slate-50/80"
                  }`}
                >
                  <span
                    className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${meta.color}`}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="font-semibold text-slate-900">{place.name}</p>
                      <span className="shrink-0 text-sm font-medium text-[#183E95]">
                        {formatDistance(place.distanceM)}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-sm text-slate-500">
                      {place.address || meta.label}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                        {meta.label}
                      </span>
                      {place.rating != null && (
                        <span className="text-[11px] text-amber-600">
                          ★ {place.rating.toFixed(1)}
                        </span>
                      )}
                      {isSelected ? (
                        <span className="text-[11px] font-semibold text-[#183E95]">
                          Газрын зураг дээр
                        </span>
                      ) : (
                        <span className="text-[11px] text-slate-400">Зураг дээр харах</span>
                      )}
                    </div>
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export function NearbyAmenities({
  latitude,
  longitude,
  className = "",
}: NearbyAmenitiesProps) {
  const lat = latitude != null && latitude !== "" ? Number(latitude) : NaN;
  const lng = longitude != null && longitude !== "" ? Number(longitude) : NaN;

  if (Number.isNaN(lat) || Number.isNaN(lng)) {
    return null;
  }

  return (
    <div className={className}>
      <NearbyAmenitiesInner latitude={lat} longitude={lng} />
    </div>
  );
}
