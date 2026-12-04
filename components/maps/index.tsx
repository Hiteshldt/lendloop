"use client";

import dynamic from "next/dynamic";
import { cn } from "@/lib/cn";

/** Same size as the map, so nothing moves when Leaflet arrives. */
function MapPlaceholder({ className }: { className?: string }) {
  return <div aria-hidden className={cn("animate-pulse bg-sunken", className)} />;
}

const leaflet = () => import("./leaflet-maps");

/** A listing's pickup area. Loaded in the browser only; the frame keeps Leaflet's layers under the sticky header. */
export const AreaMap = dynamic(() => leaflet().then((m) => m.AreaMap), {
  ssr: false,
  loading: () => <MapPlaceholder className="h-full w-full" />,
});

export const LocationPicker = dynamic(() => leaflet().then((m) => m.LocationPicker), {
  ssr: false,
  loading: () => <MapPlaceholder className="h-full w-full" />,
});

export type { Point } from "./leaflet-maps";
