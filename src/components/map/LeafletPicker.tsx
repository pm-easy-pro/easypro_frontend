"use client";

import "leaflet/dist/leaflet.css";

import { useCallback, useEffect, useRef, useState } from "react";
import { LayerGroup, LayersControl, MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";
import { MapPin } from "lucide-react";

import type { LatLng, LocationPickerProps } from "./LocationPicker";
import { propertyPin } from "./markers";
import { SATELLITE_LABELS, SATELLITE_TILES, STREET_TILES, UB_CENTER } from "./tiles";

const NOMINATIM_URL = "https://nominatim.openstreetmap.org/search";

function ClickHandler({ onPick }: { onPick: (pos: LatLng) => void }) {
  useMapEvents({
    click(e) {
      onPick({ lat: e.latlng.lat, lng: e.latlng.lng });
    },
  });
  return null;
}

function Recenter({ target, zoom }: { target: LatLng; zoom?: number }) {
  const map = useMap();
  const { lat, lng } = target;
  useEffect(() => {
    map.setView([lat, lng], zoom ?? map.getZoom());
  }, [map, lat, lng, zoom]);
  return null;
}

/**
 * Leaflet only re-measures itself on window resize. The listing wizard mounts this map inside a
 * hidden step (0×0), so without this it stays unmeasured: few tiles load and the pin sits in the corner.
 */
function SyncSize() {
  const map = useMap();
  useEffect(() => {
    const container = map.getContainer();
    const observer = new ResizeObserver(() => {
      // Skip while hidden; invalidateSize keeps the current centre once visible again
      if (container.clientWidth > 0 && container.clientHeight > 0) map.invalidateSize();
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, [map]);
  return null;
}

/**
 * Free geocoding via OpenStreetMap Nominatim (no key).
 * Usage policy: ≤1 request/second — the debounce keeps us under that.
 */
function useAddressGeocoder({
  searchQuery,
  biasCenter,
  onFound,
  onStatus,
}: {
  searchQuery?: string;
  biasCenter: LatLng;
  onFound: (pos: LatLng) => void;
  onStatus?: LocationPickerProps["onGeocodeStatus"];
}) {
  const lastQuery = useRef("");
  const biasLat = biasCenter.lat;
  const biasLng = biasCenter.lng;

  useEffect(() => {
    const query = (searchQuery || "").trim();
    if (query.length < 3) {
      onStatus?.("idle");
      lastQuery.current = "";
      return;
    }
    if (query === lastQuery.current) return;

    onStatus?.("searching");
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      lastQuery.current = query;
      const params = new URLSearchParams({
        q: query,
        format: "jsonv2",
        limit: "1",
        countrycodes: "mn",
        "accept-language": "mn",
        viewbox: [biasLng - 0.18, biasLat + 0.12, biasLng + 0.18, biasLat - 0.12].join(","),
      });
      try {
        const res = await fetch(`${NOMINATIM_URL}?${params}`, { signal: controller.signal });
        const data = (await res.json()) as { lat: string; lon: string }[];
        if (data?.[0]) {
          onFound({
            lat: Number(Number(data[0].lat).toFixed(6)),
            lng: Number(Number(data[0].lon).toFixed(6)),
          });
          onStatus?.("found");
          return;
        }
        onStatus?.("not_found");
      } catch (err) {
        if ((err as Error)?.name !== "AbortError") onStatus?.("not_found");
      }
    }, 1000);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [searchQuery, biasLat, biasLng, onFound, onStatus]);
}

export default function LeafletPicker({
  value,
  center,
  searchQuery,
  onChange,
  onGeocodeStatus,
  className,
}: LocationPickerProps) {
  const fallback = center || UB_CENTER;
  const [followZoom, setFollowZoom] = useState<number | undefined>(undefined);

  const onPick = useCallback(
    (pos: LatLng) => {
      setFollowZoom(16);
      onChange({ lat: Number(pos.lat.toFixed(6)), lng: Number(pos.lng.toFixed(6)) });
    },
    [onChange],
  );

  const onGeocoded = useCallback(
    (pos: LatLng) => {
      setFollowZoom(16);
      onChange(pos);
    },
    [onChange],
  );

  useAddressGeocoder({
    searchQuery,
    biasCenter: fallback,
    onFound: onGeocoded,
    onStatus: onGeocodeStatus,
  });

  return (
    <div
      className={`relative isolate overflow-hidden rounded-xl border border-slate-200 bg-slate-100 ${className || ""}`}
    >
      <MapContainer
        center={value || fallback}
        zoom={13}
        scrollWheelZoom
        className="h-60 w-full sm:h-72"
        style={{ minHeight: 240 }}
      >
        <LayersControl position="topright">
          <LayersControl.BaseLayer checked name="Хиймэл дагуул">
            <LayerGroup>
              <TileLayer {...SATELLITE_TILES} />
              <TileLayer {...SATELLITE_LABELS} />
            </LayerGroup>
          </LayersControl.BaseLayer>
          <LayersControl.BaseLayer name="Газрын зураг">
            <TileLayer {...STREET_TILES} />
          </LayersControl.BaseLayer>
        </LayersControl>
        <SyncSize />
        <Recenter target={value || fallback} zoom={value ? followZoom : 13} />
        <ClickHandler onPick={onPick} />
        {value ? <Marker position={value} icon={propertyPin} /> : null}
      </MapContainer>
      <div className="pointer-events-none absolute left-14 top-2.5 z-[1000] flex items-center gap-1.5 rounded-lg bg-white/95 px-2.5 py-1.5 text-xs font-medium text-slate-600 shadow">
        <MapPin className="h-3.5 w-3.5 text-[#183E95]" />
        Хаяг бичээд автоматаар олно · эсвэл зураг дээр дарна
      </div>
      {value ? (
        <div className="absolute bottom-6 left-2.5 z-[1000] rounded-lg bg-white/95 px-2.5 py-1.5 text-[11px] font-medium text-slate-600 shadow">
          {value.lat.toFixed(5)}, {value.lng.toFixed(5)}
        </div>
      ) : null}
    </div>
  );
}
