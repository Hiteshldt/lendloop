"use client";

/**
 * Leaflet touches `window` as soon as it loads, so this file is only ever
 * imported through next/dynamic with ssr: false (see ./index.tsx).
 */
import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";
import type { Map as LeafletMap } from "leaflet";
import { Circle, MapContainer, TileLayer, Tooltip, useMap, useMapEvents } from "react-leaflet";
import { roundCoordinate } from "@/convex/lib/location";

export type Point = { lat: number; lng: number };

/** Used until a lender picks a spot: the demo neighborhoods in Portland, Oregon. */
export const DEFAULT_CENTER: Point = { lat: 45.51, lng: -122.64 };

/** About the size of one rounded grid cell, so the circle covers every place the tool could be. */
const AREA_RADIUS_METERS = 900;

const AREA_STYLE = { color: "#3423a6", weight: 2, fillColor: "#6a4fe0", fillOpacity: 0.18 };

/**
 * OpenStreetMap's own tiles: no API key, fine for a demo's light traffic
 * under their tile usage policy, and they ask for this credit. A busier
 * production site would move to a paid tile provider.
 */
function Tiles() {
  return (
    <TileLayer
      url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      maxZoom={19}
      attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    />
  );
}

/** Read-only: a shaded circle around the listing's rounded point, labelled with its neighborhood. */
export function AreaMap({ lat, lng, area, className }: Point & { area: string; className?: string }) {
  return (
    <MapContainer center={[lat, lng]} zoom={13} scrollWheelZoom={false} className={className}>
      <Tiles />
      <Circle center={[lat, lng]} radius={AREA_RADIUS_METERS} pathOptions={AREA_STYLE}>
        <Tooltip permanent direction="center" className="lendloop-area-label">
          {area}
        </Tooltip>
      </Circle>
    </MapContainer>
  );
}

function ClickToPick({ onPick }: { onPick: (point: Point) => void }) {
  useMapEvents({
    click: (event) => onPick({ lat: roundCoordinate(event.latlng.lat), lng: roundCoordinate(event.latlng.lng) }),
  });
  return null;
}

/** Moves the map when the point changes from outside it, e.g. "Use my location". */
function FollowPoint({ point }: { point: Point | null }) {
  const map = useMap();
  useEffect(() => {
    if (point) map.setView([point.lat, point.lng], Math.max(map.getZoom(), 13));
  }, [map, point]);
  return null;
}

/** For the listing form: click the map to choose the area. The point is rounded before it leaves this component. */
export function LocationPicker({
  value,
  onChange,
  className,
}: {
  value: Point | null;
  onChange: (point: Point) => void;
  className?: string;
}) {
  const center = value ?? DEFAULT_CENTER;
  const mapRef = useRef<LeafletMap>(null);
  return (
    <div className="relative h-full">
      <MapContainer ref={mapRef} center={[center.lat, center.lng]} zoom={value ? 13 : 12} scrollWheelZoom={false} className={className}>
        <Tiles />
        <ClickToPick onPick={onChange} />
        <FollowPoint point={value} />
        {value && <Circle center={[value.lat, value.lng]} radius={AREA_RADIUS_METERS} pathOptions={AREA_STYLE} />}
      </MapContainer>
      <button
        type="button"
        className="absolute bottom-5 left-2 z-[500] min-h-9 rounded-lg border border-line-strong bg-surface px-3 text-sm font-semibold shadow-sm hover:bg-sunken"
        onClick={() => {
          const point = mapRef.current?.getCenter();
          if (point) onChange({ lat: roundCoordinate(point.lat), lng: roundCoordinate(point.lng) });
        }}
      >
        Select map center
      </button>
    </div>
  );
}
