import type { PromotionKind, SubscriptionPackage } from "@/types";

export const formatMnt = (value: string | number | null | undefined) =>
  value === null || value === undefined || value === ""
    ? "—"
    : `${Number(value).toLocaleString("en-US")}₮`;

export const PROFILE_LEVEL_LABEL: Record<string, string> = {
  basic: "Энгийн",
  verified: "Баталгаажсан агент",
  brand: "Баталгаажсан + брэнд",
};

export const CRM_LEVEL_LABEL: Record<string, string> = {
  none: "—",
  views: "Үзэлт",
  leads: "Лид, хандалт, дуудлага",
  market: "+ Зах зээлийн тайлан",
};

export const PROMOTION_META: Record<
  PromotionKind,
  { label: string; hint: string; tone: string }
> = {
  bump: {
    label: "Сэргээх",
    hint: "Зар жагсаалтын эхэнд дахин гарна",
    tone: "bg-sky-50 text-sky-700",
  },
  urgent: {
    label: "Яаралтай",
    hint: "«Яаралтай» улаан шошго 7 хоног",
    tone: "bg-red-50 text-red-700",
  },
  featured: {
    label: "Онцгой",
    hint: "Ангиллын дээд хэсэгт 7 хоног",
    tone: "bg-amber-50 text-amber-700",
  },
  vip: {
    label: "VIP",
    hint: "Нүүр хуудасны carousel + Онцгой, 7 хоног",
    tone: "bg-indigo-50 text-indigo-700",
  },
};

/** Үнийн харьцуулах хүснэгтийн мөрүүд (үнийн саналын 1-р хүснэгт) */
export const PLAN_COMPARE_ROWS: {
  label: string;
  value: (p: SubscriptionPackage) => string;
}[] = [
  { label: "Идэвхтэй зар", value: (p) => p.max_listings.toLocaleString("en-US") },
  { label: "Зарны хугацаа", value: (p) => `${p.listing_duration_days} хоног` },
  {
    label: "Зураг / зар",
    value: (p) => `${p.max_images}${p.allow_video ? " + видео, 360°" : ""}`,
  },
  { label: "Сэргээх (Bump)", value: (p) => (p.bump_credits ? `${p.bump_credits}/сар` : "—") },
  {
    label: "Онцгой зар (7 хоног)",
    value: (p) =>
      p.featured_credits
        ? `${p.featured_credits}/сар${p.vip_credits ? ` + ${p.vip_credits} VIP` : ""}`
        : "—",
  },
  { label: "Профайл хуудас", value: (p) => PROFILE_LEVEL_LABEL[p.profile_level] ?? "—" },
  { label: "Лидийн CRM, статистик", value: (p) => CRM_LEVEL_LABEL[p.crm_level] ?? "—" },
  { label: "Хэрэглэгч (Seat)", value: (p) => String(p.seats) },
];

export function promoActiveUntil(value?: string | null) {
  if (!value) return null;
  const d = new Date(value);
  return d.getTime() > Date.now() ? d : null;
}
