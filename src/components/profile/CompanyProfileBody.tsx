"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Building2, ChevronRight, Info, Phone, Users } from "lucide-react";

import { ProfileListings } from "@/components/profile/ProfileListings";
import { ContactList, ProfileAvatar, SidebarCard } from "@/components/profile/ProfileParts";
import type { Agent, Property } from "@/types";

type TabKey = "listings" | "agents" | "about";

interface CompanyProfileBodyProps {
  companyName: string;
  properties: Property[];
  members: Agent[];
  bio?: string;
  phones: string[];
  email?: string;
  address?: string;
  sinceYear?: number | null;
}

function TeamCard({ member, listingCount }: { member: Agent; listingCount: number }) {
  const name = member.display_name || member.display_label;
  return (
    <div className="group flex flex-col rounded-2xl border border-slate-200/80 bg-white p-5 transition hover:border-[#183E95]/30 hover:shadow-md">
      <Link href={`/agents/${member.id}`} className="flex items-center gap-4">
        <ProfileAvatar
          src={member.avatar_url}
          name={name}
          isOrg={false}
          className="h-16 w-16 rounded-full ring-4 ring-[#EEF2FB] [&_span]:text-lg"
        />
        <div className="min-w-0">
          <p className="truncate font-semibold text-slate-900 group-hover:text-[#183E95]">{name}</p>
          <p className="truncate text-sm text-slate-500">{member.title || "Агент"}</p>
          <p className="mt-1 text-xs font-medium text-[#183E95]">
            {listingCount > 0 ? `${listingCount} идэвхтэй зар` : "Идэвхтэй зар алга"}
          </p>
        </div>
      </Link>
      <div className="mt-4 flex gap-2 border-t border-slate-100 pt-4">
        {member.phone ? (
          <a
            href={`tel:${member.phone}`}
            className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#EEF2FB] text-sm font-semibold text-[#183E95] transition hover:bg-[#dfe7f8]"
          >
            <Phone className="h-3.5 w-3.5" />
            {member.phone}
          </a>
        ) : null}
        <Link
          href={`/agents/${member.id}`}
          className="inline-flex h-9 flex-1 items-center justify-center gap-1 rounded-lg border border-slate-200 text-sm font-semibold text-slate-700 transition hover:border-[#183E95] hover:text-[#183E95]"
        >
          Профайл
          <ChevronRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}

export function CompanyProfileBody({
  companyName,
  properties,
  members,
  bio,
  phones,
  email,
  address,
  sinceYear,
}: CompanyProfileBodyProps) {
  const [tab, setTab] = useState<TabKey>("listings");

  const countByAgent = useMemo(() => {
    const map = new Map<number, number>();
    for (const p of properties) {
      if (p.agent) map.set(p.agent, (map.get(p.agent) || 0) + 1);
    }
    return map;
  }, [properties]);

  const team = useMemo(
    () =>
      [...members].sort(
        (a, b) => (countByAgent.get(b.id) || 0) - (countByAgent.get(a.id) || 0),
      ),
    [members, countByAgent],
  );

  const tabs: { key: TabKey; label: string; count?: number; icon: React.ReactNode }[] = [
    { key: "listings", label: "Зарууд", count: properties.length, icon: <Building2 className="h-4 w-4" /> },
    { key: "agents", label: "Агентууд", count: members.length, icon: <Users className="h-4 w-4" /> },
    { key: "about", label: "Тухай", icon: <Info className="h-4 w-4" /> },
  ];

  const selectTab = (key: TabKey) => {
    setTab(key);
    document.getElementById("company-tabs")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-8">
      <main className="min-w-0">
        <div
          id="company-tabs"
          className="sticky top-14 z-20 -mx-4 mb-5 scroll-mt-20 border-b border-slate-200 bg-[#f4f6f9]/95 px-4 backdrop-blur md:top-16 md:mx-0 md:px-0"
          role="tablist"
        >
          <div className="flex gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {tabs.map((t) => (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={tab === t.key}
                onClick={() => setTab(t.key)}
                className={`relative inline-flex shrink-0 items-center gap-2 px-4 py-3 text-sm font-semibold transition ${
                  tab === t.key ? "text-[#183E95]" : "text-slate-500 hover:text-slate-800"
                }`}
              >
                {t.icon}
                {t.label}
                {t.count !== undefined ? (
                  <span
                    className={`rounded-full px-1.5 text-xs tabular-nums ${
                      tab === t.key ? "bg-[#183E95] text-white" : "bg-slate-200/70 text-slate-600"
                    }`}
                  >
                    {t.count}
                  </span>
                ) : null}
                {tab === t.key ? (
                  <span className="absolute inset-x-3 -bottom-px h-0.5 rounded-full bg-[#183E95]" />
                ) : null}
              </button>
            ))}
          </div>
        </div>

        {tab === "listings" ? <ProfileListings properties={properties} /> : null}

        {tab === "agents" ? (
          team.length ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {team.map((m) => (
                <TeamCard key={m.id} member={m} listingCount={countByAgent.get(m.id) || 0} />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
              <Users className="mx-auto h-10 w-10 text-slate-300" />
              <p className="mt-3 font-semibold text-slate-700">Нийтэд харагдах агент алга</p>
            </div>
          )
        ) : null}

        {tab === "about" ? (
          <div className="space-y-5">
            <section className="rounded-2xl border border-slate-200/80 bg-white p-6">
              <h2 className="text-lg font-bold text-slate-900">{companyName}-ийн тухай</h2>
              {bio ? (
                <p className="mt-3 whitespace-pre-line leading-relaxed text-slate-700">{bio}</p>
              ) : (
                <p className="mt-3 text-slate-500">Компани танилцуулга оруулаагүй байна.</p>
              )}
              <dl className="mt-6 grid gap-4 border-t border-slate-100 pt-5 sm:grid-cols-3">
                <div>
                  <dt className="text-xs text-slate-500">Идэвхтэй зар</dt>
                  <dd className="mt-0.5 text-lg font-bold text-slate-900">{properties.length}</dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Агент</dt>
                  <dd className="mt-0.5 text-lg font-bold text-slate-900">{members.length}</dd>
                </div>
                {sinceYear ? (
                  <div>
                    <dt className="text-xs text-slate-500">EasyPro-д нэгдсэн</dt>
                    <dd className="mt-0.5 text-lg font-bold text-slate-900">{sinceYear} он</dd>
                  </div>
                ) : null}
              </dl>
            </section>
            <section className="rounded-2xl border border-slate-200/80 bg-white p-6 lg:hidden">
              <h2 className="text-lg font-bold text-slate-900">Холбоо барих</h2>
              <ContactList phones={phones} email={email} address={address} />
            </section>
          </div>
        ) : null}
      </main>

      <aside className="hidden min-w-0 lg:block">
        <div className="space-y-5 lg:sticky lg:top-24">
          <SidebarCard title="Холбоо барих">
            <ContactList phones={phones} email={email} address={address} />
          </SidebarCard>

          {members.length ? (
            <SidebarCard title={`Манай баг (${members.length})`} icon={<Users className="h-4 w-4" />}>
              <div className="mt-4 space-y-3">
                {team.slice(0, 4).map((m) => {
                  const name = m.display_name || m.display_label;
                  return (
                    <Link key={m.id} href={`/agents/${m.id}`} className="group flex items-center gap-3">
                      <ProfileAvatar
                        src={m.avatar_url}
                        name={name}
                        isOrg={false}
                        className="h-10 w-10 rounded-full [&_span]:text-sm"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-slate-900 group-hover:text-[#183E95]">
                          {name}
                        </p>
                        <p className="truncate text-xs text-slate-500">{m.title || "Агент"}</p>
                      </div>
                      <span className="text-xs tabular-nums text-slate-400">
                        {countByAgent.get(m.id) || 0} зар
                      </span>
                    </Link>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => selectTab("agents")}
                className="mt-4 w-full rounded-lg border border-slate-200 py-2 text-sm font-semibold text-slate-700 transition hover:border-[#183E95] hover:text-[#183E95]"
              >
                Бүх агентыг харах
              </button>
            </SidebarCard>
          ) : null}
        </div>
      </aside>
    </div>
  );
}
