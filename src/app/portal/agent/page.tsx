"use client";

import Link from "next/link";
import { Eye, List, ListChecks, Plus, User } from "lucide-react";
import { useEffect, useState } from "react";

import { StatusDot } from "@/components/erp/ListingStatusSelect";
import { PageHeader } from "@/components/erp/PageHeader";
import { StatCard } from "@/components/erp/StatCard";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getPostPropertyHref } from "@/lib/auth-routes";
import { fetchManageProperties } from "@/lib/api";
import { formatPriceShort } from "@/lib/format";
import { useAuth } from "@/providers/AuthProvider";
import type { Property } from "@/types";

export default function AgentPortalHomePage() {
  const { user } = useAuth();
  const profile = user?.agent_profile;
  const [listings, setListings] = useState<Property[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const collected: Property[] = [];
        let count = 0;
        for (let page = 1; page <= 10; page += 1) {
          const data = await fetchManageProperties({ page, page_size: 100 });
          count = data.count || 0;
          collected.push(...(data.results || []));
          if (!data.next || collected.length >= count) break;
        }
        if (!cancelled) {
          setListings(collected);
          setTotal(count);
        }
      } catch {
        if (!cancelled) {
          setListings([]);
          setTotal(0);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const active = listings.filter((item) => item.status === "active").length;
  const views = listings.reduce((sum, item) => sum + (item.views_count || 0), 0);
  const recent = listings.slice(0, 8);
  const name = profile?.display_label || profile?.display_name || user?.display_name || user?.username || "";
  const avatar = user?.avatar_url || profile?.avatar_url;
  const phones = [user?.phone || profile?.phone, ...(profile?.contact_phones || [])].filter(
    (phone, index, all) => phone && all.indexOf(phone) === index,
  );

  return (
    <div className="space-y-3">
      <PageHeader
        title={`Сайн байна уу, ${name}`}
        description="Профайл, зар, үзэлтээ эндээс харна"
        actions={
          <>
            <Button size="sm" variant="outline" asChild>
              <Link href="/portal/agent/listings">
                <List /> Зарууд
              </Link>
            </Button>
            <Button size="sm" asChild>
              <a href={getPostPropertyHref()}>
                <Plus /> Зар нэмэх
              </a>
            </Button>
          </>
        }
      />

      <div className="grid gap-2 sm:grid-cols-3">
        <StatCard label="Нийт зар" value={loading ? "…" : total} icon={List} />
        <StatCard label="Идэвхтэй" value={loading ? "…" : active} icon={ListChecks} tone="success" />
        <StatCard label="Нийт үзэлт" value={loading ? "…" : views.toLocaleString("mn-MN")} icon={Eye} tone="info" />
      </div>

      <div className="grid gap-3 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>Сүүлийн зарууд</CardTitle>
            <Link href="/portal/agent/listings" className="text-xs font-medium text-primary hover:underline">
              Бүгдийг харах
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            {loading ? (
              <div className="space-y-2 p-3">
                {[0, 1, 2].map((i) => (
                  <Skeleton key={i} className="h-8" />
                ))}
              </div>
            ) : recent.length ? (
              <ul className="divide-y">
                {recent.map((item) => (
                  <li key={item.id}>
                    <Link
                      href={`/portal/agent/listings/${item.id}`}
                      className="flex items-center justify-between gap-3 px-3 py-2 hover:bg-muted/50"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-[13px] font-medium">{item.title}</span>
                        <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
                          <StatusDot status={item.status} /> {item.status_display || item.status} ·{" "}
                          {item.views_count || 0} үзэлт
                        </span>
                      </span>
                      <span className="shrink-0 text-[13px] font-semibold tabular-nums">
                        {formatPriceShort(item.price)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="p-3 text-sm text-muted-foreground">Одоогоор зар алга.</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Профайл</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-primary/10 text-primary">
                {avatar ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={avatar} alt="" className="size-full object-cover" />
                ) : (
                  <User className="size-5" />
                )}
              </div>
              <div className="min-w-0">
                <p className="truncate font-semibold">{name}</p>
                {profile?.title ? <p className="text-xs text-muted-foreground">{profile.title}</p> : null}
                {phones.length ? <p className="text-xs tabular-nums">{phones.join(" · ")}</p> : null}
              </div>
            </div>
            <Button size="sm" variant="outline" className="w-full" asChild>
              <Link href="/portal/agent/profile">Профайл засах</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
