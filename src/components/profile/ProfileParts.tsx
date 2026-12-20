import Image from "next/image";
import Link from "next/link";
import { Building2, Mail, MapPin, MessageCircle, Phone, User } from "lucide-react";

import type { Agent, Property } from "@/types";

/** Нийтийн сайт дахь компанийн профайлын холбоос */
export function companyHref(id: number | string) {
  return `/companies/${id}`;
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
}

export function ProfileAvatar({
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

export function Stat({ value, label }: { value: number | string; label: string }) {
  return (
    <div className="min-w-0 py-3 sm:px-6 sm:first:pl-0">
      <p className="text-xl font-bold tabular-nums text-slate-900 md:text-2xl">{value}</p>
      <p className="mt-0.5 truncate text-xs text-slate-500 md:text-sm">{label}</p>
    </div>
  );
}

export function CoverBand({ className = "h-24 md:h-32" }: { className?: string }) {
  return (
    <div className={`relative bg-gradient-to-br from-[#183E95] via-[#1f4fb8] to-[#3b6fd8] ${className}`}>
      <div
        className="absolute inset-0 opacity-[0.12]"
        style={{
          backgroundImage: "radial-gradient(circle at 1px 1px, white 1px, transparent 0)",
          backgroundSize: "18px 18px",
        }}
      />
    </div>
  );
}

export function SidebarCard({
  title,
  icon,
  children,
}: {
  title: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-5">
      <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-slate-400">
        {icon}
        {title}
      </h2>
      {children}
    </section>
  );
}

function IconBox({ children, muted }: { children: React.ReactNode; muted?: boolean }) {
  return (
    <span
      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
        muted ? "bg-slate-50 text-slate-400" : "bg-[#EEF2FB] text-[#183E95]"
      }`}
    >
      {children}
    </span>
  );
}

export function ContactList({
  phones,
  email,
  address,
}: {
  phones: string[];
  email?: string;
  address?: string;
}) {
  if (!phones.length && !email && !address) {
    return <p className="mt-3 text-sm text-slate-500">Холбоо барих мэдээлэл оруулаагүй байна.</p>;
  }
  return (
    <ul className="mt-4 space-y-3 text-sm">
      {phones.map((p) => (
        <li key={p}>
          <a
            href={`tel:${p}`}
            className="flex items-center gap-3 font-semibold tabular-nums text-slate-900 hover:text-[#183E95]"
          >
            <IconBox>
              <Phone className="h-4 w-4" />
            </IconBox>
            {p}
          </a>
        </li>
      ))}
      {email ? (
        <li>
          <a
            href={`mailto:${email}`}
            className="flex items-center gap-3 break-all text-slate-700 hover:text-[#183E95]"
          >
            <IconBox>
              <Mail className="h-4 w-4" />
            </IconBox>
            {email}
          </a>
        </li>
      ) : null}
      {address ? (
        <li className="flex items-start gap-3 text-slate-700">
          <IconBox>
            <MapPin className="h-4 w-4" />
          </IconBox>
          <span className="pt-1.5">{address}</span>
        </li>
      ) : null}
    </ul>
  );
}

export function HeroContactButtons({ phone }: { phone?: string }) {
  if (!phone) return null;
  return (
    <div className="hidden gap-2 md:flex md:pb-1">
      <a
        href={`tel:${phone}`}
        className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#183E95] px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#14337c]"
      >
        <Phone className="h-4 w-4" />
        {phone}
      </a>
      <a
        href={`sms:${phone}`}
        className="inline-flex h-11 items-center gap-2 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 transition hover:border-[#183E95] hover:text-[#183E95]"
      >
        <MessageCircle className="h-4 w-4" />
        Мессеж
      </a>
    </div>
  );
}

/** Гар утсанд доод талын холбоо барих мөр */
export function MobileContactBar({ phone }: { phone?: string }) {
  if (!phone) return null;
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 p-3 backdrop-blur md:hidden">
      <div className="flex gap-2">
        <a
          href={`tel:${phone}`}
          className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-[#183E95] text-sm font-semibold text-white"
        >
          <Phone className="h-4 w-4" />
          Залгах
        </a>
        <a
          href={`sms:${phone}`}
          className="flex h-12 items-center justify-center gap-2 rounded-xl border border-slate-200 px-5 text-sm font-semibold text-slate-700"
        >
          <MessageCircle className="h-4 w-4" />
          Мессеж
        </a>
      </div>
    </div>
  );
}

export function MemberCard({ member }: { member: Agent }) {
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

export function uniquePhones(...lists: (string | undefined | null | (string | undefined | null)[])[]) {
  return Array.from(new Set(lists.flat().filter(Boolean))) as string[];
}

export function dedupeProperties(lists: Property[][]) {
  const seen = new Set<number>();
  return lists.flat().filter((p) => {
    if (seen.has(p.id)) return false;
    seen.add(p.id);
    return true;
  });
}
