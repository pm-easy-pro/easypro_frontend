"use client";

import { useEffect, useMemo, useState } from "react";

import { type Column, DataTable } from "@/components/erp/DataTable";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { fetchPropertyViewers } from "@/lib/api";
import type { PropertyViewerRow, PropertyViewersAnalytics } from "@/types";

function formatDateTime(value: string | null | undefined) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("mn-MN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function DailyBars({ daily }: { daily: { date: string; count: number }[] }) {
  const max = useMemo(() => Math.max(1, ...daily.map((d) => d.count)), [daily]);
  return (
    <div>
      <p className="mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Сүүлийн 30 хоног</p>
      <div className="flex h-16 items-end gap-0.5">
        {daily.map((d) => (
          <div
            key={d.date}
            title={`${d.date}: ${d.count}`}
            className="min-w-0 flex-1 rounded-t-sm bg-primary"
            style={{
              height: `${Math.max(d.count > 0 ? 8 : 3, Math.round((d.count / max) * 100))}%`,
              opacity: d.count ? 0.8 : 0.12,
            }}
          />
        ))}
      </div>
    </div>
  );
}

export function ListingViewAnalytics({ propertyId }: { propertyId: number }) {
  const [data, setData] = useState<PropertyViewersAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    void fetchPropertyViewers(propertyId)
      .then((res) => !cancelled && setData(res))
      .catch(() => !cancelled && setData(null))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [propertyId]);

  const viewers = useMemo(
    () => [...(data?.viewers || [])].sort((a, b) => b.view_count - a.view_count),
    [data],
  );
  const pageSize = 10;
  const pageRows = viewers.slice((page - 1) * pageSize, page * pageSize);
  const summary = data?.summary;

  const columns: Column<PropertyViewerRow>[] = [
    {
      key: "who",
      header: "Хэн",
      cell: (r) => (
        <span className="inline-flex items-center gap-1.5">
          {r.display_name}
          <Badge variant={r.is_anonymous ? "muted" : "info"}>{r.is_anonymous ? "Зочин" : "Нэвтэрсэн"}</Badge>
        </span>
      ),
    },
    { key: "phone", header: "Утас", cell: (r) => r.phone || "—" },
    { key: "views", header: "Үзэлт", align: "right", className: "tabular-nums", cell: (r) => r.view_count },
    { key: "7d", header: "7 хоног", align: "right", className: "tabular-nums", cell: (r) => r.views_last_7_days },
    { key: "first", header: "Анх", className: "text-muted-foreground", cell: (r) => formatDateTime(r.first_viewed_at) },
    { key: "last", header: "Сүүлд", className: "text-muted-foreground", cell: (r) => formatDateTime(r.last_viewed_at) },
  ];

  const kpis = summary
    ? [
        ["Нийт үзэлт", summary.total_views],
        ["Өвөрмөц", summary.unique_viewers],
        ["Нэвтэрсэн", summary.authenticated_viewers],
        ["Зочин", summary.anonymous_viewers],
        ["7 хоног", summary.views_last_7_days],
        ["30 хоног", summary.views_last_30_days],
      ]
    : [];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Үзэлтийн шинжилгээ</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {loading && !data ? (
          <Skeleton className="h-24" />
        ) : summary ? (
          <>
            <div className="grid grid-cols-3 divide-x rounded-md border md:grid-cols-6">
              {kpis.map(([label, value]) => (
                <div key={label} className="px-3 py-2">
                  <p className="text-[11px] text-muted-foreground">{label}</p>
                  <p className="text-base font-semibold tabular-nums">{Number(value).toLocaleString("en-US")}</p>
                </div>
              ))}
            </div>
            {data?.daily?.length ? <DailyBars daily={data.daily} /> : null}
            <DataTable
              columns={columns}
              rows={pageRows}
              rowKey={(r) => r.viewer_key}
              emptyText="Үзэлт бүртгэгдээгүй"
              page={page}
              pageSize={pageSize}
              total={viewers.length}
              onPageChange={setPage}
            />
          </>
        ) : (
          <p className="text-[13px] text-muted-foreground">Үзэлтийн мэдээлэл ачаалахад алдаа гарлаа</p>
        )}
      </CardContent>
    </Card>
  );
}
