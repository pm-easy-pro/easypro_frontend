"use client";

import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Archive, ArrowLeft, ExternalLink, Pencil } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";

import { ListingFormModal } from "@/components/dashboard/ListingFormModal";
import { ListingViewAnalytics } from "@/components/dashboard/ListingViewAnalytics";
import {
  closedStatusForListing,
  closedStatusLabel,
  formatListingPrice,
} from "@/components/dashboard/listingForm";
import { ConfirmButton } from "@/components/erp/ConfirmButton";
import { ListingStatusSelect } from "@/components/erp/ListingStatusSelect";
import { PageHeader } from "@/components/erp/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/sonner";
import { deleteManageProperty, fetchManageProperty, updateManageProperty } from "@/lib/api";
import { showsRoomCount, specDisplaySections } from "@/lib/category-specs";
import { formatDistrict, formatFloor } from "@/lib/format";
import { getLandRightLabel, getLandUseLabel } from "@/lib/land-options";
import { categoryLabel } from "@/lib/property-categories";
import { useAuth } from "@/providers/AuthProvider";
import { portalPath, usePortal } from "@/providers/PortalProvider";
import type { Property } from "@/types";
import { propertyPath } from "@/lib/propertyUrl";

type Row = [string, React.ReactNode];

function FactGrid({ rows, single }: { rows: Row[]; single?: boolean }) {
  const visible = rows.filter(([, v]) => v !== null && v !== undefined && v !== "" && v !== "—");
  if (!visible.length) return null;
  return (
    <dl className={`grid grid-cols-1 border-t ${single ? "" : "sm:grid-cols-2"}`}>
      {visible.map(([label, value]) => (
        <div
          key={label}
          className={`flex items-baseline justify-between gap-3 border-b px-4 py-1.5 ${single ? "" : "sm:odd:border-r"}`}
        >
          <dt className="text-xs text-muted-foreground">{label}</dt>
          <dd className="text-right text-[13px] font-medium">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

const yesNo = (v?: boolean) => (v ? "Тийм" : null);

export default function DashboardListingDetailPage() {
  const params = useParams();
  const router = useRouter();
  const portal = usePortal();
  const { user } = useAuth();
  const isStaff = Boolean(user?.is_staff);
  const isCompanyAdmin = Boolean(user?.is_company_admin);
  const id = Number(params.id);

  const [property, setProperty] = useState<Property | null>(null);
  const [loading, setLoading] = useState(true);
  const [editOpen, setEditOpen] = useState(false);
  const [statusSaving, setStatusSaving] = useState(false);
  const [activeImage, setActiveImage] = useState(0);

  const listHref = portalPath(portal.basePath, "listings");

  const load = useCallback(async () => {
    if (!id || Number.isNaN(id)) return;
    setLoading(true);
    try {
      setProperty(await fetchManageProperty(id));
    } catch {
      toast.error("Зар олдсонгүй эсвэл хандах эрхгүй");
      setProperty(null);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  const gallery = useMemo(() => {
    if (!property) return [];
    const urls = [property.thumbnail_url, ...(property.images || [])].filter((u): u is string => Boolean(u));
    return Array.from(new Set(urls));
  }, [property]);

  const handleArchive = async () => {
    if (!property) return;
    try {
      await deleteManageProperty(property.id);
      toast.success("Зар архивлагдлаа");
      router.push(listHref);
    } catch {
      toast.error("Архивлахад алдаа гарлаа");
    }
  };

  const handleStatusChange = async (status: string) => {
    if (!property || status === property.status) return;
    setStatusSaving(true);
    try {
      const updated = await updateManageProperty(property.id, { status, is_active: status !== "archived" });
      setProperty(updated);
      toast.success("Төлөв шинэчлэгдлээ");
    } catch {
      toast.error("Төлөв солиход алдаа гарлаа");
    } finally {
      setStatusSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-10 w-1/2" />
        <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_320px]">
          <Skeleton className="h-80" />
          <Skeleton className="h-80" />
        </div>
      </div>
    );
  }

  if (!property) {
    return (
      <Card>
        <CardContent className="py-10 text-center">
          <p className="font-medium">Зар олдсонгүй</p>
          <Button variant="link" asChild>
            <Link href={listHref}>
              <ArrowLeft /> Жагсаалт руу буцах
            </Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  const isLand = property.property_type === "land";
  const scopes = property.visibility_scopes || [];
  const specSections = specDisplaySections(property.property_type, property.specs);
  const closed = closedStatusForListing(property.listing_type);
  const canClose = property.status === "active" || property.status === "pending";

  const mainFacts: Row[] = [
    ["Үнэ", formatListingPrice(property.price)],
    ["Зарын төрөл", property.listing_type_display || property.listing_type],
    ["Ангилал", categoryLabel(property.property_type, property.property_type_display)],
    ["Талбай", `${Number(property.area_m2).toLocaleString("en-US")} м²`],
    ["Өрөө", showsRoomCount(property.property_type) ? property.room_count : null],
    ["Үзсэн", property.views_count],
    ["Зар дээрх утас", property.contact_phone || null],
    ["Нийтэлсэн", property.agent_detail?.display_label || property.posted_by_detail?.username || null],
  ];

  const detailFacts: Row[] = isLand
    ? [
        ["Нэгж талбар", property.parcel_number || null],
        ["Эрхийн төрөл", property.land_right_type ? getLandRightLabel(property.land_right_type) : null],
        ["Ашиглалт", property.land_use_type ? getLandUseLabel(property.land_use_type) : null],
        ["Объект", property.has_object ? "Объекттэй" : "Объектгүй"],
      ]
    : [
        ["Дүүрэг", property.location_detail?.district_display || formatDistrict(property.district)],
        ["Нөхцөл", property.condition_display || property.condition],
        ["Давхар", formatFloor(property.floor, property.total_floor) || null],
        ["Баригдсан он", property.year_built ?? null],
        ["Барилгын хийц", property.building_type || null],
        ["Угаалгын өрөө", property.bathroom_count ?? null],
        ["Цонх", property.window_count ?? null],
        ["Гараж", yesNo(property.garage)],
        ["Тагт", yesNo(property.balcony)],
        ["Тавилгатай", yesNo(property.furnished)],
        ["Лифт", yesNo(property.has_elevator)],
      ];

  return (
    <div className="space-y-3">
      <PageHeader
        title={
          <span className="flex items-center gap-2">
            <Button variant="ghost" size="icon-sm" onClick={() => router.push(listHref)} aria-label="Буцах">
              <ArrowLeft />
            </Button>
            <span className="truncate">{property.title}</span>
          </span>
        }
        description={
          <span className="pl-9">
            #{property.id} · {property.official_address}
            {property.unofficial_addresses?.[0] ? ` · ${property.unofficial_addresses[0]}` : ""}
          </span>
        }
        className="mb-0"
        actions={
          <>
            <Button variant="outline" size="sm" asChild>
              <a href={propertyPath(property)} target="_blank" rel="noreferrer">
                <ExternalLink /> Нийтэд харах
              </a>
            </Button>
            <ConfirmButton
              title="Зар архивлах"
              description={`«${property.title}» зарыг архивлах уу? Нийтийн хайлтаас хасагдана.`}
              confirmLabel="Архивлах"
              destructive
              onConfirm={handleArchive}
            >
              <Button variant="outline" size="sm" className="text-destructive">
                <Archive /> Архивлах
              </Button>
            </ConfirmButton>
            <Button size="sm" onClick={() => setEditOpen(true)}>
              <Pencil /> Засах
            </Button>
          </>
        }
      />

      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-3">
          <Card className="overflow-hidden">
            <div className="grid gap-0 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
              <div className="relative aspect-[4/3] bg-muted">
                {gallery[activeImage] ? (
                  <Image src={gallery[activeImage]} alt={property.title} fill className="object-cover" unoptimized sizes="40vw" />
                ) : (
                  <div className="flex h-full items-center justify-center text-xs text-muted-foreground">Зураг байхгүй</div>
                )}
                {gallery.length > 1 ? (
                  <div className="absolute inset-x-2 bottom-2 flex gap-1 overflow-x-auto">
                    {gallery.map((src, i) => (
                      <button
                        key={src}
                        type="button"
                        onClick={() => setActiveImage(i)}
                        className={`relative h-10 w-14 shrink-0 overflow-hidden rounded border-2 ${
                          i === activeImage ? "border-white" : "border-transparent opacity-70"
                        }`}
                      >
                        <Image src={src} alt="" fill className="object-cover" unoptimized sizes="56px" />
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
              <div className="flex flex-col">
                <div className="px-4 py-2.5 text-sm font-semibold">Үндсэн мэдээлэл</div>
                <FactGrid rows={mainFacts} single />
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Дэлгэрэнгүй</CardTitle>
            </CardHeader>
            <FactGrid rows={detailFacts} />
            {specSections.map((section) => (
              <div key={section.title}>
                <p className="bg-muted/50 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  {section.title}
                </p>
                <FactGrid rows={section.rows.map((r) => [r.label, r.value] as Row)} />
              </div>
            ))}
            <CardContent>
              <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Тайлбар</p>
              <p className="whitespace-pre-wrap text-[13px] leading-relaxed">
                {property.description || "Тайлбар байхгүй"}
              </p>
            </CardContent>
          </Card>

          {isStaff ? <ListingViewAnalytics propertyId={property.id} /> : null}
        </div>

        <div className="space-y-3">
          <Card>
            <CardHeader>
              <CardTitle>Төлөв</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <ListingStatusSelect
                status={property.status}
                isStaff={isStaff}
                loading={statusSaving}
                className="w-full"
                onChange={handleStatusChange}
              />
              <div className="flex flex-wrap gap-1.5">
                {canClose ? (
                  <Button size="sm" variant="secondary" disabled={statusSaving} onClick={() => void handleStatusChange(closed)}>
                    {closedStatusLabel(property.listing_type)} болгох
                  </Button>
                ) : null}
                {property.status !== "active" && property.status !== "archived" ? (
                  <Button size="sm" variant="secondary" disabled={statusSaving} onClick={() => void handleStatusChange("active")}>
                    Идэвхжүүлэх
                  </Button>
                ) : null}
              </div>
              <div className="flex flex-wrap gap-1">
                {property.is_vip && <Badge variant="warning">VIP</Badge>}
                {property.is_verified ? <Badge variant="info">Баталгаажсан</Badge> : <Badge variant="muted">Баталгаажаагүй</Badge>}
                {property.is_active === false && <Badge variant="muted">Идэвхгүй</Badge>}
                {scopes.includes("public") && <Badge variant="success">Нийтэд</Badge>}
                {scopes.includes("company") && <Badge variant="outline">Компани дотор</Badge>}
                {scopes.includes("network") && <Badge variant="outline">Сүлжээ</Badge>}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Огноо</CardTitle>
            </CardHeader>
            <FactGrid
              single
              rows={[
                ["Үүсгэсэн", property.created_at ? new Date(property.created_at).toLocaleString("mn-MN") : null],
                ["Шинэчилсэн", property.updated_at ? new Date(property.updated_at).toLocaleString("mn-MN") : null],
              ]}
            />
          </Card>
        </div>
      </div>

      <ListingFormModal
        open={editOpen}
        editing={property}
        isStaff={isStaff}
        isCompanyAdmin={isCompanyAdmin}
        onClose={() => setEditOpen(false)}
        onSaved={(saved) => setProperty(saved)}
      />
    </div>
  );
}
