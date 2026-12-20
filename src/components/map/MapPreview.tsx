"use client";

import dynamic from "next/dynamic";

import type { Property } from "@/types";

export interface MapExtraPin {
  id: string;
  lat: number;
  lng: number;
  title: string;
  subtitle?: string;
}

export interface MapPreviewProps {
  properties: Property[];
  extraPins?: MapExtraPin[];
  /** When set with extraPins, fit map to this property + amenity pins */
  primaryPropertyId?: number;
  className?: string;
  badgeLabel?: string;
}

/** Leaflet touches `window`, so the map renders on the client only. */
const LeafletPreview = dynamic(() => import("./LeafletPreview"), {
  ssr: false,
  loading: () => (
    <div className="h-full min-h-[280px] w-full animate-pulse rounded-3xl bg-slate-100" />
  ),
});

export function MapPreview({ className = "", ...props }: MapPreviewProps) {
  return (
    <div className={className}>
      <LeafletPreview {...props} className="h-full" />
    </div>
  );
}
