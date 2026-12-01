"use client";

import Image from "next/image";
import Link from "next/link";
import { LayoutGrid } from "lucide-react";

import type { FilterOption } from "@/types";

const CATEGORY_IMAGES: Record<string, string> = {
  apartment: "/categories/apartment.png",
  house: "/categories/house.png",
  office: "/categories/office.png",
  commercial: "/categories/commercial.png",
  land: "/categories/land.png",
};

const SHORT_LABELS: Record<string, string> = {
  apartment: "Орон сууц",
  house: "Гэр",
  office: "Оффис",
  commercial: "Үйлчилгээ",
  land: "Газар",
};

const ORDER = ["apartment", "house", "office", "commercial", "land"];

const ICON: Record<"sm" | "md" | "lg", string> = {
  sm: "h-9 w-9",
  md: "h-14 w-14 sm:h-16 sm:w-16",
  lg: "h-16 w-16 sm:h-[4.75rem] sm:w-[4.75rem]",
};

const IMAGE_SIZES: Record<"sm" | "md" | "lg", string> = {
  sm: "36px",
  md: "64px",
  lg: "96px",
};

interface CategoryFilterProps {
  types: FilterOption[];
  value?: string;
  onChange?: (value: string | undefined) => void;
  hrefs?: Record<string, string>;
  showAll?: boolean;
  size?: "md" | "sm" | "lg";
  framed?: boolean;
}

export function CategoryFilter({
  types,
  value,
  onChange,
  hrefs,
  showAll = false,
  size = "md",
  framed = true,
}: CategoryFilterProps) {
  const sorted = [...types].sort((a, b) => {
    const ai = ORDER.indexOf(a.value);
    const bi = ORDER.indexOf(b.value);
    return (ai === -1 ? ORDER.length : ai) - (bi === -1 ? ORDER.length : bi);
  });

  const items = showAll ? [{ value: "", label: "Бүгд" }, ...sorted] : sorted;
  const compact = size === "sm";
  const columns =
    items.length >= 6 ? "sm:grid-cols-6" : items.length === 4 ? "sm:grid-cols-4" : "sm:grid-cols-5";

  return (
    <div
      className={
        compact
          ? "flex gap-1.5 overflow-x-auto pb-0.5"
          : `flex gap-1 overflow-x-auto sm:grid sm:overflow-visible ${columns} ${
              framed
                ? "rounded-2xl bg-white p-2 shadow-sm ring-1 ring-slate-200/80 sm:p-2.5"
                : "p-2 sm:p-2.5"
            }`
      }
      role="group"
      aria-label="Ангилал"
    >
      {items.map((type) => {
        const active = type.value ? value === type.value : !value;
        const label = SHORT_LABELS[type.value] || type.label;
        const image = CATEGORY_IMAGES[type.value];
        const className = [
          "group flex flex-col items-center justify-center rounded-xl px-1 py-1.5 text-center transition",
          compact ? "min-w-[4.5rem] shrink-0" : "w-[4.75rem] shrink-0 sm:w-auto sm:min-w-0 sm:py-2",
          "hover:bg-[#183E95]/5",
        ].join(" ");

        const body = (
          <>
            <span className={`relative block ${ICON[size]}`}>
              {image ? (
                <Image
                  src={image}
                  alt=""
                  fill
                  sizes={IMAGE_SIZES[size]}
                  className="object-contain transition duration-200 group-hover:scale-105"
                />
              ) : (
                <span className="flex h-full w-full items-center justify-center rounded-2xl bg-[#183E95]/10 text-[#183E95]">
                  <LayoutGrid
                    className={compact ? "h-4 w-4" : "h-6 w-6 sm:h-7 sm:w-7"}
                    strokeWidth={2.25}
                  />
                </span>
              )}
            </span>
            <span
              className={`mt-1.5 max-w-full border-b-2 pb-0.5 font-semibold leading-tight ${
                compact ? "text-[11px]" : "text-xs sm:text-sm"
              } ${
                active
                  ? "border-[#183E95] text-[#183E95]"
                  : "border-transparent text-slate-700 group-hover:text-[#183E95]"
              }`}
              title={type.label}
            >
              {label}
            </span>
          </>
        );

        if (hrefs && type.value && hrefs[type.value]) {
          return (
            <Link key={type.value || "all"} href={hrefs[type.value]} className={className}>
              {body}
            </Link>
          );
        }

        return (
          <button
            key={type.value || "all"}
            type="button"
            onClick={() => {
              if (!type.value || value === type.value) onChange?.(undefined);
              else onChange?.(type.value);
            }}
            className={className}
            aria-pressed={active}
          >
            {body}
          </button>
        );
      })}
    </div>
  );
}
