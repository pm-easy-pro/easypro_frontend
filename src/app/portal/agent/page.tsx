"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Button, Card, Col, Row, Statistic, Typography } from "antd";
import { PlusOutlined, UnorderedListOutlined, UserOutlined } from "@ant-design/icons";

import { getPostPropertyHref } from "@/lib/auth-routes";
import { fetchManageProperties } from "@/lib/api";
import { formatPriceShort } from "@/lib/format";
import { useAuth } from "@/providers/AuthProvider";
import type { Property } from "@/types";

const { Title, Paragraph } = Typography;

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
        for (let page = 1; page <= 30; page += 1) {
          const data = await fetchManageProperties({ page });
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
  const recent = listings.slice(0, 5);
  const name =
    profile?.display_label ||
    profile?.display_name ||
    user?.display_name ||
    user?.username ||
    "";
  const avatar = user?.avatar_url || profile?.avatar_url;
  const phones = [
    user?.phone || profile?.phone,
    ...(profile?.contact_phones || []),
  ].filter((phone, index, all) => phone && all.indexOf(phone) === index);

  return (
    <div className="space-y-6">
      <div>
        <Title level={3} className="!mb-1">
          Сайн байна уу, {name}
        </Title>
        <Paragraph type="secondary" className="!mb-0">
          Профайл, зар, үзэлтээ эндээс харна
        </Paragraph>
      </div>

      <Card className="shadow-sm">
        <div className="flex flex-wrap items-center gap-4">
          <div className="relative h-16 w-16 overflow-hidden rounded-2xl bg-[#183E95]/10">
            {avatar ? (
              <Image src={avatar} alt="" fill className="object-cover" unoptimized sizes="64px" />
            ) : (
              <span className="flex h-full items-center justify-center text-[#183E95]">
                <UserOutlined />
              </span>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-lg font-bold text-slate-900">{name}</p>
            {profile?.title ? <p className="text-sm text-slate-500">{profile.title}</p> : null}
            {phones.length ? (
              <p className="mt-1 text-sm font-medium text-slate-700">{phones.join(" · ")}</p>
            ) : null}
          </div>
          <Link href="/portal/agent/profile">
            <Button>Профайл засах</Button>
          </Link>
        </div>
      </Card>

      <Row gutter={[16, 16]}>
        <Col xs={24} sm={8}>
          <Card loading={loading}>
            <Statistic title="Нийт зар" value={total} />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card loading={loading}>
            <Statistic title="Идэвхтэй" value={active} />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card loading={loading}>
            <Statistic title="Нийт үзэлт" value={views} />
          </Card>
        </Col>
      </Row>

      <Card
        className="shadow-sm"
        title="Сүүлийн зарууд"
        extra={
          <Link href="/portal/agent/listings" className="text-sm font-semibold text-[#183E95]">
            Бүгдийг харах
          </Link>
        }
      >
        {loading ? null : recent.length ? (
          <ul className="divide-y divide-slate-100">
            {recent.map((item) => (
              <li key={item.id}>
                <Link
                  href={`/portal/agent/listings/${item.id}`}
                  className="flex items-center justify-between gap-3 py-3 hover:text-[#183E95]"
                >
                  <span className="min-w-0">
                    <span className="block truncate font-medium text-slate-900">{item.title}</span>
                    <span className="text-xs text-slate-500">
                      {item.status_display || item.status} · {item.views_count || 0} үзэлт
                    </span>
                  </span>
                  <span className="shrink-0 text-sm font-semibold text-slate-700">
                    {formatPriceShort(item.price)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-slate-500">Одоогоор зар алга.</p>
        )}
      </Card>

      <div className="flex flex-wrap gap-3">
        <Link href="/portal/agent/listings">
          <Button icon={<UnorderedListOutlined />}>Зарууд</Button>
        </Link>
        <a href={getPostPropertyHref()}>
          <Button type="primary" icon={<PlusOutlined />}>
            Зар нэмэх
          </Button>
        </a>
      </div>
    </div>
  );
}
