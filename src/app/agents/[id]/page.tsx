import type { Metadata } from "next";
import { cache } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Building2, ChevronRight, ShieldCheck } from "lucide-react";

import { ProfileListings } from "@/components/profile/ProfileListings";
import {
  companyHref,
  ContactList,
  CoverBand,
  HeroContactButtons,
  MobileContactBar,
  ProfileAvatar,
  SidebarCard,
  Stat,
  uniquePhones,
} from "@/components/profile/ProfileParts";
import { JsonLd } from "@/components/seo/JsonLd";
import { fetchAgent, fetchProperties, orNullIfMissing } from "@/lib/api";
import { agentJsonLd, pageMetadata, shareImageUrl, truncate } from "@/lib/seo";
import type { Property } from "@/types";

interface PageProps {
  params: Promise<{ id: string }>;
}

export const dynamic = "force-dynamic";

const loadAgent = cache((id: string) => orNullIfMissing(fetchAgent(id)));

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const agent = await loadAgent(id);
  if (!agent) return {};
  const name = agent.display_name || agent.display_label;
  const company = agent.organization_detail?.display_label;
  return pageMetadata({
    title: `${name} — үл хөдлөхийн агент${company ? `, ${company}` : ""}`,
    description: truncate(agent.bio || `${name}: идэвхтэй зарууд, холбоо барих мэдээлэл.`),
    path: `/agents/${agent.id}`,
    image: shareImageUrl(agent.avatar_url),
    imageAlt: name,
    type: "profile",
  });
}

export default async function AgentProfilePage({ params }: PageProps) {
  const { id } = await params;

  const agent = await loadAgent(id);
  if (!agent) notFound();

  // Байгууллага бол компанийн профайл хуудас руу
  if (agent.agent_type === "organization") {
    redirect(companyHref(agent.id));
  }

  let properties: Property[] = [];
  try {
    properties = (
      await fetchProperties({ agent: String(agent.id), ordering: "newest", page_size: 100 })
    ).results;
  } catch {
    properties = [];
  }

  const org = agent.organization_detail;
  const orgName = org ? org.company_name || org.display_label : "";
  const title = agent.display_name || agent.display_label;
  const phones = uniquePhones(agent.phone, agent.contact_phones, org?.phone);
  const primaryPhone = phones[0];
  const address = agent.address || org?.address;
  const bio = agent.bio?.trim();
  const sinceYear = agent.created_at ? new Date(agent.created_at).getFullYear() : null;
  const sellCount = properties.filter((p) => p.listing_type === "sell").length;
  const rentCount = properties.filter((p) => p.listing_type === "rent").length;
  const totalCount = Math.max(properties.length, agent.property_count ?? 0);

  return (
    <div className="bg-[#f4f6f9] pb-24 lg:pb-16">
      <JsonLd data={agentJsonLd(agent, `/agents/${agent.id}`, title)} />
      <div className="mx-auto max-w-7xl px-4 pt-6 md:px-6 md:pt-8">
        <nav className="mb-5 flex items-center gap-1.5 text-sm text-slate-500" aria-label="Breadcrumb">
          <Link href="/properties" className="transition hover:text-[#183E95]">
            Үл хөдлөх
          </Link>
          <ChevronRight className="h-3.5 w-3.5 text-slate-300" />
          {org ? (
            <>
              <Link href={companyHref(org.id)} className="truncate transition hover:text-[#183E95]">
                {orgName}
              </Link>
              <ChevronRight className="h-3.5 w-3.5 text-slate-300" />
            </>
          ) : null}
          <span className="truncate font-medium text-slate-700">{title}</span>
        </nav>

        <section className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm">
          <CoverBand />
          <div className="px-5 pb-5 md:px-8 md:pb-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div className="flex flex-col gap-3 md:flex-row md:items-end md:gap-5">
                <ProfileAvatar
                  src={agent.avatar_url}
                  name={title}
                  isOrg={false}
                  className="-mt-12 h-24 w-24 rounded-full border-4 border-white shadow-md md:-mt-16 md:h-32 md:w-32"
                />
                <div className="min-w-0 md:pb-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                      {org ? "Компанийн агент" : "Бие даасан агент"}
                    </span>
                    {agent.is_verified ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        Баталгаажсан
                      </span>
                    ) : null}
                  </div>
                  <h1 className="mt-2 text-2xl font-bold leading-tight text-slate-900 md:text-3xl">
                    {title}
                  </h1>
                  {agent.title || org ? (
                    <p className="mt-1 text-sm text-slate-600">
                      {agent.title ? <span>{agent.title}</span> : null}
                      {agent.title && org ? <span className="text-slate-300"> · </span> : null}
                      {org ? (
                        <Link
                          href={companyHref(org.id)}
                          className="inline-flex items-center gap-1 font-medium text-[#183E95] hover:underline"
                        >
                          <Building2 className="h-3.5 w-3.5" />
                          {orgName}
                        </Link>
                      ) : null}
                    </p>
                  ) : null}
                </div>
              </div>
              <HeroContactButtons phone={primaryPhone} />
            </div>

            <div className="mt-5 grid grid-cols-3 gap-y-1 border-t border-slate-100 pt-2 sm:flex sm:divide-x sm:divide-slate-100">
              <Stat value={totalCount} label="Идэвхтэй зар" />
              {sellCount > 0 ? <Stat value={sellCount} label="Худалдах" /> : null}
              {rentCount > 0 ? <Stat value={rentCount} label="Түрээслүүлэх" /> : null}
              {sinceYear ? <Stat value={sinceYear} label="Нэгдсэн он" /> : null}
            </div>
          </div>
        </section>

        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-8">
          <main className="min-w-0">
            <h2 className="mb-4 text-xl font-bold text-slate-900">Зарууд</h2>
            <ProfileListings properties={properties} />
          </main>

          <aside className="min-w-0">
            <div className="space-y-5 lg:sticky lg:top-24">
              <SidebarCard title="Холбоо барих">
                <ContactList phones={phones} email={agent.email} address={address} />
              </SidebarCard>

              {bio ? (
                <SidebarCard title="Миний тухай">
                  <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-700">{bio}</p>
                </SidebarCard>
              ) : null}

              {org ? (
                <Link
                  href={companyHref(org.id)}
                  className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 transition hover:border-[#183E95]/40"
                >
                  <ProfileAvatar
                    src={org.avatar_url}
                    name={orgName}
                    isOrg
                    className="h-12 w-12 rounded-xl border border-slate-100 bg-white"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-slate-500">Харьяалах компани</p>
                    <p className="truncate font-semibold text-slate-900">{orgName}</p>
                  </div>
                  <ChevronRight className="h-4 w-4 text-slate-400" />
                </Link>
              ) : null}
            </div>
          </aside>
        </div>
      </div>

      <MobileContactBar phone={primaryPhone} />
    </div>
  );
}
