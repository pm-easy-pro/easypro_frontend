import type { CSSProperties } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import { CategoryIcon } from "@/components/icons/CategoryIcon";
import { displayCategories } from "@/lib/property-categories";
import type { FilterOption } from "@/types";

interface HomeCategoryGridProps {
  propertyTypes: FilterOption[];
}

/** Ангилал бүрийн өнгө (accent), зөөлөн дэвсгэр (tint), богино тайлбар. */
const CATEGORY_THEME: Record<string, { accent: string; tint: string; hint: string }> = {
  land: { accent: "#2F9E62", tint: "#E4F5EC", hint: "Газар, хашаа" },
  apartment: { accent: "#183E95", tint: "#E3EAF9", hint: "Шинэ, хуучин байр" },
  house: { accent: "#D9890F", tint: "#FCF0DA", hint: "Амины орон сууц" },
  commercial: { accent: "#D9504F", tint: "#FCE7E6", hint: "Худалдаа, үйлчилгээ" },
  object: { accent: "#6A4CD0", tint: "#EEE9FB", hint: "Үйлдвэр, агуулах" },
  office: { accent: "#1684A7", tint: "#E0F2F8", hint: "Ажлын байр" },
};

const FALLBACK_THEME = { accent: "#183E95", tint: "#E3EAF9", hint: "Зар үзэх" };

export function HomeCategoryGrid({ propertyTypes }: HomeCategoryGridProps) {
  const types = displayCategories(propertyTypes);

  return (
    <section className="mx-auto max-w-[1600px] px-4 pt-4 md:px-6 md:pt-6">
      <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-6 sm:gap-3 lg:gap-4">
        {types.map((type) => {
          const href =
            type.value === "land" ? "/land" : `/properties?property_type=${type.value}`;
          const theme = CATEGORY_THEME[type.value] ?? FALLBACK_THEME;
          const style = {
            "--accent": theme.accent,
            "--tint": theme.tint,
          } as CSSProperties;

          return (
            <Link
              key={type.value}
              href={href}
              style={style}
              className="group relative isolate flex flex-col items-center overflow-hidden rounded-2xl bg-white px-2 pb-3 pt-3.5 text-center shadow-[0_1px_2px_rgba(15,23,42,0.05),0_4px_14px_-6px_rgba(15,23,42,0.10)] ring-1 ring-slate-200/70 transition duration-300 ease-out hover:-translate-y-1 hover:shadow-[0_18px_36px_-16px_color-mix(in_srgb,var(--accent)_55%,transparent)] hover:ring-[color-mix(in_srgb,var(--accent)_35%,transparent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] sm:pb-4 sm:pt-5"
            >
              {/* Зөөлөн өнгөт дэвсгэр */}
              <span
                aria-hidden
                className="absolute inset-0 -z-10 bg-[linear-gradient(160deg,var(--tint)_0%,color-mix(in_srgb,var(--tint)_35%,white)_55%,white_100%)] opacity-70 transition-opacity duration-300 group-hover:opacity-100"
              />
              {/* Чимэглэлийн дугуй */}
              <span
                aria-hidden
                className="absolute -right-8 -top-8 -z-10 h-24 w-24 rounded-full bg-[var(--tint)] transition-transform duration-500 ease-out group-hover:scale-[1.7]"
              />
              <span
                aria-hidden
                className="absolute -bottom-10 -left-10 -z-10 h-20 w-20 rounded-full border-[10px] border-[color-mix(in_srgb,var(--accent)_8%,transparent)]"
              />

              {/* Hover үед гарах сум */}
              <span
                aria-hidden
                className="absolute right-2 top-2 hidden h-6 w-6 translate-y-1 items-center justify-center rounded-full bg-[var(--accent)] text-white opacity-0 shadow-sm transition duration-300 group-hover:translate-y-0 group-hover:opacity-100 sm:flex"
              >
                <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2.5} />
              </span>

              {/* Icon — цагаан тавцан дээр */}
              <span className="relative mb-2 flex h-14 w-14 items-center justify-center rounded-2xl bg-white shadow-[0_6px_16px_-8px_color-mix(in_srgb,var(--accent)_60%,transparent)] ring-1 ring-[color-mix(in_srgb,var(--accent)_12%,transparent)] transition duration-300 group-hover:-rotate-3 group-hover:scale-105 sm:mb-3 sm:h-[72px] sm:w-[72px] lg:h-20 lg:w-20">
                <CategoryIcon value={type.value} className="h-11 w-11 sm:h-14 sm:w-14 lg:h-16 lg:w-16" />
              </span>

              <span className="text-[13px] font-bold leading-tight text-slate-800 transition-colors group-hover:text-[var(--accent)] sm:text-sm lg:text-[15px]">
                {type.label}
              </span>
              <span className="mt-1 hidden text-[11px] font-medium leading-tight text-slate-500 md:block lg:text-xs">
                {theme.hint}
              </span>

              {/* Доод accent зураас */}
              <span
                aria-hidden
                className="absolute bottom-0 left-1/2 h-[3px] w-0 -translate-x-1/2 rounded-t-full bg-[var(--accent)] transition-all duration-300 group-hover:w-2/5"
              />
            </Link>
          );
        })}
      </div>
    </section>
  );
}
