import type { Metadata } from "next";
import { cache } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ChevronRight, MapPin, ShieldCheck, Users } from "lucide-react";

import { CompanyProfileBody } from "@/components/profile/CompanyProfileBody";
import {
  CoverBand,
  dedupeProperties,
  HeroContactButtons,
  MobileContactBar,
  ProfileAvatar,
  Stat,
  uniquePhones,
} from "@/components/profile/ProfileParts";
import { JsonLd } from "@/components/seo/JsonLd";
import { fetchAgent, fetchProperties, orNullIfMissing } from "@/lib/api";
import { agentJsonLd, breadcrumbJsonLd, pageMetadata, shareImageUrl, truncate } from "@/lib/seo";
import type { Property } from "@/types";

interface PageProps {
  params: Promise<{ id: string }>;
}

export const dynamic = "force-dynamic";

/** Компанийн хуудсанд зарыг нь нэгтгэх гишүүн агентын дээд тоо */
const MAX_MEMBERS_MERGED = 24;

async function listingsFor(agentId: number): Promise<Property[]> {
  try {
    const res = await fetchProperties({
      agent: String(agentId),
      ordering: "newest",
      page_size: 100,
    });
    return res.results;
  } catch {
    return [];
  }
}

const loadCompany = cache((id: string) => orNullIfMissing(fetchAgent(id)));

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const company = await loadCompany(id);
  if (!company) return {};
  const name = company.company_name || company.display_label;
  return pageMetadata({
    title: `${name} — үл хөдлөхийн компани`,
    description: truncate(company.bio || `${name}: идэвхтэй зарууд, агентууд, холбоо барих мэдээлэл.`),
    path: `/companies/${company.id}`,
    image: shareImageUrl(company.avatar_url),
    imageAlt: name,
  });
}

export default async function CompanyProfilePage({ params }: PageProps) {
  const { id } = await params;
  const company = await loadCompany(id);
  if (!company) notFound();

  // Хувь агент бол агентын хуудас руу
  if (company.agent_type !== "organization") {
    redirect(`/agents/${company.id}`);
  }

  const members = company.member_agents || [];
  const lists = await Promise.all(
    [company.id, ...members.slice(0, MAX_MEMBERS_MERGED).map((m) => m.id)].map(listingsFor),
  );
  const properties = dedupeProperties(lists);

  const name = company.company_name || company.display_label;
  const phones = uniquePhones(company.phone, company.contact_phones);
  const primaryPhone = phones[0];
  const bio = company.bio?.trim();
  const tagline = bio ? bio.split(/(?<=[.!?])\s|\n/)[0] : "";
  const sinceYear = company.created_at ? new Date(company.created_at).getFullYear() : null;
  const sellCount = properties.filter((p) => p.listing_type === "sell").length;
  const rentCount = properties.filter((p) => p.listing_type === "rent").length;

  return (
    <div className="bg-[#f4f6f9] pb-24 lg:pb-16">
      <JsonLd data={agentJsonLd(company, `/companies/${company.id}`, name)} />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Компаниуд", path: "/companies" },
          { name, path: `/companies/${company.id}` },
        ])}
      />
      <div className="mx-auto max-w-7xl px-4 pt-6 md:px-6 md:pt-8">
        <nav className="mb-5 flex items-center gap-1.5 text-sm text-slate-500" aria-label="Breadcrumb">
          <Link href="/companies" className="transition hover:text-[#183E95]">
            Компаниуд
          </Link>
          <ChevronRight className="h-3.5 w-3.5 text-slate-300" />
          <span className="truncate font-medium text-slate-700">{name}</span>
        </nav>

        <section className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm">
          <CoverBand className="h-28 md:h-44" />
          <div className="px-5 pb-5 md:px-8 md:pb-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div className="flex flex-col gap-3 md:flex-row md:items-end md:gap-6">
                <ProfileAvatar
                  src={company.avatar_url}
                  name={name}
                  isOrg
                  className="-mt-14 h-28 w-28 rounded-3xl border-4 border-white bg-white shadow-lg md:-mt-20 md:h-36 md:w-36"
                />
                <div className="min-w-0 md:pb-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                      Үл хөдлөхийн компани
                    </span>
                    {company.is_verified ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        Баталгаажсан
                      </span>
                    ) : null}
                  </div>
                  <h1 className="mt-2 text-2xl font-bold leading-tight text-slate-900 md:text-4xl">{name}</h1>
                  {tagline ? (
                    <p className="mt-1.5 line-clamp-2 max-w-2xl text-sm text-slate-600 md:text-base">{tagline}</p>
                  ) : null}
                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-500">
                    {company.address ? (
                      <span className="inline-flex max-w-md items-center gap-1.5 truncate">
                        <MapPin className="h-4 w-4 shrink-0 text-[#183E95]" />
                        <span className="truncate">{company.address}</span>
                      </span>
                    ) : null}
                    {members.length ? (
                      <span className="inline-flex items-center gap-1.5">
                        <Users className="h-4 w-4 text-[#183E95]" />
                        {members.length} агент
                      </span>
                    ) : null}
                  </div>
                </div>
              </div>
              <HeroContactButtons phone={primaryPhone} />
            </div>

            <div className="mt-5 grid grid-cols-3 gap-y-1 border-t border-slate-100 pt-2 sm:flex sm:divide-x sm:divide-slate-100">
              <Stat value={properties.length} label="Идэвхтэй зар" />
              {sellCount > 0 ? <Stat value={sellCount} label="Худалдах" /> : null}
              {rentCount > 0 ? <Stat value={rentCount} label="Түрээслүүлэх" /> : null}
              <Stat value={members.length} label="Агент" />
              {sinceYear ? <Stat value={sinceYear} label="Нэгдсэн он" /> : null}
            </div>
          </div>
        </section>

        <CompanyProfileBody
          companyName={name}
          properties={properties}
          members={members}
          bio={bio}
          phones={phones}
          email={company.email}
          address={company.address}
          sinceYear={sinceYear}
        />
      </div>

      <MobileContactBar phone={primaryPhone} />
    </div>
  );
}
