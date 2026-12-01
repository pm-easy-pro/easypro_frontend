"use client";

import { EyeOutlined, TeamOutlined, UserOutlined } from "@ant-design/icons";
import { Card, Col, Row, Statistic, Table, Tag, Typography } from "antd";
import type { ColumnsType } from "antd/es/table";
import { useEffect, useMemo, useState } from "react";

import { fetchPropertyViewers } from "@/lib/api";
import type { PropertyViewerRow, PropertyViewersAnalytics } from "@/types";

const { Text } = Typography;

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
  const max = useMemo(
    () => Math.max(1, ...daily.map((d) => d.count)),
    [daily],
  );

  return (
    <div className="mt-2">
      <Text type="secondary" className="mb-2 block text-xs uppercase tracking-wide">
        Сүүлийн 30 хоног
      </Text>
      <div className="flex h-24 items-end gap-0.5">
        {daily.map((d) => {
          const height = Math.round((d.count / max) * 100);
          return (
            <div
              key={d.date}
              title={`${d.date}: ${d.count}`}
              className="min-w-0 flex-1 rounded-t bg-[#183E95]/80 transition-opacity hover:opacity-100"
              style={{ height: `${Math.max(d.count > 0 ? 8 : 2, height)}%`, opacity: d.count ? 0.85 : 0.15 }}
            />
          );
        })}
      </div>
    </div>
  );
}

interface ListingViewAnalyticsProps {
  propertyId: number;
}

export function ListingViewAnalytics({ propertyId }: ListingViewAnalyticsProps) {
  const [data, setData] = useState<PropertyViewersAnalytics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    void fetchPropertyViewers(propertyId)
      .then((res) => {
        if (!cancelled) setData(res);
      })
      .catch(() => {
        if (!cancelled) setData(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [propertyId]);

  const columns: ColumnsType<PropertyViewerRow> = [
    {
      title: "Хэн",
      dataIndex: "display_name",
      key: "display_name",
      render: (name: string, row) => (
        <div className="flex flex-wrap items-center gap-2">
          <span>{name}</span>
          {row.is_anonymous ? (
            <Tag>Зочин</Tag>
          ) : (
            <Tag color="blue">Нэвтэрсэн</Tag>
          )}
        </div>
      ),
    },
    {
      title: "Утас",
      dataIndex: "phone",
      key: "phone",
      width: 130,
      render: (phone: string) => phone || "—",
    },
    {
      title: "Нийт үзэлт",
      dataIndex: "view_count",
      key: "view_count",
      width: 110,
      sorter: (a, b) => a.view_count - b.view_count,
      defaultSortOrder: "descend",
    },
    {
      title: "Сүүлийн 7 хоног",
      dataIndex: "views_last_7_days",
      key: "views_last_7_days",
      width: 140,
      sorter: (a, b) => a.views_last_7_days - b.views_last_7_days,
    },
    {
      title: "Анх үзсэн",
      dataIndex: "first_viewed_at",
      key: "first_viewed_at",
      width: 160,
      render: formatDateTime,
    },
    {
      title: "Сүүлд үзсэн",
      dataIndex: "last_viewed_at",
      key: "last_viewed_at",
      width: 160,
      render: formatDateTime,
    },
  ];

  const summary = data?.summary;

  return (
    <Card className="shadow-sm" title="Үзэлт" loading={loading && !data}>
      {summary ? (
        <>
          <Row gutter={[16, 16]}>
            <Col xs={12} sm={8} md={4}>
              <Statistic
                title="Нийт үзэлт"
                value={summary.total_views}
                prefix={<EyeOutlined />}
              />
            </Col>
            <Col xs={12} sm={8} md={4}>
              <Statistic
                title="Өвөрмөц үзэгч"
                value={summary.unique_viewers}
                prefix={<TeamOutlined />}
              />
            </Col>
            <Col xs={12} sm={8} md={4}>
              <Statistic
                title="Нэвтэрсэн"
                value={summary.authenticated_viewers}
                prefix={<UserOutlined />}
              />
            </Col>
            <Col xs={12} sm={8} md={4}>
              <Statistic title="Зочин" value={summary.anonymous_viewers} />
            </Col>
            <Col xs={12} sm={8} md={4}>
              <Statistic title="7 хоног" value={summary.views_last_7_days} />
            </Col>
            <Col xs={12} sm={8} md={4}>
              <Statistic title="30 хоног" value={summary.views_last_30_days} />
            </Col>
          </Row>

          {data?.daily?.length ? <DailyBars daily={data.daily} /> : null}

          <Table
            className="mt-6"
            size="small"
            rowKey="viewer_key"
            columns={columns}
            dataSource={data?.viewers || []}
            pagination={{ pageSize: 10, hideOnSinglePage: true }}
            locale={{ emptyText: "Үзэлт бүртгэгдээгүй" }}
            scroll={{ x: 800 }}
          />
        </>
      ) : !loading ? (
        <Text type="secondary">Үзэлтийн мэдээлэл ачаалахад алдаа гарлаа</Text>
      ) : null}
    </Card>
  );
}
