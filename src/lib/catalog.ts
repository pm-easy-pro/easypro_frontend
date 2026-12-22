import type { Metadata } from "next";

import { formatDistrict } from "@/lib/format";
import { categoryLabel } from "@/lib/property-categories";
import { pageMetadata } from "@/lib/seo";
import type { FilterOptions, PaginatedResponse, Property, PropertyFilters } from "@/types";

export type CatalogMode = "real_estate" | "land";
export type RouteSearchParams = Record<string, string | string[] | undefined>;

export interface CatalogInitialData {
  /** Аль хайлтын үр дүн болохыг заана — client дээр давхар татахгүйн тулд */
  key: string;
  list: PaginatedResponse<Property>;
  options: FilterOptions;
}

/** URL-ийн параметрийг шүүлтүүр болгоно (server болон client ижил). */
export function parseCatalogFilters(
  entries: Iterable<[string, string]>,
  catalog: CatalogMode,
): PropertyFilters {
  const params: PropertyFilters = {};
  for (const [key, value] of entries) {
    if (value) (params as Record<string, string>)[key] = value;
  }
  if (catalog === "land") {
    if (!params.property_type) params.property_type = "land";
    // Land listings are sell-only.
    if (params.listing_type && params.listing_type !== "sell") {
      params.listing_type = "sell";
    }
  }
  return params;
}

/** Шүүлтүүрийг API-ийн хүсэлт болгоно. */
export function catalogQuery(filters: PropertyFilters, catalog: CatalogMode): PropertyFilters {
  if (catalog === "land") {
    return { ...filters, property_type: "land" };
  }
  // The Зарна/Түрээслүүлнэ tabs show "Зарна" when nothing is chosen, so the
  // list must match it instead of mixing sale and rent listings.
  return {
    ...filters,
    listing_type: filters.listing_type || "sell",
    exclude_property_type: "land",
  };
}

export function catalogQueryKey(query: PropertyFilters) {
  return JSON.stringify(Object.entries(query).sort(([a], [b]) => (a < b ? -1 : 1)));
}

export function searchParamEntries(params: RouteSearchParams): [string, string][] {
  return Object.entries(params).flatMap(([key, value]) =>
    (Array.isArray(value) ? value : [value])
      .filter((v): v is string => v != null)
      .map((v): [string, string] => [key, v]),
  );
}

interface CatalogView {
  title: string;
  path: string;
  hasSearch: boolean;
}

/**
 * Каталогийн гарчиг, canonical зам. Ангилал, худалдах/түрээс, дүүрэг, хуудас нь тусдаа
 * индекслэгдэнэ; бусад шүүлтүүр (үнэ, эрэмбэ…) canonical-аар эдгээрт нэгдэнэ.
 */
export function describeCatalog(params: RouteSearchParams, catalog: CatalogMode): CatalogView {
  const filters = parseCatalogFilters(searchParamEntries(params), catalog);
  const isLand = catalog === "land";
  const isRent = !isLand && filters.listing_type === "rent";
  const category = isLand ? "" : categoryLabel(filters.property_type);
  const district = filters.district ? formatDistrict(filters.district) : "";
  const knownDistrict = district && district !== filters.district ? district : "";
  const page = Math.max(1, Math.floor(Number(filters.page)) || 1);

  const canonical = new URLSearchParams();
  if (isRent) canonical.set("listing_type", "rent");
  if (category) canonical.set("property_type", String(filters.property_type));
  if (knownDistrict) canonical.set("district", String(filters.district));
  if (page > 1) canonical.set("page", String(page));
  const qs = canonical.toString();

  const subject = isLand ? "Газар" : category || "Үл хөдлөх хөрөнгө";
  const action = isRent ? "түрээслүүлнэ" : "зарна";
  const place = knownDistrict ? `${knownDistrict} дүүрэгт ` : "";
  const title = `${place}${place ? subject.toLowerCase() : subject} ${action}`;

  return {
    title: page > 1 ? `${title} — ${page}-р хуудас` : title,
    path: `${isLand ? "/land" : "/properties"}${qs ? `?${qs}` : ""}`,
    hasSearch: Boolean(filters.search),
  };
}

export function catalogMetadata(params: RouteSearchParams, catalog: CatalogMode): Metadata {
  const { title, path, hasSearch } = describeCatalog(params, catalog);
  return pageMetadata({
    title,
    description: `${title}: үнэ, талбай, зураг, байршлын мэдээлэлтэй зарууд. EasyPro дээр шүүж хайгаад агент болон эзэнтэй нь шууд холбогдоорой.`,
    path,
    index: !hasSearch,
  });
}
