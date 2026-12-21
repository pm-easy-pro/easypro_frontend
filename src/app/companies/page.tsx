import Link from "next/link";
import { Building2, ChevronRight, MapPin, Search, ShieldCheck, Users } from "lucide-react";

import { companyHref, ProfileAvatar } from "@/components/profile/ProfileParts";
import { fetchAgent, fetchAgents, fetchProperties } from "@/lib/api";
import { pageMetadata } from "@/lib/seo";
import type { Agent } from "@/types";

export const dynamic = "force-dynamic";

export const metadata = pageMetadata({
  title: "Үл хөдлөхийн компаниуд",
  description: "EasyPro дээрх үл хөдлөх хөрөнгийн брокер компаниуд, тэдний зар болон агентууд.",
  path: "/companies",
});

interface PageProps {
  searchParams: Promise<{ q?: string }>;
}

type CompanyRow = Agent & { listingTotal: number };

async function activeCount(agentId: number) {
  try {
    return (await fetchProperties({ agent: String(agentId), page_size: 1 })).count;
  } catch {
    return 0;
  }
}

async function loadCompanies(q?: string): Promise<CompanyRow[]> {
  try {
    const list = await fetchAgents({ agent_type: "organization", search: q || undefined });
    // Жагсаалтын API тоо өгдөггүй тул дэлгэрэнгүйг нь авч, компани + гишүүн
    // агентуудын идэвхтэй зарыг (профайл хуудастай ижил) тоолно.
    return await Promise.all(
      list.results.map(async (c) => {
        const detail = await fetchAgent(c.id).catch(() => c);
        const ids = [detail.id, ...(detail.member_agents || []).map((m) => m.id)];
        const counts = await Promise.all(ids.map(activeCount));
        return { ...detail, listingTotal: counts.reduce((a, b) => a + b, 0) };
      }),
    );
  } catch {
    return [];
  }
}

function CompanyCard({ company }: { company: CompanyRow }) {
  const name = company.company_name || company.display_label;
  const members = company.member_agents?.length ?? company.member_count ?? 0;
  return (
    <Link
      href={companyHref(company.id)}
      className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white transition hover:-translate-y-0.5 hover:border-[#183E95]/30 hover:shadow-lg"
    >
      <div className="h-16 bg-gradient-to-br from-[#183E95] via-[#1f4fb8] to-[#3b6fd8]" />
      <div className="flex flex-1 flex-col px-5 pb-5">
        <ProfileAvatar
          src={company.avatar_url}
          name={name}
          isOrg
          className="-mt-8 h-16 w-16 rounded-2xl border-4 border-white bg-white shadow-md"
        />
        <div className="mt-3 flex items-center gap-1.5">
          <h2 className="truncate text-lg font-bold text-slate-900 group-hover:text-[#183E95]">{name}</h2>
          {company.is_verified ? (
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" aria-label="Баталгаажсан" />
          ) : null}
        </div>
        {company.bio ? (
          <p className="mt-1 line-clamp-2 text-sm text-slate-600">{company.bio}</p>
        ) : null}
        {company.address ? (
          <p className="mt-2 flex items-center gap-1.5 truncate text-xs text-slate-500">
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{company.address}</span>
          </p>
        ) : null}
        <div className="mt-auto flex items-center gap-4 border-t border-slate-100 pt-4 text-sm">
          <span className="inline-flex items-center gap-1.5 text-slate-700">
            <Building2 className="h-4 w-4 text-[#183E95]" />
            <b className="tabular-nums">{company.listingTotal}</b> зар
          </span>
          <span className="inline-flex items-center gap-1.5 text-slate-700">
            <Users className="h-4 w-4 text-[#183E95]" />
            <b className="tabular-nums">{members}</b> агент
          </span>
          <ChevronRight className="ml-auto h-4 w-4 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-[#183E95]" />
        </div>
      </div>
    </Link>
  );
}

export default async function CompaniesPage({ searchParams }: PageProps) {
  const { q } = await searchParams;
  const companies = await loadCompanies(q);

  return (
    <div className="min-h-[60vh] bg-[#f4f6f9] pb-16">
      <div className="mx-auto max-w-7xl px-4 pt-8 md:px-6 md:pt-10">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 md:text-3xl">Үл хөдлөхийн компаниуд</h1>
            <p className="mt-1 text-slate-500">
              Итгэлтэй брокер компаниудын зар, агентуудтай нэг дороос танилц.
            </p>
          </div>
          <form action="/companies" className="relative w-full md:w-80">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              name="q"
              defaultValue={q}
              placeholder="Компанийн нэрээр хайх"
              className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm outline-none focus:border-[#183E95]"
            />
          </form>
        </div>

        {companies.length ? (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {companies.map((c) => (
              <CompanyCard key={c.id} company={c} />
            ))}
          </div>
        ) : (
          <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
            <Building2 className="mx-auto h-10 w-10 text-slate-300" />
            <p className="mt-3 font-semibold text-slate-700">
              {q ? `"${q}" нэртэй компани олдсонгүй` : "Одоогоор компани бүртгэгдээгүй байна"}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
