import type { StaticImageData } from "next/image";
import type { ToolCategory } from "@/convex/lib/validators";
import automotive from "@/public/art/categories/automotive.webp";
import camping from "@/public/art/categories/camping.webp";
import cleaning from "@/public/art/categories/cleaning.webp";
import garden from "@/public/art/categories/garden.webp";
import handTools from "@/public/art/categories/hand_tools.webp";
import household from "@/public/art/categories/household.webp";
import kitchen from "@/public/art/categories/kitchen.webp";
import powerTools from "@/public/art/categories/power_tools.webp";

/**
 * One clay object per category, cut out on a transparent background. Used for
 * category navigation, on the public page (which only knows each tool's name
 * and category) and for listings without a photo. Show them with
 * <CategoryArt>, which adds the tint.
 */
export const CATEGORY_ART: Record<ToolCategory, StaticImageData> = {
  power_tools: powerTools,
  hand_tools: handTools,
  garden,
  kitchen,
  camping,
  automotive,
  cleaning,
  household,
};

/**
 * A light, warm tint per category. The clay objects are mostly indigo, so
 * they need a background that isn't blue to stand out, and a different tint
 * per category makes a row of them quick to tell apart. Peach (`bg-peach`)
 * is for scenes with people.
 */
export const CATEGORY_TINT: Record<ToolCategory, string> = {
  power_tools: "bg-amber-100/80",
  hand_tools: "bg-orange-100/80",
  garden: "bg-lime-100/80",
  kitchen: "bg-rose-100/80",
  camping: "bg-emerald-100/70",
  automotive: "bg-sky-100/80",
  cleaning: "bg-teal-100/70",
  household: "bg-yellow-100/80",
};
