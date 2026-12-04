import { cacheLife } from "next/cache";
import type { StaticImageData } from "next/image";
import hero from "@/public/art/hero.webp";
import heroWinter from "@/public/art/hero-winter.webp";

export type HeroArt = {
  image: StaticImageData;
  /** The color at the top of the picture's sky, so the box around it can continue it. */
  sky: string;
  winter: boolean;
};

/**
 * The street scene, in its snowy version from December 1 to January 6 (UTC).
 * Cached for a day, so the static pages that use it switch on their own
 * without a request-time render.
 */
export async function heroArt(): Promise<HeroArt> {
  "use cache";
  cacheLife("days");
  const now = new Date();
  const month = now.getUTCMonth();
  const winter = month === 11 || (month === 0 && now.getUTCDate() <= 6);
  return winter ? { image: heroWinter, sky: "#bbbffc", winter } : { image: hero, sky: "#aaa9f5", winter };
}
