"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Eye, FileText, Plus, RefreshCw, Rocket } from "lucide-react";
import { Suspense, useCallback, useEffect, useState } from "react";

import { PromoteDialog } from "@/components/billing/PromoteDialog";
import { ListingFormModal } from "@/components/dashboard/ListingFormModal";
import { formatListingPrice, listingCoverUrl, LISTING_STATUS_OPTIONS } from "@/components/dashboard/listingForm";
import { type Column, DataTable } from "@/components/erp/DataTable";
import { FilterSelect } from "@/components/erp/FilterSelect";
import { ListingStatusSelect } from "@/components/erp/ListingStatusSelect";
import { PageHeader } from "@/components/erp/PageHeader";
import { SearchInput } from "@/components/erp/SearchInput";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/sonner";
import { getPostPropertyHref } from "@/lib/auth-routes";
import { fetchManageProperties, renewListing, updateManageProperty } from "@/lib/api";
import { categoryLabel, categoryShortLabel, PROPERTY_CATEGORIES } from "@/lib/property-categories";
import { promoActiveUntil } from "@/lib/pricing";
import { apiErrorMessage } from "@/lib/utils";
import { useAuth } from "@/providers/AuthProvider";
import { portalPath, usePortal } from "@/providers/PortalProvider";
import type { Property } from "@/types";

const PAGE_SIZE = 25;

const LISTING_TYPE_OPTIONS = [
  { value: "sell", label: "Зарна" },
  { value: "rent", label: "Түрээс" },
];

export default function DashboardListingsPage() {
  return (
    <Suspense fallback={null}>
      <ListingsView />
    </Suspense>
  );
}

