"use client";

import Image from "next/image";
import Link from "next/link";
import {
  ArrowRightOutlined,
  BankOutlined,
  CreditCardOutlined,
  CrownOutlined,
  EyeOutlined,
  FileTextOutlined,
  GiftOutlined,
  PlusOutlined,
  SettingOutlined,
  TeamOutlined,
} from "@ant-design/icons";
import { Button, Card, Col, Progress, Row, Skeleton, Tag } from "antd";
import { useEffect, useState, type ReactNode } from "react";

import {
  LISTING_STATUS_COLOR,
  listingCoverUrl,
} from "@/components/dashboard/listingForm";
import { getPostPropertyHref } from "@/lib/auth-routes";
import { fetchDashboardStats, fetchManageProperties } from "@/lib/api";
import { formatDistrict, formatPriceShort, formatTimeAgo } from "@/lib/format";
import { BRAND_COLOR } from "@/lib/theme";
import { useAuth } from "@/providers/AuthProvider";
import { portalPath, usePortal } from "@/providers/PortalProvider";
import type { DashboardStats, Property, User } from "@/types";

const WEEKDAYS = ["Ням", "Даваа", "Мягмар", "Лхагва", "Пүрэв", "Баасан", "Бямба"];

type OverviewMetric = {
  key: string;
  label: string;
  value: string;
  hint: string;
  icon: ReactNode;
  tone: string;
  compact?: boolean;
};

function formatCount(value: number) {
  return value.toLocaleString("mn-MN");
}

function todayLabel(date = new Date()) {
  return `${WEEKDAYS[date.getDay()]}, ${date.getMonth() + 1}-р сарын ${date.getDate()}`;
}

function personName(user: User | null) {
  if (!user) return "";
  const fullName = [user.last_name, user.first_name].filter(Boolean).join(" ").trim();
  return user.agent_profile?.display_label || user.display_name || fullName || "";
}

function listingPlace(property: Property) {
  if (property.official_address) return property.official_address;
  if (property.district) return formatDistrict(property.district);
  return "";
}

