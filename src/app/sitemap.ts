import type { MetadataRoute } from "next";

import { fetchAgents, fetchProperties } from "@/lib/api";
import { formatDistrict } from "@/lib/format";
import { getMainSiteUrl } from "@/lib/portals";
import { PROPERTY_CATEGORIES } from "@/lib/property-categories";
import { propertyPath } from "@/lib/propertyUrl";
import type { PaginatedResponse } from "@/types";

export const revalidate = 3600;

/** Нэг sitemap 50,000 URL хүртэл; зарт 40,000-ыг нь ашиглана. */
const MAX_PAGES = 400;
const BATCH = 5;

async function fetchAll<T>(load: (page: number) => Promise<PaginatedResponse<T>>): Promise<T[]> {
  const first = await load(1);
  const items = [...first.results];
  const pages = Math.min(MAX_PAGES, Math.ceil(first.count / Math.max(1, first.results.length)));
  for (let start = 2; start <= pages; start += BATCH) {
    const batch = Array.from({ length: Math.min(BATCH, pages - start + 1) }, (_, i) => start + i);
    for (const res of await Promise.all(batch.map(load))) items.push(...res.results);
  }
  return items;
}

const entry = (path: string, lastModified?: string) => ({
  // Next sitemap-ийн URL-ийг escape хийдэггүй
  url: getMainSiteUrl(path).replace(/&/g, "&amp;"),
  ...(lastModified ? { lastModified } : {}),
});

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const categories = PROPERTY_CATEGORIES.filter((c) => c.value !== "land");
  const pages = [
    entry("/"),
    entry("/properties"),
    entry("/properties?listing_type=rent"),
    entry("/land"),
    ...categories.flatMap((c) => [
      entry(`/properties?property_type=${c.value}`),
      entry(`/properties?listing_type=rent&property_type=${c.value}`),
    ]),
    entry("/companies"),
    entry("/pricing"),
  ];

  try {
    const [properties, agents] = await Promise.all([
      fetchAll((page) => fetchProperties({ page, page_size: 100, ordering: "newest" })),
      fetchAll((page) => fetchAgents({ page })),
    ]);
    // Зартай дүүргүүд л: хоосон жагсаалтын хуудас индексэд хэрэггүй
    const districts = new Set(
      properties
        .filter((p) => p.property_type !== "land" && p.listing_type === "sell")
        .map((p) => p.district)
        .filter((d) => formatDistrict(d) !== d),
    );
    const listings = new Map(
      properties.map((p) => [p.id, entry(propertyPath(p), p.updated_at || p.created_at)]),
    );
    return [
      ...pages,
      ...[...districts].map((d) => entry(`/properties?district=${d}`)),
      ...agents.map((a) =>
        entry(a.agent_type === "organization" ? `/companies/${a.id}` : `/agents/${a.id}`),
      ),
      ...listings.values(),
    ];
  } catch (error) {
    // Build үед API унасан ч build зогсохгүй. Дараа нь алдаа гарвал throw хийж,
    // өмнөх бүрэн sitemap-ийг хэвээр үлдээнэ.
    if (process.env.NEXT_PHASE === "phase-production-build") return pages;
    throw error;
  }
}
