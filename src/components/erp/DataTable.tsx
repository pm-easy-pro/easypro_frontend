"use client";

import { ChevronLeft, ChevronRight, Inbox } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";

export type Column<T> = {
  key: string;
  header: React.ReactNode;
  cell: (row: T, index: number) => React.ReactNode;
  className?: string;
  headClassName?: string;
  align?: "left" | "right" | "center";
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
  const alignClass = (a?: Column<T>["align"]) =>
    a === "right" ? "text-right" : a === "center" ? "text-center" : "";
  const pages = page && pageSize && total != null ? Math.max(1, Math.ceil(total / pageSize)) : 0;
  const from = page && pageSize ? (page - 1) * pageSize + 1 : 0;
  const to = page && pageSize && total != null ? Math.min(total, page * pageSize) : 0;

  return (
    <div className={cn("overflow-hidden rounded-lg border bg-card shadow-xs", className)}>
      {toolbar ? (
        <div className="flex flex-wrap items-center gap-1.5 border-b bg-white px-2.5 py-2">{toolbar}</div>
      ) : null}
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            {columns.map((col) => (
              <TableHead key={col.key} className={cn(alignClass(col.align), col.headClassName)}>
                {col.header}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading && !rows.length ? (
            Array.from({ length: 6 }).map((_, i) => (
              <TableRow key={`s-${i}`}>
                {columns.map((col) => (
                  <TableCell key={col.key}>
                    <Skeleton className="h-4 w-full max-w-40" />
                  </TableCell>
                ))}
              </TableRow>
            ))
          ) : rows.length === 0 ? (
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={columns.length} className="py-10 text-center text-muted-foreground">
                <Inbox className="mx-auto mb-1.5 size-6 opacity-40" />
                {emptyText}
              </TableCell>
            </TableRow>
          ) : (
            rows.map((row, i) => (
              <TableRow
                key={rowKey(row)}
                className={cn(onRowClick && "cursor-pointer", loading && "opacity-60")}
                onClick={(e) => {
                  if (!onRowClick) return;
                  const target = e.target as HTMLElement;
                  if (target.closest("a,button,input,[role=combobox],[data-no-row-click]")) return;
                  onRowClick(row);
                }}
              >
                {columns.map((col) => (
                  <TableCell key={col.key} className={cn(alignClass(col.align), col.className)}>
                    {col.cell(row, i)}
                  </TableCell>
                ))}
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
      {pages > 0 || footer ? (
        <div className="flex items-center justify-between gap-2 border-t bg-white px-2.5 py-1.5 text-xs text-muted-foreground">
          <div>{footer ?? (total ? `${from}–${to} / ${total.toLocaleString("en-US")}` : "0")}</div>
          {pages > 1 && onPageChange ? (
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="icon-sm"
                disabled={page! <= 1}
                onClick={() => onPageChange(page! - 1)}
                aria-label="Өмнөх"
              >
                <ChevronLeft />
              </Button>
              <span className="min-w-16 text-center tabular-nums">
                {page} / {pages}
              </span>
              <Button
                variant="outline"
                size="icon-sm"
                disabled={page! >= pages}
                onClick={() => onPageChange(page! + 1)}
                aria-label="Дараах"
              >
                <ChevronRight />
              </Button>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
