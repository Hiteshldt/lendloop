import { LIMITS } from "./domain";
import { fail } from "./errors";
import { cleanText } from "./sanitize";
import type { ToolLocation } from "./validators";

/**
 * Listings show roughly where a tool is, never where someone lives. Map
 * points are rounded to two decimals, a grid about 1.1 km north to south
 * (a little less east to west), before they're stored, so the database never
 * holds a precise spot. The form rounds too, so the exact point a lender
 * clicks never leaves their browser.
 */
const PRECISION = 100;

export function roundCoordinate(value: number): number {
  return Math.round(value * PRECISION) / PRECISION;
}

/** Validates and coarsens a listing's location. Used by create and update. */
export function approximateLocation(input: ToolLocation): ToolLocation {
  const area = cleanText(input.area);
  if (area.length < LIMITS.areaName.min || area.length > LIMITS.areaName.max) {
    fail("INVALID_INPUT", `The neighborhood name must be between ${LIMITS.areaName.min} and ${LIMITS.areaName.max} characters.`);
  }
  const { lat, lng } = input;
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 85 || Math.abs(lng) > 180) {
    fail("INVALID_INPUT", "Choose the pickup area on the map.");
  }
  return { area, lat: roundCoordinate(lat), lng: roundCoordinate(lng) };
}
