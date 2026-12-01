import Image from "next/image";
import Link from "next/link";

import type { FilterOption } from "@/types";

const CATEGORY_IMAGES: Record<string, string> = {
  apartment: "/categories/apartment.png",
  house: "/categories/house.png",
  office: "/categories/office.png",
  commercial: "/categories/commercial.png",
  land: "/categories/land.png",
};

const FALLBACK_TYPES: FilterOption[] = [
  { value: "apartment", label: "Орон сууц" },
  { value: "house", label: "Гэр" },
  { value: "office", label: "Оффис" },
  { value: "commercial", label: "Үйлчилгээний байр" },
  { value: "land", label: "Газар" },
];

const ORDER = FALLBACK_TYPES.map((type) => type.value);

interface HomeCategoryGridProps {
  propertyTypes: FilterOption[];
}

export function HomeCategoryGrid({ propertyTypes }: HomeCategoryGridProps) {
  const source = propertyTypes.length > 0 ? propertyTypes : FALLBACK_TYPES;
  const types = [...source].sort((a, b) => {
    const ai = ORDER.indexOf(a.value);
    const bi = ORDER.indexOf(b.value);
    return (ai === -1 ? ORDER.length : ai) - (bi === -1 ? ORDER.length : bi);
  });

  return (
    <section className="mx-auto max-w-[1600px] px-4 pt-4 md:px-6 md:pt-5">
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 sm:gap-3">
        {types.map((type) => {
          const href =
            type.value === "land" ? "/land" : `/properties?property_type=${type.value}`;
          const image = CATEGORY_IMAGES[type.value];
          return (
            <Link
              key={type.value}
              href={href}
              className="group flex flex-col items-center gap-1 rounded-xl bg-white px-2 py-2 text-center shadow-sm ring-1 ring-slate-200/80 transition hover:-translate-y-0.5 hover:shadow-md hover:ring-[#183E95]/25"
            >
              <span className="relative block h-14 w-14 sm:h-16 sm:w-16">
                {image ? (
                  <Image
                    src={image}
                    alt=""
                    fill
                    className="object-contain"
                    sizes="64px"
                  />
                ) : null}
              </span>
              <span className="text-xs font-semibold leading-tight text-slate-800 group-hover:text-[#183E95] sm:text-sm">
                {type.label}
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
