"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import { isCategoryFilterParam } from "@/lib/category-filters";
import { parseCatalogFilters, type CatalogMode } from "@/lib/catalog";
import type { PropertyFilters } from "@/types";

interface UsePropertyFiltersOptions {
  basePath?: string;
  catalog?: CatalogMode;
}

export function usePropertyFilters(options: UsePropertyFiltersOptions = {}) {
  const { basePath = "/properties", catalog = "real_estate" } = options;
  const router = useRouter();
  const searchParams = useSearchParams();

  const filters = useMemo<PropertyFilters>(
    () => parseCatalogFilters(searchParams.entries(), catalog),
    [searchParams, catalog],
  );

  const [selectedLocations, setSelectedLocations] = useState<string[]>([]);

  useEffect(() => {
    const loc = searchParams.get("locations");
    setSelectedLocations(loc ? loc.split(",").filter(Boolean) : []);
  }, [searchParams]);

  const setFilters = useCallback(
    (next: Partial<PropertyFilters>, replace = false) => {
      const base: PropertyFilters = replace ? {} : { ...filters };
      // Ангилал солигдоход өмнөх ангиллын тусгай шүүлтүүрийг арилгана.
      if ("property_type" in next && next.property_type !== filters.property_type) {
        Object.keys(base).forEach((key) => {
          if (isCategoryFilterParam(key)) delete base[key];
        });
      }
      const merged = { ...base, ...next };
      if (catalog === "land") {
        merged.property_type = "land";
        if (merged.listing_type && merged.listing_type !== "sell") {
          merged.listing_type = "sell";
        }
      } else if (merged.property_type === "land") {
        delete merged.property_type;
      }
      Object.keys(merged).forEach((key) => {
        const val = merged[key as keyof PropertyFilters];
        if (val === undefined || val === "" || val === null) {
          delete merged[key as keyof PropertyFilters];
        }
      });
      const params = new URLSearchParams();
      Object.entries(merged).forEach(([k, v]) => {
        if (v !== undefined && v !== "") params.set(k, String(v));
      });
      router.push(`${basePath}?${params.toString()}`);
    },
    [filters, router, basePath, catalog],
  );

  const resetFilters = useCallback(() => {
    setSelectedLocations([]);
    if (catalog === "land") {
      router.push(`${basePath}?property_type=land`);
      return;
    }
    const listing = filters.listing_type;
    router.push(listing ? `${basePath}?listing_type=${listing}` : basePath);
  }, [filters.listing_type, router, basePath, catalog]);

  const applyLocations = useCallback(
    (locations: string[]) => {
      setSelectedLocations(locations);
      setFilters({
        locations: locations.length ? locations.join(",") : undefined,
        page: undefined,
      });
    },
    [setFilters],
  );

  return {
    filters,
    selectedLocations,
    setFilters,
    resetFilters,
    applyLocations,
    setSelectedLocations,
    catalog,
    basePath,
  };
}
