import type { Metadata } from "next";

import { showsRoomCount } from "@/lib/category-specs";
import { formatArea, formatDistrict, formatFloor, formatPriceShort } from "@/lib/format";
import { getMainSiteUrl } from "@/lib/portals";
import { categoryLabel } from "@/lib/property-categories";
import { propertyPath } from "@/lib/propertyUrl";
import type { Agent, Property } from "@/types";

export const SITE_NAME = "EasyPro";
export const SITE_TITLE = "EasyPro — Үл хөдлөх хөрөнгийн зар, худалдаа, түрээс";
export const SITE_DESCRIPTION =
  "Орон сууц, хаус, газар, оффис, үйлчилгээний талбай худалдах, түрээслэх зар. Байршил, үнэ, талбайгаар хайж, агент болон эзэнтэй нь шууд холбогдоорой.";

const DEFAULT_IMAGE = { url: "/og.png", width: 1200, height: 630, alt: SITE_TITLE };

/** Зургийг next/image-ээр дамжуулах боломжтой хостууд (next.config.ts-тэй ижил). */
const OPTIMIZABLE_HOSTS = new Set([
  "images.unsplash.com",
  "shopo.sgp1.cdn.digitaloceanspaces.com",
  "shopo.sgp1.digitaloceanspaces.com",
]);

/**
 * Хуваалцах зураг: эх зураг хэдэн MB байж болох ба зарим апп WebP уншдаггүй.
 * next/image нь 1200px болгож багасгаад, WebP-г JPEG болгож өгнө.
 */
export function shareImageUrl(src?: string | null): string | null {
  if (!src) return null;
  let url: URL;
  try {
    url = new URL(src);
  } catch {
    return null;
  }
  if (!OPTIMIZABLE_HOSTS.has(url.hostname)) return url.toString();
  return getMainSiteUrl(`/_next/image?url=${encodeURIComponent(src)}&w=1200&q=75`);
}

/** Мөр таслалтыг арилгаж, үгийн заагаар таслана. */
export function truncate(text: string, max = 160) {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  const space = cut.lastIndexOf(" ");
  return `${cut.slice(0, space > max / 2 ? space : cut.length).trimEnd()}…`;
}

interface PageMetaInput {
  title: string;
  description: string;
  /** Canonical зам, жишээ нь /properties?property_type=house */
  path: string;
  image?: string | null;
  imageAlt?: string;
  type?: "website" | "article" | "profile";
  index?: boolean;
  /** true үед гарчигт « | EasyPro» залгахгүй */
  absoluteTitle?: boolean;
}

/**
 * Нэг хуудасны title, description, canonical, Open Graph, Twitter бүгд.
 * Next.js `openGraph`-ыг эцэг layout-тай нэгтгэдэггүй тул хуудас бүр бүтнээр өгнө.
 */
export function pageMetadata({
  title,
  description,
  path,
  image,
  imageAlt,
  type = "website",
  index = true,
  absoluteTitle = false,
}: PageMetaInput): Metadata {
  const images = image ? [{ url: image, alt: imageAlt || title }] : [DEFAULT_IMAGE];
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: path },
    openGraph: { type, siteName: SITE_NAME, locale: "mn_MN", url: path, title, description, images },
    twitter: { card: "summary_large_image", title, description, images },
    ...(index ? {} : { robots: { index: false, follow: true } }),
  };
}

function priceLabel(property: Property) {
  if (!(Number(property.price) > 0)) return null;
  const price = formatPriceShort(property.price);
  return property.listing_type === "rent" && !price.endsWith("/сар") ? `${price}/сар` : price;
}

/** Хаяг нь ихэвчлэн дүүргээрээ эхэлдэг тул давхардуулахгүй. */
function locationLabel(property: Property) {
  const district = formatDistrict(property.district);
  const address = property.official_address;
  if (!district || address?.includes(district)) return address;
  return address ? `${district}, ${address}` : district;
}

export function propertyMetadata(property: Property): Metadata {
  const price = priceLabel(property);
  const floor = property.property_type === "land"
    ? null
    : formatFloor(property.floor, property.total_floor);
  const facts = [
    property.listing_type_display,
    categoryLabel(property.property_type, property.property_type_display),
    showsRoomCount(property.property_type) && property.room_count
      ? `${property.room_count} өрөө`
      : null,
    Number(property.area_m2) > 0 ? formatArea(property.area_m2) : null,
    floor ? `${floor} давхар` : null,
    locationLabel(property),
  ].filter(Boolean);
  const description = [facts.join(" · "), property.description].filter(Boolean).join(". ");

  return pageMetadata({
    title: price ? `${property.title} — ${price}` : property.title,
    description: truncate(description, 200),
    path: propertyPath(property),
    image: shareImageUrl(property.images?.[0] || property.thumbnail_url),
    imageAlt: property.title,
    type: "article",
  });
}

/* ---------- JSON-LD (schema.org) ---------- */

type JsonLd = Record<string, unknown>;

export function breadcrumbJsonLd(items: { name: string; path: string }[]): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: getMainSiteUrl(item.path),
    })),
  };
}

export function siteJsonLd(): JsonLd {
  const url = getMainSiteUrl("/");
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${url}#organization`,
        name: SITE_NAME,
        url,
        logo: getMainSiteUrl("/logo-mark.png"),
      },
      {
        "@type": "WebSite",
        "@id": `${url}#website`,
        name: SITE_NAME,
        url,
        inLanguage: "mn",
        publisher: { "@id": `${url}#organization` },
      },
    ],
  };
}

export function propertyJsonLd(property: Property): JsonLd {
  const url = getMainSiteUrl(propertyPath(property));
  const lat = Number(property.latitude);
  const lng = Number(property.longitude);
  const seller = property.agent_detail;
  return {
    "@context": "https://schema.org",
    "@type": "RealEstateListing",
    "@id": url,
    url,
    name: property.title,
    description: property.description ? truncate(property.description, 500) : undefined,
    datePosted: property.created_at,
    inLanguage: "mn",
    image: property.images?.length ? property.images.slice(0, 10) : undefined,
    offers: Number(property.price) > 0
      ? {
          "@type": "Offer",
          price: Number(property.price),
          priceCurrency: "MNT",
          availability: "https://schema.org/InStock",
          businessFunction:
            property.listing_type === "rent"
              ? "http://purl.org/goodrelations/v1#LeaseOut"
              : "http://purl.org/goodrelations/v1#Sell",
          ...(seller
            ? { offeredBy: { "@type": "RealEstateAgent", name: seller.display_label } }
            : {}),
        }
      : undefined,
    contentLocation: {
      "@type": "Place",
      address: {
        "@type": "PostalAddress",
        streetAddress: property.official_address,
        addressLocality: formatDistrict(property.district),
        addressCountry: "MN",
      },
      ...(lat && lng
        ? { geo: { "@type": "GeoCoordinates", latitude: lat, longitude: lng } }
        : {}),
    },
  };
}

export function agentJsonLd(agent: Agent, path: string, name: string): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "RealEstateAgent",
    "@id": getMainSiteUrl(path),
    url: getMainSiteUrl(path),
    name,
    description: agent.bio ? truncate(agent.bio, 500) : undefined,
    image: agent.avatar_url || undefined,
    telephone: agent.phone || undefined,
    address: agent.address || undefined,
  };
}
