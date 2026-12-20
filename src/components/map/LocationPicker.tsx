"use client";

import dynamic from "next/dynamic";
import { Loader2 } from "lucide-react";

export interface LatLng {
  lat: number;
  lng: number;
}

export type GeocodeStatus = "idle" | "searching" | "found" | "not_found";

export interface LocationPickerProps {
  value?: LatLng | null;
  center?: LatLng;
  /** Debounced address text (e.g. complex name) — geocodes and pins the map */
  searchQuery?: string;
  onChange: (pos: LatLng) => void;
  onGeocodeStatus?: (status: GeocodeStatus) => void;
  className?: string;
}

/** Leaflet + OpenStreetMap (free, no API key). Client-only because Leaflet needs `window`. */
const LeafletPicker = dynamic(() => import("./LeafletPicker"), {
  ssr: false,
  loading: () => <div className="h-60 w-full animate-pulse rounded-xl bg-slate-100 sm:h-72" />,
});

export function LocationPicker(props: LocationPickerProps) {
  return <LeafletPicker {...props} />;
}

export function GeocodeStatusHint({ status }: { status: GeocodeStatus }) {
  if (status === "idle") return null;
  if (status === "searching") {
    return (
      <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
        Хаяг хайж байна…
      </p>
    );
  }
  if (status === "found") {
    return (
      <p className="mt-2 text-xs font-medium text-emerald-600">
        Олдлоо — газрын зураг дээр pin тавигдлаа
      </p>
    );
  }
  return (
    <p className="mt-2 text-xs text-amber-600">
      Олдсонгүй — зураг дээр дарж гараар тэмдэглэнэ үү
    </p>
  );
}
