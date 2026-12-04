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
 * One soft lavender behind every category object. The objects already differ
 * in shape and carry the accent colours, so a single tint keeps rows of them
 * calm. Lavender is for objects, peach (`bg-peach`) for scenes with people.
 */
export const CATEGORY_TINT = "bg-clay/60";
