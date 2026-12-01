"use client";

import { Button, Select, Space } from "antd";

import {
  closedStatusForListing,
  closedStatusLabel,
  listingStatusOptions,
} from "@/components/dashboard/listingForm";

interface ListingStatusControlProps {
  status: string;
  listingType?: string;
  loading?: boolean;
  isStaff?: boolean;
  size?: "small" | "middle" | "large";
  showQuickActions?: boolean;
  className?: string;
  onChange: (status: string) => void;
}

export function ListingStatusControl({
  status,
  listingType,
  loading,
  isStaff = false,
  size = "middle",
  showQuickActions = true,
  className,
  onChange,
}: ListingStatusControlProps) {
  const closedStatus = closedStatusForListing(listingType);
  const closedLabel = closedStatusLabel(listingType);
  const canReactivate = status !== "active" && status !== "archived";
  const canMarkClosed = status === "active" || status === "pending";

  return (
    <div className={className}>
      <Select
        className="w-full"
        size={size}
        value={status}
        loading={loading}
        options={listingStatusOptions(isStaff, status)}
        onChange={onChange}
        onClick={(e) => e.stopPropagation()}
      />
      {showQuickActions ? (
        <Space wrap className="mt-2" size={8}>
          {canMarkClosed ? (
            <Button
              size="small"
              type="primary"
              loading={loading}
              onClick={(e) => {
                e.stopPropagation();
                onChange(closedStatus);
              }}
            >
              {closedLabel} болгох
            </Button>
          ) : null}
          {canReactivate ? (
            <Button
              size="small"
              loading={loading}
              onClick={(e) => {
                e.stopPropagation();
                onChange("active");
              }}
            >
              Идэвхтэй болгох
            </Button>
          ) : null}
        </Space>
      ) : null}
    </div>
  );
}