function ListingsView() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  // Цэсний дэд холбоосоор ирэх шүүлтүүр: ?type=, ?internal=1, ?older=30
  const propertyType = searchParams.get("type") || undefined;
  const internalOnly = searchParams.get("internal") === "1";
  const olderThan = Number(searchParams.get("older")) || undefined;
  const { user } = useAuth();
  const portal = usePortal();
  const isStaff = Boolean(user?.is_staff);
  const isCompanyAdmin = Boolean(user?.is_company_admin);

  const [listings, setListings] = useState<Property[]>([]);
  const [total, setTotal] = useState(0);
  // Цэсээр шүүлтүүр солигдоход хуудсыг 1 рүү буцаана.
  const viewKey = `${propertyType}|${internalOnly}|${olderThan}`;
  const [pageState, setPageState] = useState({ key: viewKey, page: 1 });
  const page = pageState.key === viewKey ? pageState.page : 1;
  const setPage = useCallback((p: number) => setPageState({ key: viewKey, page: p }), [viewKey]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<string>();
  const [listingType, setListingType] = useState<string>();
  const [createOpen, setCreateOpen] = useState(false);
  const [savingId, setSavingId] = useState<number | null>(null);
  const [promoting, setPromoting] = useState<Property | null>(null);

  const detailHref = (id: number) => portalPath(portal.basePath, `listings/${id}`);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchManageProperties({
        page,
        page_size: PAGE_SIZE,
        search: query || undefined,
        status,
        listing_type: listingType,
        property_type: propertyType,
        internal: internalOnly || undefined,
        older_than_days: olderThan,
      });
      setListings(data.results);
      setTotal(data.count);
    } catch {
      toast.error("Зарууд ачаалахад алдаа гарлаа");
    } finally {
      setLoading(false);
    }
  }, [page, query, status, listingType, propertyType, internalOnly, olderThan]);

  useEffect(() => {
    if (user) void load();
  }, [load, user]);

  const resetPage = <T,>(setter: (v: T) => void) => (v: T) => {
    setPage(1);
    setter(v);
  };

  const handleStatusChange = async (property: Property, next: string) => {
    if (next === property.status) return;
    setSavingId(property.id);
    try {
      const updated = await updateManageProperty(property.id, {
        status: next,
        is_active: next !== "archived",
      });
      setListings((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      toast.success("Төлөв шинэчлэгдлээ");
    } catch {
      toast.error("Төлөв солиход алдаа гарлаа");
    } finally {
      setSavingId(null);
    }
  };

  const handleRenew = async (property: Property) => {
    setSavingId(property.id);
    try {
      const res = await renewListing(property.id);
      toast.success(res.message);
      await load();
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setSavingId(null);
    }
  };

  const columns: Column<Property>[] = [
    {
      key: "id",
      header: "#",
      className: "w-12 tabular-nums text-muted-foreground",
      cell: (r) => r.id,
    },
    {
      key: "title",
      header: "Зар",
      className: "max-w-[360px]",
      cell: (r) => {
        const src = listingCoverUrl(r);
        return (
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="relative block h-8 w-11 shrink-0 overflow-hidden rounded bg-muted">
              {src ? <Image src={src} alt="" fill className="object-cover" unoptimized sizes="44px" /> : null}
            </span>
            <div className="min-w-0">
              <Link href={detailHref(r.id)} className="block truncate font-medium text-primary hover:underline">
                {r.title}
              </Link>
              <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
                {r.is_vip && <Badge variant="warning">VIP</Badge>}
                {r.is_featured && !r.is_vip && <Badge variant="warning">Онцгой</Badge>}
                {r.is_urgent && <Badge variant="destructive">Яаралтай</Badge>}
                {r.expires_at && !promoActiveUntil(r.expires_at) && (
                  <Badge variant="destructive">Хугацаа дууссан</Badge>
                )}
                {r.is_verified && <Badge variant="info">Баталгаажсан</Badge>}
                {(r.visibility_scopes || []).includes("public") ? null : <Badge variant="muted">Дотоод</Badge>}
                <span className="truncate">{r.official_address}</span>
              </div>
            </div>
          </div>
        );
      },
    },
    {
      key: "category",
      header: "Ангилал",
      cell: (r) => (
        <span className="text-[13px]">
          {categoryShortLabel(r.property_type, r.property_type_display)}
          <span className="ml-1 text-muted-foreground">· {r.listing_type === "rent" ? "Түрээс" : "Зарна"}</span>
        </span>
      ),
    },
    {
      key: "area",
      header: "Талбай",
      align: "right",
      className: "tabular-nums",
      cell: (r) => `${Number(r.area_m2).toLocaleString("en-US")} м²`,
    },
    {
      key: "price",
      header: "Үнэ",
      align: "right",
      className: "tabular-nums font-medium",
      cell: (r) => formatListingPrice(r.price),
    },
    {
      key: "owner",
      header: "Нийтэлсэн",
      className: "max-w-40 truncate text-muted-foreground",
      cell: (r) => r.agent_detail?.display_label || r.posted_by_detail?.username || "—",
    },
    {
      key: "views",
      header: <Eye className="inline size-3.5" />,
      align: "right",
      className: "tabular-nums text-muted-foreground",
      cell: (r) => r.views_count,
    },
    {
      key: "status",
      header: "Төлөв",
      cell: (r) => (
        <ListingStatusSelect
          status={r.status}
          isStaff={isStaff}
          loading={savingId === r.id}
          onChange={(next) => void handleStatusChange(r, next)}
        />
      ),
    },
    {
      key: "promote",
      header: "",
      className: "w-px whitespace-nowrap",
      cell: (r) => {
        const expired = Boolean(r.expires_at && !promoActiveUntil(r.expires_at));
        return (
          <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
            {expired ? (
              <Button
                size="xs"
                variant="outline"
                disabled={savingId === r.id}
                onClick={() => void handleRenew(r)}
              >
                Сунгах
              </Button>
            ) : r.status === "active" ? (
              <Button size="xs" variant="outline" onClick={() => setPromoting(r)}>
                <Rocket /> Сурталчлах
              </Button>
            ) : null}
          </div>
        );
      },
    },
  ];

  return (
    <div>
      <PageHeader
        title={
          internalOnly
            ? "Дотоод зарууд"
            : olderThan
              ? "1 сараас дээш болсон зарууд"
              : propertyType
                ? `Зарууд · ${categoryLabel(propertyType)}`
                : "Зарууд"
        }
        description={
          isStaff
            ? "Платформын бүх зар"
            : isCompanyAdmin
              ? "Өөрийн компанийн агентуудын зар"
              : "Өөрийн зарууд"
        }
        actions={
          <>
            <Button variant="outline" size="sm" asChild>
              <a href={getPostPropertyHref()}>
                <FileText /> Дэлгэрэнгүй форм
              </a>
            </Button>
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              <Plus /> Шинэ зар
            </Button>
          </>
        }
      />

      <DataTable
        columns={columns}
        rows={listings}
        rowKey={(r) => r.id}
        loading={loading}
        emptyText="Зар олдсонгүй"
        onRowClick={(r) => router.push(detailHref(r.id))}
        page={page}
        pageSize={PAGE_SIZE}
        total={total}
        onPageChange={setPage}
        toolbar={
          <>
            <SearchInput value={query} onSearch={resetPage(setQuery)} placeholder="Гарчиг, хаяг..." />
            <FilterSelect
              placeholder="Ангилал"
              value={propertyType}
              onChange={(v) => {
                setPage(1);
                const next = new URLSearchParams(searchParams.toString());
                if (v) next.set("type", v);
                else next.delete("type");
                const qs = next.toString();
                router.replace(qs ? `${pathname}?${qs}` : pathname);
              }}
              options={PROPERTY_CATEGORIES.map(({ value, label }) => ({ value, label }))}
            />
            <FilterSelect
              placeholder="Төрөл"
              value={listingType}
              onChange={resetPage(setListingType)}
              options={LISTING_TYPE_OPTIONS}
            />
            <FilterSelect
              placeholder="Төлөв"
              value={status}
              onChange={resetPage(setStatus)}
              options={LISTING_STATUS_OPTIONS}
            />
            <Button
              variant="ghost"
              size="icon-sm"
              className="ml-auto"
              onClick={() => void load()}
              aria-label="Шинэчлэх"
            >
              <RefreshCw className={loading ? "animate-spin" : undefined} />
            </Button>
          </>
        }
      />

      <PromoteDialog
        property={promoting}
        open={promoting !== null}
        onOpenChange={(o) => !o && setPromoting(null)}
        onDone={(msg) => {
          toast.success(msg);
          void load();
        }}
      />

      <ListingFormModal
        open={createOpen}
        editing={null}
        isStaff={isStaff}
        isCompanyAdmin={isCompanyAdmin}
        onClose={() => setCreateOpen(false)}
        onSaved={() => void load()}
      />
    </div>
  );
}
