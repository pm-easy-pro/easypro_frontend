"use client";

import "leaflet/dist/leaflet.css";

import { useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import L from "leaflet";
import { LayerGroup, LayersControl, MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";

import { formatPrice } from "@/lib/format";
import type { Property } from "@/types";

import type { MapPreviewProps } from "./MapPreview";
import { amenityPin, propertyPin } from "./markers";
import { SATELLITE_LABELS, SATELLITE_TILES, STREET_TILES, UB_CENTER } from "./tiles";
import { propertyPath } from "@/lib/propertyUrl";

const MAX_ZOOM = 12;
const FOCUS_MAX_ZOOM = 16;
const DEFAULT_ZOOM = 11;
const SINGLE_PIN_ZOOM = 14;
/** Listing detail page: start close enough to see the building and street */
const DETAIL_ZOOM = 16;

type Pos = { lat: number; lng: number };

function getPosition(property: Property): Pos | null {
  if (!property.latitude || !property.longitude) return null;
  return { lat: Number(property.latitude), lng: Number(property.longitude) };
}

function FitBounds({
  positions,
  maxZoom,
  singleZoom = SINGLE_PIN_ZOOM,
}: {
  positions: Pos[];
  maxZoom: number;
  singleZoom?: number;
}) {
  const map = useMap();
  const key = positions.map((p) => `${p.lat},${p.lng}`).join("|");

  useEffect(() => {
    if (positions.length === 0) return;
    if (positions.length === 1) {
      map.setView(positions[0], Math.min(singleZoom, maxZoom));
      return;
    }
    const bounds = L.latLngBounds(positions.map((p) => [p.lat, p.lng] as [number, number]));
    map.fitBounds(bounds, { padding: [60, 60], maxZoom });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- key encodes positions
  }, [map, key, maxZoom, singleZoom]);

  return null;
}

function ExtraPinMarker({ pin }: { pin: NonNullable<MapPreviewProps["extraPins"]>[number] }) {
  const ref = useRef<L.Marker | null>(null);
  useEffect(() => {
    // Open the amenity popup as soon as it is selected
    const t = setTimeout(() => ref.current?.openPopup(), 50);
    return () => clearTimeout(t);
  }, [pin.id]);

  return (
    <Marker ref={ref} position={[pin.lat, pin.lng]} icon={amenityPin} title={pin.title}>
      <Popup>
        <div className="max-w-[220px]">
          <p className="!m-0 text-sm font-semibold text-slate-900">{pin.title}</p>
          {pin.subtitle ? <p className="!m-0 !mt-1 text-xs text-slate-500">{pin.subtitle}</p> : null}
        </div>
      </Popup>
    </Marker>
  );
}

export default function LeafletPreview({
  properties,
  extraPins = [],
  primaryPropertyId,
  className = "",
  badgeLabel,
}: MapPreviewProps) {
  const withCoords = useMemo(
    () => properties.filter((p) => p.latitude && p.longitude).slice(0, 40),
    [properties],
  );

  const focusPositions = useMemo(() => {
    if (!extraPins.length) return null;
    const primary =
      (primaryPropertyId != null
        ? withCoords.find((p) => p.id === primaryPropertyId)
        : withCoords[0]) || null;
    const primaryPos = primary ? getPosition(primary) : null;
    const amenityPositions = extraPins.map((p) => ({ lat: p.lat, lng: p.lng }));
    return primaryPos ? [primaryPos, ...amenityPositions] : amenityPositions;
  }, [extraPins, primaryPropertyId, withCoords]);

  const allPositions = useMemo(
    () => withCoords.map(getPosition).filter((p): p is Pos => p !== null),
    [withCoords],
  );

  // Detail page (primaryPropertyId): centre on that listing, zoomed in.
  const primaryPosition = useMemo(() => {
    if (primaryPropertyId == null) return null;
    const primary = withCoords.find((p) => p.id === primaryPropertyId);
    return primary ? getPosition(primary) : null;
  }, [primaryPropertyId, withCoords]);

  const fitPositions = focusPositions || (primaryPosition ? [primaryPosition] : allPositions);
  const maxZoom = focusPositions || primaryPosition ? FOCUS_MAX_ZOOM : MAX_ZOOM;
  const singleZoom = primaryPosition ? DETAIL_ZOOM : SINGLE_PIN_ZOOM;

  return (
    <div
      className={`relative isolate w-full min-w-0 overflow-hidden rounded-3xl border border-slate-200 shadow-inner ${className}`}
    >
      <MapContainer
        center={UB_CENTER}
        zoom={DEFAULT_ZOOM}
        scrollWheelZoom
        className="h-full min-h-[280px] w-full"
        style={{ width: "100%", height: "100%", minHeight: 280 }}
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

        <FitBounds positions={fitPositions} maxZoom={maxZoom} singleZoom={singleZoom} />

        {withCoords.map((property) => {
          const position = getPosition(property);
          if (!position) return null;
          return (
            <Marker
              key={property.id}
              position={position}
              icon={propertyPin}
              title={`${property.title} — ${formatPrice(property.price, property.listing_type)}`}
            >
              <Popup>
                <div className="w-[220px]">
                  {property.thumbnail_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={property.thumbnail_url}
                      alt=""
                      className="mb-2 h-28 w-full rounded-lg object-cover"
                    />
                  ) : null}
                  <p className="!m-0 line-clamp-2 text-sm font-semibold text-slate-900">
                    {property.title}
                  </p>
                  <p className="!m-0 !mt-1 text-xs text-slate-500">{property.official_address}</p>
                  <p className="!m-0 !mt-1 text-sm font-bold text-[#183E95]">
                    {formatPrice(property.price, property.listing_type)}
                  </p>
                  <Link
                    href={propertyPath(property)}
                    className="mt-2 inline-block text-xs font-semibold !text-[#183E95] hover:underline"
                  >
                    Дэлгэрэнгүй →
                  </Link>
                </div>
              </Popup>
            </Marker>
          );
        })}

        {extraPins.map((pin) => (
          <ExtraPinMarker key={pin.id} pin={pin} />
        ))}
      </MapContainer>

      {withCoords.length === 0 && extraPins.length === 0 && (
        <div className="pointer-events-none absolute inset-0 z-[1000] flex items-center justify-center bg-slate-100/60">
          <p className="rounded-xl bg-white px-4 py-2 text-sm font-medium text-slate-600 shadow">
            Координаттай зар олдсонгүй
          </p>
        </div>
      )}
      <div className="pointer-events-none absolute left-14 top-3 z-[1000] rounded-xl bg-white/95 px-3 py-1.5 text-xs font-semibold text-[#183E95] shadow">
        {badgeLabel ??
          (extraPins.length ? `Зар + ${extraPins.length} ойролцоох` : `${withCoords.length} зар`)}
      </div>
    </div>
  );
}
