"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Building2,
  CreditCard,
  Crown,
  Eye,
  FileText,
  Gift,
  Package,
  Plus,
  RefreshCw,
  Users,
} from "lucide-react";
import { useEffect, useState } from "react";

import { formatListingPrice } from "@/components/dashboard/listingForm";
import { type Column, DataTable } from "@/components/erp/DataTable";
import { StatusDot } from "@/components/erp/ListingStatusSelect";
import { PageHeader } from "@/components/erp/PageHeader";
import { StatCard } from "@/components/erp/StatCard";
import { CategoryIcon } from "@/components/icons/CategoryIcon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getPostPropertyHref } from "@/lib/auth-routes";
import { fetchDashboardStats, fetchManageProperties } from "@/lib/api";
import { formatTimeAgo } from "@/lib/format";
import { categoryShortLabel, PROPERTY_CATEGORIES } from "@/lib/property-categories";
import { cn } from "@/lib/utils";
import { useAuth } from "@/providers/AuthProvider";
import { portalPath, usePortal } from "@/providers/PortalProvider";
import type { DashboardStats, Property, User } from "@/types";

function formatCount(value: number) {
  return value.toLocaleString("en-US");
}

function personName(user: User | null) {
  if (!user) return "";
  const fullName = [user.last_name, user.first_name].filter(Boolean).join(" ").trim();
  return user.agent_profile?.display_label || user.display_name || fullName || "";
}

