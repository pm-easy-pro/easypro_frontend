"use client";

import { ConfigProvider, Empty, Table } from "antd";
import type { ColumnsType, TableProps } from "antd/es/table";
import { Inbox } from "lucide-react";

import { BRAND_COLOR } from "@/lib/theme";
import { cn } from "@/lib/utils";

export type Column<T> = {
  key: string;
  header: React.ReactNode;
  cell: (row: T, index: number) => React.ReactNode;
  className?: string;
  headClassName?: string;
  align?: "left" | "right" | "center";
};

/** Compact ERP tokens for antd Table, scoped so the public site keeps its own theme. */
const tableTheme = {
  token: {
    colorPrimary: BRAND_COLOR,
    colorLink: BRAND_COLOR,
    borderRadius: 6,
    fontSize: 13,
    controlHeight: 28,
    colorBorderSecondary: "#e2e8f0",
  },
  components: {
    Table: {
      headerBg: "#f8fafc",
      headerColor: "#64748b",
      headerSplitColor: "transparent",
      rowHoverBg: "#f8fafc",
      cellPaddingBlockSM: 6,
      cellPaddingInlineSM: 10,
      cellFontSizeSM: 13,
    },
    Pagination: { itemSizeSM: 26 },
  },
};

export function DataTable<T>({
  columns,
  rows,
  rowKey,
  loading,
  emptyText = "Мэдээлэл алга",
  onRowClick,
  page,
  pageSize,
  total,
  onPageChange,
  toolbar,
  footer,
  className,
}: {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string | number;
  loading?: boolean;
  emptyText?: string;
  onRowClick?: (row: T) => void;
  page?: number;
  pageSize?: number;
  total?: number;
  onPageChange?: (page: number) => void;
  toolbar?: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
}) {
  const antColumns: ColumnsType<T> = columns.map((col) => ({
    key: col.key,
    title: col.header,
    align: col.align,
    className: cn("whitespace-nowrap", col.className),
    onHeaderCell: () => ({ className: cn("!text-xs !font-medium", col.headClassName) }),
    render: (_: unknown, row: T, index: number) => col.cell(row, index),
  }));

  const paginated = page != null && pageSize != null && total != null;
  const pagination: TableProps<T>["pagination"] = paginated
    ? {
        current: page,
        pageSize,
        total,
        size: "small",
        showSizeChanger: false,
        hideOnSinglePage: false,
        className: "!my-0 !px-2.5 !py-1.5",
        showTotal: (t, [from, to]) =>
          footer ?? <span className="text-xs text-muted-foreground">{t ? `${from}–${to} / ${t.toLocaleString("en-US")}` : "0"}</span>,
        onChange: (p) => onPageChange?.(p),
      }
    : false;

  return (
    <ConfigProvider theme={tableTheme}>
      <div className={cn("overflow-hidden rounded-lg border bg-card shadow-xs", className)}>
        {toolbar ? (
          <div className="flex flex-wrap items-center gap-1.5 border-b bg-white px-2.5 py-2">{toolbar}</div>
        ) : null}
        <Table<T>
          size="small"
          columns={antColumns}
          dataSource={rows}
          rowKey={(row) => rowKey(row)}
          loading={loading}
          pagination={pagination}
          scroll={{ x: "max-content" }}
          footer={!paginated && footer ? () => <span className="text-xs text-muted-foreground">{footer}</span> : undefined}
          locale={{
            emptyText: (
              <Empty
                image={<Inbox className="mx-auto size-6 text-muted-foreground opacity-40" />}
                styles={{ image: { height: 28, marginBottom: 4 } }}
                description={<span className="text-[13px] text-muted-foreground">{emptyText}</span>}
              />
            ),
          }}
          rowClassName={() => (onRowClick ? "cursor-pointer" : "")}
          onRow={(row) => ({
            onClick: (e) => {
              if (!onRowClick) return;
              const target = e.target as HTMLElement;
              if (target.closest("a,button,input,[role=combobox],[data-no-row-click]")) return;
              onRowClick(row);
            },
          })}
        />
      </div>
    </ConfigProvider>
  );
}
