import Link from "next/link";

import { CategoryIcon } from "@/components/icons/CategoryIcon";
import { displayCategories } from "@/lib/property-categories";
import type { FilterOption } from "@/types";

interface HomeCategoryGridProps {
  propertyTypes: FilterOption[];
}

export function HomeCategoryGrid({ propertyTypes }: HomeCategoryGridProps) {
  const types = displayCategories(propertyTypes);

  return (
    <section className="mx-auto max-w-[1600px] px-4 pt-4 md:px-6 md:pt-5">
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-6 sm:gap-3">
        {types.map((type) => {
          const href =
            type.value === "land" ? "/land" : `/properties?property_type=${type.value}`;
          return (
            <Link
              key={type.value}
              href={href}
              className="group flex flex-col items-center gap-1 rounded-xl bg-white px-2 py-2 text-center shadow-sm ring-1 ring-slate-200/80 transition hover:-translate-y-0.5 hover:shadow-md hover:ring-[#183E95]/25"
            >
              <span className="relative block h-14 w-14 sm:h-16 sm:w-16">
                <CategoryIcon
                  value={type.value}
                  className="h-full w-full transition duration-200 group-hover:scale-105"
                />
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
