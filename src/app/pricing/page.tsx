import Link from "next/link";
import { Check, Rocket, Star } from "lucide-react";

import { SiteFooter } from "@/components/layout/SiteFooter";
import { fetchPromotionProducts, fetchSubscriptionPackages } from "@/lib/api";
import { formatMnt, PLAN_COMPARE_ROWS, PROMOTION_META } from "@/lib/pricing";
import { pageMetadata } from "@/lib/seo";
import type { PromotionProduct, SubscriptionPackage } from "@/types";

export const dynamic = "force-dynamic";

export const metadata = pageMetadata({
  title: "Үнэ, багц",
  description: "EasyPro агент, агентлагийн багц болон зар сурталчилгааны үнэ. Зар оруулах үнэгүй.",
  path: "/pricing",
});

export default async function PricingPage() {
  let packages: SubscriptionPackage[] = [];
  let products: PromotionProduct[] = [];
  try {
    [packages, products] = await Promise.all([
      fetchSubscriptionPackages(),
      fetchPromotionProducts(),
    ]);
  } catch {
    // API холбогдохгүй бол хоосон харуулна
  }
  const agentPlans = packages.filter((p) => p.target_type === "individual");
  const agencyPlans = packages.filter((p) => p.target_type === "organization");

  return (
    <div className="bg-[#f4f6f9]">
      <div className="mx-auto max-w-[1200px] px-4 py-10 md:px-6 md:py-14">
        <header className="mb-8 text-center">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 md:text-4xl">Үнэ, багц</h1>
          <p className="mx-auto mt-2 max-w-xl text-slate-500">
            Зар оруулах үнэгүй. Илүү олон зар, илүү их хандалт хэрэгтэй бол багц эсвэл сурталчилгаа сонгоорой.
          </p>
        </header>

        {agentPlans.length > 0 ? (
          <section className="mb-12">
            <h2 className="mb-4 text-xl font-bold text-slate-900">Агентын багц</h2>
            <div className="overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-slate-200/70">
              <table className="w-full min-w-[720px] text-sm">
                <thead>
                  <tr className="border-b border-slate-100">
                    <th className="px-4 py-4 text-left font-semibold text-slate-500">Үзүүлэлт</th>
                    {agentPlans.map((p) => (
                      <th
                        key={p.id}
                        className={`px-4 py-4 text-right text-base font-bold ${
                          p.is_popular ? "text-[#183E95]" : "text-slate-900"
                        }`}
                      >
                        {p.name}
                        {p.is_popular ? (
                          <Star className="ml-1 inline h-4 w-4 fill-amber-400 text-amber-400" />
                        ) : null}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="px-4 py-3 font-semibold">Сарын үнэ</td>
                    {agentPlans.map((p) => (
                      <td key={p.id} className="px-4 py-3 text-right text-base font-bold tabular-nums">
                        {formatMnt(p.price)}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-semibold">Жилээр (2 сар үнэгүй)</td>
                    {agentPlans.map((p) => (
                      <td key={p.id} className="px-4 py-3 text-right tabular-nums">
                        {formatMnt(p.price_yearly)}
                      </td>
                    ))}
                  </tr>
                  {PLAN_COMPARE_ROWS.map((row) => (
                    <tr key={row.label}>
                      <td className="px-4 py-3 text-slate-600">{row.label}</td>
                      {agentPlans.map((p) => (
                        <td key={p.id} className="px-4 py-3 text-right">
                          {row.value(p)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-4 text-center">
              <Link
                href="/portal/agent/subscription"
                className="inline-flex items-center gap-2 rounded-xl bg-[#183E95] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#14337c]"
              >
                Багц сонгох
              </Link>
            </div>
          </section>
        ) : null}

        {products.length > 0 ? (
          <section className="mb-12">
            <h2 className="mb-1 text-xl font-bold text-slate-900">Нэг удаагийн зар сурталчилгаа</h2>
            <p className="mb-4 text-sm text-slate-500">
              Багцгүй эзэн ч зараа сурталчилж болно. Энгийн зар (30 хоног) үнэгүй.
            </p>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {products.map((p) => {
                const meta = PROMOTION_META[p.kind];
                return (
                  <div key={p.id} className="flex flex-col rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200/70">
                    <span className={`w-fit rounded-md px-2 py-0.5 text-xs font-semibold ${meta?.tone ?? ""}`}>
                      {p.quantity > 1 ? `×${p.quantity}` : meta?.label}
                    </span>
                    <p className="mt-2 font-semibold text-slate-900">{p.name}</p>
                    <p className="mt-1 flex-1 text-sm text-slate-500">{p.description}</p>
                    <p className="mt-3 text-lg font-bold tabular-nums text-[#183E95]">{formatMnt(p.price)}</p>
                  </div>
                );
              })}
            </div>
            <p className="mt-3 flex items-center gap-1.5 text-sm text-slate-500">
              <Rocket className="h-4 w-4" /> «Миний зарууд» хэсгээс зар бүрийн «Сурталчлах» товчоор захиална.
            </p>
          </section>
        ) : null}

        {agencyPlans.length > 0 ? (
          <section className="mb-4">
            <h2 className="mb-4 text-xl font-bold text-slate-900">Агентлаг, байгууллага</h2>
            <div className="grid gap-4 md:grid-cols-2">
              {agencyPlans.map((p) => (
                <div key={p.id} className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200/70">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="text-lg font-bold text-slate-900">{p.name}</p>
                    <p className="text-lg font-bold tabular-nums text-[#183E95]">
                      {formatMnt(p.price)}
                      <span className="text-sm font-normal text-slate-500"> / сар</span>
                    </p>
                  </div>
                  <ul className="mt-3 space-y-1.5">
                    {p.features.map((f) => (
                      <li key={f} className="flex items-start gap-2 text-sm text-slate-600">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                        {f}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        ) : null}
      </div>
      <SiteFooter />
    </div>
  );
}
