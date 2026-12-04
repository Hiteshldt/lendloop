"use client";

import { useSyncExternalStore } from "react";
import Snowfall from "react-snowfall";

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

function subscribe(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/**
 * Light snow over the winter hero. Drawn on one canvas that ignores the
 * pointer, and skipped for people who ask for reduced motion (and on the
 * server, so the static HTML has no canvas).
 */
export function SeasonSnow() {
  const allowed = useSyncExternalStore(
    subscribe,
    () => !window.matchMedia(REDUCED_MOTION).matches,
    () => false,
  );
  if (!allowed) return null;
  return (
    <Snowfall
      snowflakeCount={70}
      radius={[0.8, 2.6]}
      speed={[0.4, 1.4]}
      wind={[-0.4, 0.8]}
      color="rgb(255 255 255 / 0.85)"
      style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none", zIndex: 5 }}
    />
  );
}
