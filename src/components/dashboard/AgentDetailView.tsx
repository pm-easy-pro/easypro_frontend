"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Building2, ExternalLink, Mail, MapPin, Phone, User } from "lucide-react";
import { useEffect, useState } from "react";

import { formatListingPrice } from "@/components/dashboard/listingForm";
import { DataTable, type Column } from "@/components/erp/DataTable";
import { StatusDot } from "@/components/erp/ListingStatusSelect";
import { PageHeader } from "@/components/erp/PageHeader";
import { StatCard } from "@/components/erp/StatCard";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  fetchManageAgent,
  fetchManageAgents,
  fetchManageCompany,
  fetchManageProperties,
} from "@/lib/api";
import { formatTimeAgo } from "@/lib/format";
import { getMainSiteUrl } from "@/lib/portals";
import { categoryShortLabel } from "@/lib/property-categories";
import { portalPath, usePortal } from "@/providers/PortalProvider";
import type { Agent, Property } from "@/types";

const PAGE_SIZE = 20;

const nameOf = (a: Agent) =>
  a.agent_type === "organization"
    ? a.company_name || a.display_label
    : [a.title, a.display_name || a.display_label].filter(Boolean).join(" ");

function InfoRow({ icon: Icon, children }: { icon: typeof Phone; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2 text-[13px]">
      <Icon className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
      <span className="min-w-0 break-words">{children}</span>
    </div>
  );
}

