import { Suspense } from "react";
import { headers } from "next/headers";

import { PropertiesPage } from "@/components/pages/PropertiesPage";
import { fetchFilterOptions, fetchProperties } from "@/lib/api";
import {
  catalogQuery,
  catalogQueryKey,
  describeCatalog,
  parseCatalogFilters,
  searchParamEntries,
  type CatalogInitialData,
  type CatalogMode,
  type RouteSearchParams,
} from "@/lib/catalog";

/**
 * Анхны ачаалалд зарын жагсаалтыг HTML-д нь хамт өгнө (хайлтын робот JS-гүй уншина).
 * Хуудас доторх шүүлтүүр солиход (sec-fetch-dest: empty) client өөрөө татна.
 */
async function loadInitialData(
  params: RouteSearchParams,
  catalog: CatalogMode,
): Promise<CatalogInitialData | undefined> {
  if ((await headers()).get("sec-fetch-dest") === "empty") return undefined;
  const query = catalogQuery(parseCatalogFilters(searchParamEntries(params), catalog), catalog);
  try {
    const [list, options] = await Promise.all([fetchProperties(query), fetchFilterOptions()]);
    return { key: catalogQueryKey(query), list, options };
  } catch {
    return undefined; // client дахин оролдоно
  }
}

export async function CatalogRoute({
  searchParams,
  catalog,
}: {
  searchParams: Promise<RouteSearchParams>;
  catalog: CatalogMode;
}) {
  const params = await searchParams;
  const initialData = await loadInitialData(params, catalog);
  return (
    <>
      <h1 className="sr-only">{describeCatalog(params, catalog).title}</h1>
      <Suspense fallback={<div className="p-8 text-center">Ачааллаж байна...</div>}>
        <PropertiesPage catalog={catalog} initialData={initialData} />
      </Suspense>
    </>
  );
}
