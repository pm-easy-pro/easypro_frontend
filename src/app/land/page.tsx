import { CatalogRoute } from "@/components/pages/CatalogRoute";
import { catalogMetadata, type RouteSearchParams } from "@/lib/catalog";

interface PageProps {
  searchParams: Promise<RouteSearchParams>;
}

export async function generateMetadata({ searchParams }: PageProps) {
  return catalogMetadata(await searchParams, "land");
}

export default function LandRoute({ searchParams }: PageProps) {
  return <CatalogRoute searchParams={searchParams} catalog="land" />;
}