/** Dashboard дотор агент эсвэл компанийн дэлгэрэнгүй: мэдээлэл, зарууд, (компанид) агентууд. */
export function AgentDetailView({ id, kind }: { id: number; kind: "agent" | "company" }) {
  const router = useRouter();
  const portal = usePortal();
  const [entity, setEntity] = useState<Agent | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [members, setMembers] = useState<Agent[]>([]);
  const [listings, setListings] = useState<Property[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loadingListings, setLoadingListings] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (kind === "company" ? fetchManageCompany(id) : fetchManageAgent(id))
      .then((data) => !cancelled && setEntity(data))
      .catch(() => !cancelled && setError("Мэдээлэл олдсонгүй эсвэл харах эрхгүй байна."));
    if (kind === "company") {
      fetchManageAgents()
        .then((all) => !cancelled && setMembers(all.filter((a) => (a.organization ?? a.organization_detail?.id) === id)))
        .catch(() => undefined);
    }
    return () => {
      cancelled = true;
    };
  }, [id, kind]);

  useEffect(() => {
    let cancelled = false;
    fetchManageProperties({
      page,
      page_size: PAGE_SIZE,
      ...(kind === "company" ? { organization: id } : { agent: id }),
    })
      .then((data) => {
        if (cancelled) return;
        setListings(data.results);
        setTotal(data.count);
      })
      .catch(() => undefined)
      .finally(() => !cancelled && setLoadingListings(false));
    return () => {
      cancelled = true;
    };
  }, [id, kind, page]);

  const backHref = portalPath(portal.basePath, kind === "company" ? "companies" : "agents");

  if (error) {
    return (
      <div className="rounded-lg border bg-card p-4">
        <p className="font-semibold">{error}</p>
        <Button size="sm" variant="outline" className="mt-3" asChild>
          <Link href={backHref}>
            <ArrowLeft /> Буцах
          </Link>
        </Button>
      </div>
    );
  }

  const activeCount = listings.filter((l) => l.status === "active").length;
  const views = listings.reduce((s, l) => s + (l.views_count || 0), 0);

  const listingColumns: Column<Property>[] = [
    { key: "id", header: "#", className: "w-12 tabular-nums text-muted-foreground", cell: (r) => r.id },
    {
      key: "title",
      header: "Зар",
      className: "max-w-[340px]",
      cell: (r) => (
        <Link
          href={portalPath(portal.basePath, `listings/${r.id}`)}
          className="block truncate font-medium text-primary hover:underline"
        >
          {r.title}
        </Link>
      ),
    },
    {
      key: "cat",
      header: "Ангилал",
      cell: (r) => (
        <span>
          {categoryShortLabel(r.property_type, r.property_type)}
          <span className="text-muted-foreground"> · {r.listing_type === "rent" ? "Түрээс" : "Зарна"}</span>
        </span>
      ),
    },
    {
      key: "price",
      header: "Үнэ",
      align: "right",
      cell: (r) => <span className="tabular-nums">{formatListingPrice(r.price)}</span>,
    },
    ...(kind === "company"
      ? [
          {
            key: "agent",
            header: "Агент",
            cell: (r: Property) => (
              <span className="text-muted-foreground">{r.agent_detail?.display_label || "—"}</span>
            ),
          },
        ]
      : []),
    {
      key: "status",
      header: "Төлөв",
      cell: (r) => (
        <span className="inline-flex items-center gap-1.5">
          <StatusDot status={r.status} /> {r.status_display || r.status}
        </span>
      ),
    },
    {
      key: "date",
      header: "Огноо",
      cell: (r) => <span className="text-muted-foreground">{formatTimeAgo(r.created_at)}</span>,
    },
  ];

  const memberColumns: Column<Agent>[] = [
    {
      key: "name",
      header: "Агент",
      cell: (r) => (
        <Link
          href={portalPath(portal.basePath, `agents/${r.id}`)}
          className="font-medium text-primary hover:underline"
        >
          {nameOf(r)}
        </Link>
      ),
    },
    { key: "phone", header: "Утас", cell: (r) => <span className="tabular-nums">{r.phone || "—"}</span> },
    {
      key: "status",
      header: "Гишүүнчлэл",
      cell: (r) =>
        r.membership_status === "pending" ? (
          <Badge variant="warning">Хүлээгдэж буй</Badge>
        ) : r.membership_status === "denied" ? (
          <Badge variant="destructive">Татгалзсан</Badge>
        ) : (
          <Badge variant="success">Идэвхтэй</Badge>
        ),
    },
  ];

  return (
    <div className="space-y-3">
      <PageHeader
        title={entity ? nameOf(entity) : <Skeleton className="h-6 w-48" />}
        description={kind === "company" ? "Компанийн дэлгэрэнгүй" : "Агентын дэлгэрэнгүй"}
        actions={
          <>
            <Button size="sm" variant="outline" onClick={() => router.push(backHref)}>
              <ArrowLeft /> Буцах
            </Button>
            <Button size="sm" variant="outline" asChild>
              <a href={getMainSiteUrl(`/agents/${id}`)} target="_blank" rel="noreferrer">
                <ExternalLink /> Нийтийн профайл
              </a>
            </Button>
          </>
        }
      />

      <div className="grid gap-3 lg:grid-cols-3">
        <Card>
          <CardContent className="space-y-3 py-4">
            {entity ? (
              <>
                <div className="flex items-center gap-3">
                  <Avatar className="size-12 rounded-lg">
                    {entity.avatar_url ? <AvatarImage src={entity.avatar_url} alt="" /> : null}
                    <AvatarFallback className="rounded-lg">
                      {kind === "company" ? <Building2 className="size-5" /> : <User className="size-5" />}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{nameOf(entity)}</p>
                    <div className="mt-0.5 flex flex-wrap gap-1">
                      {entity.is_verified ? <Badge variant="info">Баталгаажсан</Badge> : null}
                      {entity.is_active === false ? <Badge variant="muted">Идэвхгүй</Badge> : null}
                      {entity.membership_status_display && kind === "agent" ? (
                        <Badge variant="outline">{entity.membership_status_display}</Badge>
                      ) : null}
                    </div>
                  </div>
                </div>
                <div className="space-y-1.5">
                  {entity.phone ? <InfoRow icon={Phone}>{[entity.phone, ...(entity.contact_phones || [])].join(" · ")}</InfoRow> : null}
                  {entity.email ? <InfoRow icon={Mail}>{entity.email}</InfoRow> : null}
                  {entity.address ? <InfoRow icon={MapPin}>{entity.address}</InfoRow> : null}
                  {kind === "agent" && entity.organization_name ? (
                    <InfoRow icon={Building2}>
                      {portal.mode === "staff" && entity.organization ? (
                        <Link
                          href={portalPath(portal.basePath, `companies/${entity.organization}`)}
                          className="text-primary hover:underline"
                        >
                          {entity.organization_name}
                        </Link>
                      ) : (
                        entity.organization_name
                      )}
                    </InfoRow>
                  ) : null}
                  {kind === "company" && entity.admin?.username ? (
                    <InfoRow icon={User}>Admin: {entity.admin.username}</InfoRow>
                  ) : null}
                </div>
                {entity.bio ? <p className="border-t pt-3 text-xs text-muted-foreground">{entity.bio}</p> : null}
              </>
            ) : (
              <div className="space-y-2">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-4 w-1/2" />
              </div>
            )}
          </CardContent>
        </Card>

        <div className="grid gap-2 sm:grid-cols-3 lg:col-span-2 lg:content-start">
          <StatCard label="Нийт зар" value={loadingListings ? "…" : total} />
          <StatCard
            label={total > PAGE_SIZE ? "Идэвхтэй (энэ хуудсанд)" : "Идэвхтэй"}
            value={loadingListings ? "…" : activeCount}
            tone="success"
          />
          {kind === "company" ? (
            <StatCard label="Агент" value={entity?.member_count ?? members.length} tone="info" />
          ) : (
            <StatCard label="Үзэлт" value={loadingListings ? "…" : views.toLocaleString("mn-MN")} tone="info" />
          )}
        </div>
      </div>

      {kind === "company" ? (
        <Card>
          <CardHeader>
            <CardTitle>Агентууд</CardTitle>
            <span className="text-xs text-muted-foreground">{members.length}</span>
          </CardHeader>
          <CardContent className="p-0">
            <DataTable
              className="rounded-none border-0 shadow-none"
              columns={memberColumns}
              rows={members}
              rowKey={(r) => r.id}
              emptyText="Агент алга"
            />
          </CardContent>
        </Card>
      ) : null}

      <div>
        <h2 className="mb-2 text-sm font-semibold">Зарууд</h2>
        <DataTable
          columns={listingColumns}
          rows={listings}
          rowKey={(r) => r.id}
          loading={loadingListings}
          emptyText="Зар алга"
          onRowClick={(r) => router.push(portalPath(portal.basePath, `listings/${r.id}`))}
          page={page}
          pageSize={PAGE_SIZE}
          total={total}
          onPageChange={setPage}
        />
      </div>
    </div>
  );
}
