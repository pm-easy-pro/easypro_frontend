"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { ArrowRight } from "lucide-react";

import { CategoryIcon } from "@/components/icons/CategoryIcon";
import { EasyProLogoMark } from "@/components/layout/EasyProLogoMark";
import { AuthLoadingScreen } from "@/hooks/useRequireAuth";
import { PROPERTY_CATEGORIES } from "@/lib/property-categories";
import { useAuth } from "@/providers/AuthProvider";

const CATEGORY_HINTS: Record<string, string> = {
  land: "Эрх, талбай, зориулалт",
  apartment: "Өрөө, давхар, засвар",
  house: "Байшин, газар, дэд бүтэц",
  commercial: "Дэлгүүр, кафе, үйлчилгээ",
  object: "Агуулах, үйлдвэр, барилга",
  office: "Ангилал, багтаамж, зардал",
};

export default function PostChooserPage() {
  const router = useRouter();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace(`/login?next=${encodeURIComponent("/post")}`);
    }
  }, [loading, user, router]);

  if (loading || !user) {
    return <AuthLoadingScreen />;
  }

  return (
    <div className="flex min-h-[70vh] items-center justify-center bg-[#f4f6f9] px-4 py-12">
      <div className="w-full max-w-2xl">
        <div className="mb-8 text-center">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <EasyProLogoMark className="h-10 w-10" />
            <span className="text-xl font-bold text-slate-900">EasyPro</span>
          </Link>
          <h1 className="mt-6 text-2xl font-bold tracking-tight text-slate-900 md:text-3xl">
            Ямар зар нэмэх вэ?
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Ангиллаа сонгоод үргэлжлүүлнэ үү
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
          {PROPERTY_CATEGORIES.map((cat) => (
            <Link
              key={cat.value}
              href={cat.value === "land" ? "/post-land" : `/post-property?type=${cat.value}`}
              className="group flex flex-col items-center rounded-2xl border border-slate-200/80 bg-white px-4 py-6 text-center shadow-sm transition hover:-translate-y-0.5 hover:border-[#183E95]/40 hover:shadow-md"
            >
              <CategoryIcon value={cat.value} className="h-14 w-14" />
              <span className="mt-3 text-base font-bold text-slate-900">{cat.label}</span>
              <span className="mt-1 text-xs leading-relaxed text-slate-500">
                {CATEGORY_HINTS[cat.value]}
              </span>
              <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-[#183E95] opacity-0 transition group-hover:opacity-100">
                Сонгох
                <ArrowRight className="h-4 w-4" />
              </span>
            </Link>
          ))}
        </div>

        <p className="mt-8 text-center">
          <Link href="/" className="text-sm text-slate-400 hover:text-[#183E95]">
            ← Нүүр рүү буцах
          </Link>
        </p>
      </div>
    </div>
  );
}
