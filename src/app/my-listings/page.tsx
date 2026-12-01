"use client";

import Image from "next/image";
import Link from "next/link";
import { Suspense, useCallback, useEffect, useState } from "react";
import { Button, Empty, Pagination, Select, Tag, message } from "antd";
import { ArrowLeft, Eye, Plus } from "lucide-react";

import {
  LISTING_STATUS_COLOR,
  formatListingPrice,
  listingCoverUrl,
} from "@/components/dashboard/listingForm";
import { ListingStatusControl } from "@/components/listing/ListingStatusControl";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { AuthLoadingScreen, useRequireAuth } from "@/hooks/useRequireAuth";
import { fetchManageProperties, updateManageProperty } from "@/lib/api";
import { getPostPropertyHref } from "@/lib/auth-routes";
import { useAuth } from "@/providers/AuthProvider";
import type { Property } from "@/types";

function MyListingsContent() {
  const { user, loading: authLoading } = useRequireAuth("/login");
  const { user: authUser } = useAuth();
  const isStaff = Boolean(authUser?.is_staff);

  const [listings, setListings] = useState<Property[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string | undefined>();
  const [statusSavingId, setStatusSavingId] = useState<number | null>(null);

  const load = useCallback(async (p: number, status?: string) => {
    setLoading(true);
    try {
      const data = await fetchManageProperties({
        page: p,
        status,
      });
      setListings(data.results);
      setTotal(data.count);
    } catch {
      message.error("Зарууд ачаалахад алдаа гарлаа");
      setListings([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!user) return;
    void load(page, statusFilter);
  }, [user, page, statusFilter, load]);

  const handleStatusChange = async (property: Property, status: string) => {
    if (status === property.status) return;
    setStatusSavingId(property.id);
    try {
      const updated = await updateManageProperty(property.id, {
        status,
        is_active: status !== "archived",
      });
      setListings((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      message.success(
        status === "sold"
          ? "Зар зарагдсанаар тэмдэглэгдлээ"
          : status === "rented"
            ? "Зар түрээслэгдсэнээр тэмдэглэгдлээ"
            : "Төлөв шинэчлэгдлээ",
      );
    } catch {
      message.error("Төлөв солиход алдаа гарлаа");
    } finally {
      setStatusSavingId(null);
    }
  };

  if (authLoading || !user) {
    return <AuthLoadingScreen />;
  }

  return (
    <div className="bg-[#f4f6f9]">
      <div className="mx-auto max-w-3xl px-4 py-8 md:px-6 md:py-12">
        <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
          <div>
            <Link
              href="/profile"
              className="mb-2 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-[#183E95]"
            >
              <ArrowLeft className="h-4 w-4" />
              Профайл
            </Link>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Миний зарууд</h1>
            <p className="mt-1 text-sm text-slate-500">
              Зараа зарагдсан эсвэл түрээслэгдсэнээр тэмдэглэж болно
            </p>
          </div>
          <Link
            href={getPostPropertyHref()}
            className="inline-flex items-center gap-2 rounded-xl bg-[#183E95] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#152f70]"
          >
            <Plus className="h-4 w-4" />
            Зар нэмэх
          </Link>
        </div>

        <div className="mb-4 flex flex-wrap items-center gap-2">
          <Select
            allowClear
            placeholder="Төлөвөөр шүүх"
            className="w-44"
            value={statusFilter}
            onChange={(v) => {
              setPage(1);
              setStatusFilter(v);
            }}
            options={[
              { value: "active", label: "Идэвхтэй" },
              { value: "sold", label: "Зарагдсан" },
              { value: "rented", label: "Түрээслэгдсэн" },
              { value: "archived", label: "Архив" },
            ]}
          />
          <p className="text-sm text-slate-500">
            {loading ? "..." : `${total.toLocaleString("mn-MN")} зар`}
          </p>
        </div>

        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div
                key={i}
                className="h-36 animate-pulse rounded-2xl bg-white shadow-sm ring-1 ring-slate-200/70"
              />
            ))}
          </div>
        ) : listings.length === 0 ? (
          <div className="rounded-2xl bg-white px-4 py-12 shadow-sm ring-1 ring-slate-200/70">
            <Empty description="Одоогоор зар байхгүй">
              <Link href={getPostPropertyHref()}>
                <Button type="primary">Зар нэмэх</Button>
              </Link>
            </Empty>
          </div>
        ) : (
          <div className="space-y-3">
            {listings.map((property) => {
              const cover = listingCoverUrl(property);
              return (
                <article
                  key={property.id}
                  className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200/70"
                >
                  <div className="flex flex-col gap-4 p-4 sm:flex-row">
                    <div className="relative h-28 w-full shrink-0 overflow-hidden rounded-xl bg-slate-100 sm:h-28 sm:w-36">
                      {cover ? (
                        <Image
                          src={cover}
                          alt=""
                          fill
                          className="object-cover"
                          unoptimized
                          sizes="144px"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-xs text-slate-400">
                          Зураггүй
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h2 className="truncate text-base font-semibold text-slate-900">
                            {property.title}
                          </h2>
                          <p className="mt-0.5 truncate text-sm text-slate-500">
                            {property.official_address}
                          </p>
                          <p className="mt-1 text-sm font-bold text-[#183E95]">
                            {formatListingPrice(property.price)}
                            {property.listing_type === "rent" ? "/сар" : ""}
                          </p>
                        </div>
                        <Tag color={LISTING_STATUS_COLOR[property.status] ?? "default"}>
                          {property.status_display || property.status}
                        </Tag>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span>{property.listing_type_display}</span>
                        <span>·</span>
                        <span>{property.property_type_display}</span>
                        <span>·</span>
                        <span>{property.views_count} үзсэн</span>
                      </div>

                      <div className="mt-3 max-w-sm">
                        <ListingStatusControl
                          status={property.status}
                          listingType={property.listing_type}
                          loading={statusSavingId === property.id}
                          isStaff={isStaff}
                          size="middle"
                          onChange={(next) => void handleStatusChange(property, next)}
                        />
                      </div>

                      {property.status === "active" ? (
                        <Link
                          href={`/properties/${property.id}`}
                          className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-[#183E95] hover:underline"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Нийтэд харах
                        </Link>
                      ) : (
                        <p className="mt-3 text-xs text-slate-400">
                          Энэ төлөвтэй зар нийтийн жагсаалтад харагдахгүй
                        </p>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {total > 12 ? (
          <div className="mt-6 flex justify-center">
            <Pagination
              current={page}
              total={total}
              pageSize={12}
              onChange={setPage}
              showSizeChanger={false}
            />
          </div>
        ) : null}
      </div>
      <SiteFooter />
    </div>
  );
}

export default function MyListingsPage() {
  return (
    <Suspense fallback={<AuthLoadingScreen />}>
      <MyListingsContent />
    </Suspense>
  );
}
