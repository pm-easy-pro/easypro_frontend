import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Building2,
  ChevronRight,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  User,
  Users,
} from "lucide-react";

import { ProfileListings } from "@/components/profile/ProfileListings";
import { fetchAgent, fetchProperties } from "@/lib/api";
import type { Agent, Property } from "@/types";

interface PageProps {
  params: Promise<{ id: string }>;
}

export const dynamic = "force-dynamic";

/** Нэг хүсэлтээр авах дээд хэмжээ (backend max_page_size = 100) */
const PAGE_SIZE = 100;
/** Байгууллагын хуудсанд зарыг нь нэгтгэх гишүүн агентын дээд тоо */
const MAX_MEMBERS_MERGED = 24;

async function listingsFor(agentId: number): Promise<Property[]> {
  try {
    const res = await fetchProperties({
      agent: String(agentId),
      ordering: "newest",
      page_size: PAGE_SIZE,
    });
    return res.results;
  } catch {
    return [];
  }
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
}

function ProfileAvatar({
  src,
  name,
  isOrg,
  className,
}: {
  src?: string | null;
  name: string;
  isOrg: boolean;
  className: string;
}) {
  return (
    <div
      className={`relative flex shrink-0 items-center justify-center overflow-hidden bg-[#EEF2FB] text-[#183E95] ${className}`}
    >
      {src ? (
        <Image src={src} alt={name} fill className="object-cover" unoptimized />
      ) : isOrg ? (
        <Building2 className="h-1/2 w-1/2" />
      ) : initials(name) ? (
        <span className="text-2xl font-bold md:text-3xl">{initials(name)}</span>
      ) : (
        <User className="h-1/2 w-1/2" />
      )}
    </div>
  );
}

function Stat({ value, label }: { value: number | string; label: string }) {
  return (
    <div className="min-w-0 py-3 sm:px-6 sm:first:pl-0">
      <p className="text-xl font-bold tabular-nums text-slate-900 md:text-2xl">{value}</p>
      <p className="mt-0.5 truncate text-xs text-slate-500 md:text-sm">{label}</p>
    </div>
  );
}

