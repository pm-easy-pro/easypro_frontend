import { CatalogRoute } from "@/components/pages/CatalogRoute";
import { catalogMetadata, type RouteSearchParams } from "@/lib/catalog";

interface PageProps {
  searchParams: Promise<RouteSearchParams>;
}

export async function generateMetadata({ searchParams }: PageProps) {
  return catalogMetadata(await searchParams, "real_estate");
}

export default function PropertiesRoute({ searchParams }: PageProps) {
  return <CatalogRoute searchParams={searchParams} catalog="real_estate" />;
}