export default function DashboardPage() {
  const router = useRouter();
  const { user } = useAuth();
  const portal = usePortal();
  const isStaff = Boolean(user?.is_staff);
  const isCompanyAdmin =
    Boolean(user?.is_company_admin) || user?.agent_profile?.agent_type === "organization";

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recent, setRecent] = useState<Property[]>([]);
  const [byCategory, setByCategory] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(false);
      try {
        const [dashboardData, listingsData, ...counts] = await Promise.all([
          fetchDashboardStats(),
          fetchManageProperties({ page: 1, page_size: 8 }),
          ...PROPERTY_CATEGORIES.map((c) =>
            fetchManageProperties({ page: 1, page_size: 1, property_type: c.value }),
          ),
        ]);
        if (cancelled) return;
        setStats(dashboardData);
        setRecent(listingsData.results);
        setByCategory(
          Object.fromEntries(PROPERTY_CATEGORIES.map((c, i) => [c.value, counts[i]?.count ?? 0])),
        );
      } catch {
        if (!cancelled) setError(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const usage = stats?.usage;
  const subscription = stats?.subscription;
  const packageActive = Boolean(stats?.stats.active_subscription && subscription);
  const daysLeft = subscription?.days_remaining ?? null;
  const categoryTotal = Object.values(byCategory).reduce((a, b) => a + b, 0);
  const listingsHref = portalPath(portal.basePath, "listings");

  const shortcuts = [
    ...(portal.mode === "staff" && isStaff
      ? [{ href: portalPath(portal.basePath, "companies"), icon: Building2, title: "Компаниуд" }]
      : []),
    ...(isStaff || isCompanyAdmin
      ? [
          { href: portalPath(portal.basePath, "agents"), icon: Users, title: "Агентүүд" },
          { href: portalPath(portal.basePath, "invites"), icon: Gift, title: "Урилга" },
        ]
      : []),
    ...(stats?.has_agent_profile
      ? [{ href: portalPath(portal.basePath, "subscription"), icon: CreditCard, title: "Захиалга" }]
      : []),
    ...(portal.mode === "staff" && isStaff
      ? [{ href: portalPath(portal.basePath, "packages"), icon: Package, title: "Багцууд" }]
      : []),
  ];

  const recentColumns: Column<Property>[] = [
    {
      key: "title",
      header: "Зар",
      className: "max-w-[280px]",
      cell: (r) => (
        <Link href={portalPath(portal.basePath, `listings/${r.id}`)} className="block truncate font-medium text-primary hover:underline">
          {r.title}
        </Link>
      ),
    },
    {
      key: "cat",
      header: "Ангилал",
      cell: (r) => categoryShortLabel(r.property_type, r.property_type_display),
    },
    {
      key: "price",
      header: "Үнэ",
      align: "right",
      className: "tabular-nums",
      cell: (r) => formatListingPrice(r.price),
    },
    {
      key: "status",
      header: "Төлөв",
      cell: (r) => (
        <span className="inline-flex items-center gap-1.5">
          <StatusDot status={r.status} />
          {r.status_display || r.status}
        </span>
      ),
    },
    {
      key: "time",
      header: "Огноо",
      className: "text-muted-foreground",
      cell: (r) => (r.created_at ? formatTimeAgo(r.created_at) : "—"),
    },
  ];

  const person = personName(user);

  return (
    <div className="space-y-3">
      <PageHeader
        title={person ? `Сайн байна уу, ${person}` : "Тойм"}
        description={
          isStaff
            ? "Платформын зар, компани, агент, багцын тойм"
            : isCompanyAdmin
              ? "Компанийн зар, агент, багцын тойм"
              : "Таны зар, үзэлт, багцын тойм"
        }
        className="mb-0"
        actions={
          <>
            <Button variant="ghost" size="icon-sm" onClick={() => setReloadKey((k) => k + 1)} aria-label="Шинэчлэх">
              <RefreshCw className={loading ? "animate-spin" : undefined} />
            </Button>
            <Button size="sm" asChild>
              <a href={getPostPropertyHref()}>
                <Plus /> Зар нэмэх
              </a>
            </Button>
          </>
        }
      />

      {error ? (
        <Card>
          <CardContent className="py-10 text-center">
            <p className="font-medium">Тойм ачаалахад алдаа гарлаа</p>
            <p className="mt-1 text-xs text-muted-foreground">Холболтоо шалгаад дахин оролдоно уу.</p>
            <Button className="mt-3" variant="outline" size="sm" onClick={() => setReloadKey((k) => k + 1)}>
              Дахин оролдох
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
            {loading && !stats ? (
              Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-[66px] rounded-lg" />)
            ) : (
              <>
                <StatCard
                  icon={FileText}
                  tone="info"
                  label="Нийт зар"
                  value={formatCount(stats?.stats.total_listings ?? 0)}
                  hint={isStaff ? "Платформ дээр" : isCompanyAdmin ? "Компанийн" : "Таны"}
                />
                <StatCard
                  icon={Eye}
                  label="Нийт үзэлт"
                  value={formatCount(stats?.stats.total_views ?? 0)}
                  hint="Бүх зарын"
                />
                <StatCard
                  icon={Crown}
                  tone="warning"
                  label="VIP зар"
                  value={formatCount(stats?.stats.vip_listings ?? 0)}
                  hint="Онцолсон"
                />
                <StatCard
                  icon={CreditCard}
                  tone={packageActive ? "success" : "default"}
                  label="Багц"
                  value={
                    stats?.has_agent_profile
                      ? packageActive
                        ? subscription?.package.name ?? "Идэвхтэй"
                        : "Алга"
                      : "—"
                  }
                  hint={
                    packageActive && daysLeft != null
                      ? `${daysLeft} хоног үлдсэн`
                      : stats?.has_agent_profile
                        ? "Багц сонгоогүй"
                        : "Агент профайлгүй"
                  }
                />
              </>
            )}
          </div>

          <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_340px]">
            <div className="min-w-0 space-y-1.5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold">Сүүлийн зарууд</h2>
                <Button variant="link" size="sm" className="h-6 px-0" asChild>
                  <Link href={listingsHref}>
                    Бүгд <ArrowRight />
                  </Link>
                </Button>
              </div>
              <DataTable
                columns={recentColumns}
                rows={recent}
                rowKey={(r) => r.id}
                loading={loading}
                emptyText="Одоогоор зар алга"
                onRowClick={(r) => router.push(portalPath(portal.basePath, `listings/${r.id}`))}
              />
            </div>

            <div className="space-y-3">
              <Card>
                <CardHeader>
                  <CardTitle>Ангиллаар</CardTitle>
                  <span className="text-xs tabular-nums text-muted-foreground">{formatCount(categoryTotal)}</span>
                </CardHeader>
                <CardContent className="space-y-1 p-2">
                  {PROPERTY_CATEGORIES.map((c) => {
                    const n = byCategory[c.value] ?? 0;
                    const pct = categoryTotal ? Math.round((n / categoryTotal) * 100) : 0;
                    return (
                      <Link
                        key={c.value}
                        href={listingsHref}
                        className="flex items-center gap-2 rounded-md px-2 py-1 hover:bg-muted"
                      >
                        <CategoryIcon value={c.value} className="size-5" />
                        <span className="w-28 truncate text-[13px]">{c.label}</span>
                        <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                          <span className="block h-full rounded-full bg-primary/70" style={{ width: `${pct}%` }} />
                        </span>
                        <span className="w-8 text-right text-xs tabular-nums">{loading ? "…" : n}</span>
                      </Link>
                    );
                  })}
                </CardContent>
              </Card>

              {stats?.has_agent_profile ? (
                <Card>
                  <CardHeader>
                    <CardTitle>Багцын ашиглалт</CardTitle>
                    {subscription ? (
                      <Badge variant={packageActive ? "success" : "muted"}>{subscription.status_display}</Badge>
                    ) : null}
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {subscription ? (
                      <>
                        <div className="flex items-baseline justify-between text-[13px]">
                          <span className="font-medium">{subscription.package.name}</span>
                          <span
                            className={cn(
                              "text-xs",
                              daysLeft != null && daysLeft <= 7 ? "font-medium text-amber-600" : "text-muted-foreground",
                            )}
                          >
                            {daysLeft != null ? `${daysLeft} хоног үлдсэн` : ""}
                          </span>
                        </div>
                        <Meter label="Зар" used={usage?.listings_count ?? 0} max={usage?.max_listings ?? 0} />
                        {usage && usage.max_vip_listings > 0 ? (
                          <Meter label="VIP зар" used={usage.vip_listings_count} max={usage.max_vip_listings} />
                        ) : null}
                      </>
                    ) : (
                      <div className="text-center">
                        <p className="text-[13px] text-muted-foreground">Идэвхтэй багц алга</p>
                        <Button size="sm" className="mt-2" asChild>
                          <Link href={portalPath(portal.basePath, "subscription")}>Багц сонгох</Link>
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ) : null}

              {shortcuts.length ? (
                <Card>
                  <CardHeader>
                    <CardTitle>Удирдлага</CardTitle>
                  </CardHeader>
                  <CardContent className="grid grid-cols-2 gap-1 p-2">
                    {shortcuts.map((s) => (
                      <Link
                        key={s.href}
                        href={s.href}
                        className="flex items-center gap-2 rounded-md px-2 py-1.5 text-[13px] hover:bg-muted"
                      >
                        <s.icon className="size-4 text-muted-foreground" />
                        {s.title}
                      </Link>
                    ))}
                  </CardContent>
                </Card>
              ) : null}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function Meter({ label, used, max }: { label: string; used: number; max: number }) {
  const pct = Math.min(100, Math.round((used / Math.max(max, 1)) * 100));
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs">
        <span className="text-muted-foreground">{label}</span>
        <span className="tabular-nums">
          {formatCount(used)} / {formatCount(max)}
        </span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-muted">
        <div
          className={cn("h-full rounded-full", pct >= 90 ? "bg-amber-500" : "bg-primary")}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