function MemberCard({ member }: { member: Agent }) {
  const name = member.display_name || member.display_label;
  return (
    <Link
      href={`/agents/${member.id}`}
      className="group flex items-center gap-3 rounded-xl border border-slate-200/80 bg-white p-3 transition hover:border-[#183E95]/40 hover:shadow-sm"
    >
      <ProfileAvatar
        src={member.avatar_url}
        name={name}
        isOrg={false}
        className="h-11 w-11 rounded-full [&_span]:text-sm"
      />
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-slate-900 group-hover:text-[#183E95]">
          {name}
        </p>
        <p className="truncate text-xs text-slate-500">{member.title || "Агент"}</p>
      </div>
    </Link>
  );
}

export default async function AgentProfilePage({ params }: PageProps) {
  const { id } = await params;

  let agent: Agent;
  try {
    agent = await fetchAgent(id);
  } catch {
    notFound();
  }

  const isOrg = agent.agent_type === "organization";
  const members = agent.member_agents || [];
  const org = !isOrg ? agent.organization_detail : null;

  // Байгууллагын хуудсанд гишүүн агентуудын зарыг хамт харуулна.
  const sources = [agent.id, ...(isOrg ? members.slice(0, MAX_MEMBERS_MERGED).map((m) => m.id) : [])];
  const lists = await Promise.all(sources.map(listingsFor));
  const seen = new Set<number>();
  const properties = lists.flat().filter((p) => {
    if (seen.has(p.id)) return false;
    seen.add(p.id);
    return true;
  });

  const title = isOrg
    ? agent.company_name || agent.display_label
    : agent.display_name || agent.display_label;
  const phones = Array.from(
    new Set([agent.phone, ...(agent.contact_phones || []), !isOrg ? org?.phone : undefined].filter(Boolean)),
  ) as string[];
  const primaryPhone = phones[0];
  const address = agent.address || org?.address;
  const bio = agent.bio?.trim();
  const sinceYear = agent.created_at ? new Date(agent.created_at).getFullYear() : null;
  const verified = agent.is_verified;
  const sellCount = properties.filter((p) => p.listing_type === "sell").length;
  const rentCount = properties.filter((p) => p.listing_type === "rent").length;
  const totalCount = Math.max(properties.length, isOrg ? 0 : agent.property_count ?? 0);

  return (
    <div className="bg-[#f4f6f9] pb-24 lg:pb-16">
      <div className="mx-auto max-w-7xl px-4 pt-6 md:px-6 md:pt-8">
        <nav className="mb-5 flex items-center gap-1.5 text-sm text-slate-500" aria-label="Breadcrumb">
          <Link href="/properties" className="transition hover:text-[#183E95]">
            Үл хөдлөх
          </Link>
          <ChevronRight className="h-3.5 w-3.5 text-slate-300" />
          {org ? (
            <>
              <Link href={`/agents/${org.id}`} className="truncate transition hover:text-[#183E95]">
                {org.company_name || org.display_label}
              </Link>
              <ChevronRight className="h-3.5 w-3.5 text-slate-300" />
            </>
          ) : null}
          <span className="truncate font-medium text-slate-700">{title}</span>
        </nav>

        {/* ── Hero ─────────────────────────────────────────── */}
        <section className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm">
          <div className="relative h-24 bg-gradient-to-br from-[#183E95] via-[#1f4fb8] to-[#3b6fd8] md:h-32">
            <div
              className="absolute inset-0 opacity-[0.12]"
              style={{
                backgroundImage:
                  "radial-gradient(circle at 1px 1px, white 1px, transparent 0)",
                backgroundSize: "18px 18px",
              }}
            />
          </div>

          <div className="px-5 pb-5 md:px-8 md:pb-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div className="flex flex-col gap-3 md:flex-row md:items-end md:gap-5">
                <ProfileAvatar
                  src={agent.avatar_url}
                  name={title}
                  isOrg={isOrg}
                  className={`-mt-12 h-24 w-24 border-4 border-white shadow-md md:-mt-16 md:h-32 md:w-32 ${
                    isOrg ? "rounded-2xl bg-white" : "rounded-full"
                  }`}
                />
                <div className="min-w-0 md:pb-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                      {isOrg ? "Үл хөдлөхийн компани" : org ? "Компанийн агент" : "Бие даасан агент"}
                    </span>
                    {verified ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        Баталгаажсан
                      </span>
                    ) : null}
                  </div>
                  <h1 className="mt-2 text-2xl font-bold leading-tight text-slate-900 md:text-3xl">
                    {title}
                  </h1>
                  {!isOrg && (agent.title || org) ? (
                    <p className="mt-1 text-sm text-slate-600">
                      {agent.title ? <span>{agent.title}</span> : null}
                      {agent.title && org ? <span className="text-slate-300"> · </span> : null}
                      {org ? (
                        <Link
                          href={`/agents/${org.id}`}
                          className="inline-flex items-center gap-1 font-medium text-[#183E95] hover:underline"
                        >
                          <Building2 className="h-3.5 w-3.5" />
                          {org.company_name || org.display_label}
                        </Link>
                      ) : null}
                    </p>
                  ) : null}
                </div>
              </div>

              {primaryPhone ? (
                <div className="hidden gap-2 md:flex md:pb-1">
                  <a
                    href={`tel:${primaryPhone}`}
                    className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#183E95] px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#14337c]"
                  >
                    <Phone className="h-4 w-4" />
                    {primaryPhone}
                  </a>
                  <a
                    href={`sms:${primaryPhone}`}
                    className="inline-flex h-11 items-center gap-2 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 transition hover:border-[#183E95] hover:text-[#183E95]"
                  >
                    <MessageCircle className="h-4 w-4" />
                    Мессеж
                  </a>
                </div>
              ) : null}
            </div>

            <div className="mt-5 grid grid-cols-3 gap-y-1 border-t border-slate-100 pt-2 sm:flex sm:divide-x sm:divide-slate-100">
              <Stat value={totalCount} label="Идэвхтэй зар" />
              {sellCount > 0 ? <Stat value={sellCount} label="Худалдах" /> : null}
              {rentCount > 0 ? <Stat value={rentCount} label="Түрээслүүлэх" /> : null}
              {isOrg ? <Stat value={members.length} label="Агент" /> : null}
              {sinceYear ? <Stat value={sinceYear} label="Нэгдсэн он" /> : null}
            </div>
          </div>
        </section>

        {/* ── Body ─────────────────────────────────────────── */}
        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-8">
          <main className="min-w-0 space-y-8 lg:order-1">
            <section>
              <div className="mb-4 flex items-baseline justify-between">
                <h2 className="text-xl font-bold text-slate-900">
                  {isOrg ? "Компанийн зарууд" : "Зарууд"}
                </h2>
                {isOrg && members.length ? (
                  <span className="hidden text-xs text-slate-500 sm:inline">Гишүүн агентуудын зар орсон</span>
                ) : null}
              </div>
              <ProfileListings properties={properties} />
            </section>
          </main>

          <aside className="min-w-0 lg:order-2">
            <div className="space-y-5 lg:sticky lg:top-24">
              <section className="rounded-2xl border border-slate-200/80 bg-white p-5">
                <h2 className="text-sm font-bold uppercase tracking-wide text-slate-400">Холбоо барих</h2>
                <ul className="mt-4 space-y-3 text-sm">
                  {phones.map((p) => (
                    <li key={p}>
                      <a
                        href={`tel:${p}`}
                        className="flex items-center gap-3 font-semibold tabular-nums text-slate-900 hover:text-[#183E95]"
                      >
                        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EEF2FB] text-[#183E95]">
                          <Phone className="h-4 w-4" />
                        </span>
                        {p}
                      </a>
                    </li>
                  ))}
                  {agent.email ? (
                    <li>
                      <a
                        href={`mailto:${agent.email}`}
                        className="flex items-center gap-3 break-all text-slate-700 hover:text-[#183E95]"
                      >
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EEF2FB] text-[#183E95]">
                          <Mail className="h-4 w-4" />
                        </span>
                        {agent.email}
                      </a>
                    </li>
                  ) : null}
                  {address ? (
                    <li className="flex items-start gap-3 text-slate-700">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EEF2FB] text-[#183E95]">
                        <MapPin className="h-4 w-4" />
                      </span>
                      <span className="pt-1.5">{address}</span>
                    </li>
                  ) : null}
                </ul>
                {!phones.length && !agent.email && !address ? (
                  <p className="mt-3 text-sm text-slate-500">Холбоо барих мэдээлэл оруулаагүй байна.</p>
                ) : null}
              </section>

              {bio ? (
                <section className="rounded-2xl border border-slate-200/80 bg-white p-5">
                  <h2 className="text-sm font-bold uppercase tracking-wide text-slate-400">
                    {isOrg ? "Компанийн тухай" : "Миний тухай"}
                  </h2>
                  <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-700">{bio}</p>
                </section>
              ) : null}

              {isOrg && members.length ? (
                <section className="rounded-2xl border border-slate-200/80 bg-white p-5">
                  <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-slate-400">
                    <Users className="h-4 w-4" />
                    Агентууд ({members.length})
                  </h2>
                  <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
                    {members.map((m) => (
                      <MemberCard key={m.id} member={m} />
                    ))}
                  </div>
                </section>
              ) : null}

              {org ? (
                <Link
                  href={`/agents/${org.id}`}
                  className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 transition hover:border-[#183E95]/40"
                >
                  <ProfileAvatar
                    src={org.avatar_url}
                    name={org.company_name || org.display_label}
                    isOrg
                    className="h-12 w-12 rounded-xl border border-slate-100 bg-white"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-slate-500">Харьяалах компани</p>
                    <p className="truncate font-semibold text-slate-900">
                      {org.company_name || org.display_label}
                    </p>
                  </div>
                  <ChevronRight className="h-4 w-4 text-slate-400" />
                </Link>
              ) : null}
            </div>
          </aside>
        </div>
      </div>

      {/* Гар утсанд доод талын холбоо барих мөр */}
      {primaryPhone ? (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 p-3 backdrop-blur md:hidden">
          <div className="flex gap-2">
            <a
              href={`tel:${primaryPhone}`}
              className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-[#183E95] text-sm font-semibold text-white"
            >
              <Phone className="h-4 w-4" />
              Залгах
            </a>
            <a
              href={`sms:${primaryPhone}`}
              className="flex h-12 items-center justify-center gap-2 rounded-xl border border-slate-200 px-5 text-sm font-semibold text-slate-700"
            >
              <MessageCircle className="h-4 w-4" />
              Мессеж
            </a>
          </div>
        </div>
      ) : null}
    </div>
  );
}