export default function DashboardPage() {
  const { user } = useAuth();
  const portal = usePortal();
  const isStaff = Boolean(user?.is_staff);
  const isCompanyAdmin =
    Boolean(user?.is_company_admin) || user?.agent_profile?.agent_type === "organization";
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentListings, setRecentListings] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [today, setToday] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(false);
      try {
        const [dashboardData, listingsData] = await Promise.all([
          fetchDashboardStats(),
          fetchManageProperties({ page: 1 }),
        ]);
        if (cancelled) return;
        setStats(dashboardData);
        setRecentListings(listingsData.results.slice(0, 5));
      } catch {
        if (!cancelled) setError(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  useEffect(() => {
    setToday(todayLabel());
  }, []);

  const person = personName(user);
  const subtitle = isStaff
    ? "Платформын зар, компани, агент болон багц."
    : isCompanyAdmin
      ? "Компанийн зар, агент болон багц."
      : "Таны зар, үзэлт болон багцын ашиглалт.";

  const usage = stats?.usage;
  const subscription = stats?.subscription;
  const listingsPercent = usage
    ? Math.min(100, Math.round((usage.listings_count / Math.max(usage.max_listings, 1)) * 100))
    : 0;
  const vipPercent =
    usage && usage.max_vip_listings > 0
      ? Math.min(100, Math.round((usage.vip_listings_count / usage.max_vip_listings) * 100))
      : 0;
  const daysLeft = subscription?.days_remaining ?? null;
  const packageActive = Boolean(stats?.stats.active_subscription && subscription);

  const shortcuts = [
    {
      href: portalPath(portal.basePath, "listings"),
      icon: <FileTextOutlined />,
      tone: "bg-[#183E95]/10 text-[#183E95]",
      title: "Зарууд",
      desc: isStaff ? "Бүх зарыг харах, засах" : isCompanyAdmin ? "Компанийн зарууд" : "Миний зарууд",
    },
    ...(portal.mode === "staff" && isStaff
      ? [
          {
            href: portalPath(portal.basePath, "companies"),
            icon: <BankOutlined />,
            tone: "bg-indigo-50 text-indigo-700",
            title: "Компаниуд",
            desc: "Байгууллага нэмэх, засах",
          },
        ]
      : []),
    ...(isStaff || isCompanyAdmin
      ? [
          {
            href: portalPath(portal.basePath, "agents"),
            icon: <TeamOutlined />,
            tone: "bg-sky-50 text-sky-700",
            title: "Агентүүд",
            desc: isStaff ? "Бүх агентын жагсаалт" : "Компанийн агентууд",
          },
          {
            href: portalPath(portal.basePath, "invites"),
            icon: <GiftOutlined />,
            tone: "bg-violet-50 text-violet-700",
            title: "Урилга",
            desc: "Бүртгэлийн код, гишүүнчлэл батлах",
          },
        ]
      : []),
    ...(stats?.has_agent_profile
      ? [
          {
            href: portalPath(portal.basePath, "subscription"),
            icon: <CreditCardOutlined />,
            tone: "bg-emerald-50 text-emerald-700",
            title: "Захиалга",
            desc: "Багц, хугацаа, ашиглалт",
          },
        ]
      : []),
    ...(portal.mode === "staff" && isStaff
      ? [
          {
            href: portalPath(portal.basePath, "packages"),
            icon: <SettingOutlined />,
            tone: "bg-slate-100 text-slate-700",
            title: "Багцууд",
            desc: "Үнийн багц тохируулах",
          },
        ]
      : []),
  ];

  const metrics: OverviewMetric[] = [
    {
      key: "listings",
      label: "Нийт зар",
      value: formatCount(stats?.stats.total_listings ?? 0),
      hint: isStaff ? "Платформ дээр" : isCompanyAdmin ? "Компанийн зар" : "Таны зар",
      icon: <FileTextOutlined />,
      tone: "bg-[#183E95]/10 text-[#183E95]",
    },
    {
      key: "views",
      label: "Нийт үзэлт",
      value: formatCount(stats?.stats.total_views ?? 0),
      hint: "Бүх зарын үзэлт",
      icon: <EyeOutlined />,
      tone: "bg-sky-50 text-sky-700",
    },
    {
      key: "vip",
      label: "VIP зар",
      value: formatCount(stats?.stats.vip_listings ?? 0),
      hint: "Онцолсон зар",
      icon: <CrownOutlined />,
      tone: "bg-amber-50 text-amber-600",
    },
    {
      key: "plan",
      label: "Багц",
      value: packageActive ? subscription?.package.name ?? "Идэвхтэй" : "Алга",
      hint: packageActive
        ? daysLeft != null
          ? `${daysLeft} хоног үлдсэн`
          : "Идэвхтэй багц"
        : "Энэ бүртгэлд багц сонгоогүй",
      icon: <CreditCardOutlined />,
      tone: packageActive ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500",
      compact: true,
    },
  ].filter((metric) => metric.key !== "plan" || stats?.has_agent_profile);

  const emptyHint = isStaff
    ? "Компани бүртгээд эхний зараа нэмээрэй."
    : isCompanyAdmin
      ? "Агент уриад эхний зараа нэмээрэй."
      : "Эхний зараа нэмбэл энд харагдана.";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          {person ? <p className="text-xs font-semibold tracking-wide text-[#183E95]">Тойм</p> : null}
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {person ? `Сайн байна уу, ${person}` : "Тойм"}
          </h1>
          <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
        </div>
        <div className="flex items-center gap-3">
          {today ? <span className="hidden text-sm text-slate-400 sm:inline">{today}</span> : null}
          <Button type="primary" icon={<PlusOutlined />} href={getPostPropertyHref()} size="large">
            Зар нэмэх
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="space-y-6">
          <Card className="shadow-sm">
            <Skeleton active paragraph={{ rows: 1 }} />
          </Card>
          <Card className="shadow-sm">
            <Skeleton active paragraph={{ rows: 6 }} />
          </Card>
        </div>
      ) : error ? (
        <Card className="shadow-sm">
          <div className="py-10 text-center">
            <p className="text-base font-semibold text-slate-900">Тойм ачаалахад алдаа гарлаа</p>
            <p className="mt-1 text-sm text-slate-500">Холболтоо шалгаад дахин оролдоно уу.</p>
            <Button className="mt-4" onClick={() => setReloadKey((key) => key + 1)}>
              Дахин оролдох
            </Button>
          </div>
        </Card>
      ) : (
        <>
          <Card className="shadow-sm" styles={{ body: { padding: 0 } }}>
            <div
              className={`grid grid-cols-1 divide-y divide-slate-100 sm:divide-x sm:divide-y-0 ${
                metrics.length > 3 ? "sm:grid-cols-2 xl:grid-cols-4" : "sm:grid-cols-3"
              }`}
            >
              {metrics.map((metric) => (
                <div key={metric.key} className="flex items-start justify-between gap-3 px-5 py-4">
                  <div className="min-w-0">
                    <p className="text-sm text-slate-500">{metric.label}</p>
                    <p
                      className={`mt-1 truncate font-bold tracking-tight text-slate-900 ${
                        metric.compact ? "text-xl" : "text-[28px] leading-8"
                      }`}
                    >
                      {metric.value}
                    </p>
                    <p className="mt-1 text-xs text-slate-400">{metric.hint}</p>
                  </div>
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-lg ${metric.tone}`}
                  >
                    {metric.icon}
                  </span>
                </div>
              ))}
            </div>
          </Card>

          <Row gutter={[16, 16]}>
            {stats?.has_agent_profile && (
              <Col xs={24} lg={10}>
                <Card
                  title="Багцын ашиглалт"
                  className="h-full shadow-sm"
                  extra={
                    <Link href={portalPath(portal.basePath, "subscription")}>
                      <Button type="link" icon={<ArrowRightOutlined />} className="!px-0">
                        Дэлгэрэнгүй
                      </Button>
                    </Link>
                  }
                >
                  {subscription ? (
                    <div className="space-y-5">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-semibold text-slate-900">{subscription.package.name}</p>
                          <p
                            className={`mt-0.5 text-sm ${
                              daysLeft != null && daysLeft <= 7 ? "font-medium text-amber-600" : "text-slate-500"
                            }`}
                          >
                            {daysLeft != null ? `Дуусахад ${daysLeft} хоног үлдсэн` : subscription.status_display}
                          </p>
                        </div>
                        <Tag color={packageActive ? "green" : "default"}>{subscription.status_display}</Tag>
                      </div>
                      <UsageMeter
                        label="Зар"
                        used={usage?.listings_count ?? 0}
                        max={usage?.max_listings ?? 0}
                        percent={listingsPercent}
                        stroke={listingsPercent >= 90 ? "#d97706" : BRAND_COLOR}
                        emptyHint="Хязгаарт хүрсэн"
                        roomHint="зар нэмэх боломжтой"
                      />
                      {usage && usage.max_vip_listings > 0 && (
                        <UsageMeter
                          label="VIP зар"
                          used={usage.vip_listings_count}
                          max={usage.max_vip_listings}
                          percent={vipPercent}
                          stroke={vipPercent >= 90 ? "#d97706" : "#d4a017"}
                          emptyHint="VIP хязгаарт хүрсэн"
                          roomHint="VIP зар нэмэх боломжтой"
                        />
                      )}
                    </div>
                  ) : (
                    <div className="py-6 text-center">
                      <p className="font-semibold text-slate-900">Идэвхтэй багц алга</p>
                      <p className="mx-auto mt-1 max-w-xs text-sm text-slate-500">
                        Зар нийтлэхийн тулд багц сонгоно уу.
                      </p>
                      <Button type="primary" className="mt-4" href={portalPath(portal.basePath, "subscription")}>
                        Багц сонгох
                      </Button>
                    </div>
                  )}
                </Card>
              </Col>
            )}
            <Col xs={24} lg={stats?.has_agent_profile ? 14 : 24}>
              <Card
                title="Сүүлийн зарууд"
                className="h-full shadow-sm"
                extra={
                  <Link href={portalPath(portal.basePath, "listings")}>
                    <Button type="link" className="!px-0">
                      Бүгдийг харах
                    </Button>
                  </Link>
                }
              >
                {recentListings.length ? (
                  <ul className="divide-y divide-slate-100">
                    {recentListings.map((item) => {
                      const cover = listingCoverUrl(item);
                      const place = [item.listing_type_display, listingPlace(item)].filter(Boolean).join(" · ");
                      return (
                        <li key={item.id}>
                          <Link
                            href={portalPath(portal.basePath, `listings/${item.id}`)}
                            className="-mx-2 flex items-center gap-3 rounded-xl px-2 py-3 hover:bg-slate-50"
                          >
                            <span className="relative block h-14 w-16 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                              {cover ? (
                                <Image
                                  src={cover}
                                  alt=""
                                  fill
                                  className="object-cover"
                                  unoptimized
                                  sizes="64px"
                                />
                              ) : (
                                <span className="flex h-full items-center justify-center text-[10px] text-slate-400">
                                  Зураггүй
                                </span>
                              )}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="flex items-center gap-2">
                                <span className="truncate font-medium text-slate-900">{item.title}</span>
                                {item.is_vip ? <Tag color="gold">VIP</Tag> : null}
                              </span>
                              {place ? (
                                <span className="mt-0.5 block truncate text-xs text-slate-500">{place}</span>
                              ) : null}
                              <span className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400">
                                {item.status ? (
                                  <Tag color={LISTING_STATUS_COLOR[item.status] ?? "default"} className="!mr-0">
                                    {item.status_display || item.status}
                                  </Tag>
                                ) : null}
                                <span>{formatCount(item.views_count || 0)} үзэлт</span>
                                {item.created_at ? <span>{formatTimeAgo(item.created_at)}</span> : null}
                              </span>
                            </span>
                            <span className="shrink-0 text-sm font-semibold text-slate-800">
                              {formatPriceShort(item.price)}
                            </span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <div className="py-10 text-center">
                    <p className="font-semibold text-slate-900">Одоогоор зар алга</p>
                    <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500">{emptyHint}</p>
                    <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                      {isStaff ? (
                        <Button href={portalPath(portal.basePath, "companies")}>Компани нэмэх</Button>
                      ) : null}
                      {isCompanyAdmin && !isStaff ? (
                        <Button href={portalPath(portal.basePath, "invites")}>Агент урих</Button>
                      ) : null}
                      <Button type="primary" icon={<PlusOutlined />} href={getPostPropertyHref()}>
                        Зар нэмэх
                      </Button>
                    </div>
                  </div>
                )}
              </Card>
            </Col>
          </Row>

          <Card title="Удирдлага" className="shadow-sm" styles={{ body: { padding: "8px 12px" } }}>
            <ul className="grid grid-cols-1 md:grid-cols-2">
              {shortcuts.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="group flex items-center gap-3 rounded-xl px-2 py-3 hover:bg-slate-50"
                  >
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-base ${item.tone}`}
                    >
                      {item.icon}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold text-slate-900">{item.title}</span>
                      <span className="block text-xs text-slate-500">{item.desc}</span>
                    </span>
                    <ArrowRightOutlined className="text-slate-300 transition group-hover:text-[#183E95]" />
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        </>
      )}
    </div>
  );
}

function UsageMeter({
  label,
  used,
  max,
  percent,
  stroke,
  emptyHint,
  roomHint,
}: {
  label: string;
  used: number;
  max: number;
  percent: number;
  stroke: string;
  emptyHint: string;
  roomHint: string;
}) {
  const remaining = Math.max(0, max - used);
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
        <span className="font-medium text-slate-700">{label}</span>
        <span className="text-slate-500">
          {formatCount(used)} / {formatCount(max)}
        </span>
      </div>
      <Progress percent={percent} strokeColor={stroke} showInfo={false} />
      <p className="text-xs text-slate-400">{remaining > 0 ? `${formatCount(remaining)} ${roomHint}` : emptyHint}</p>
    </div>
  );
}
