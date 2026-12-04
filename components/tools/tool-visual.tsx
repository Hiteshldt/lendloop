import Image from "next/image";
import type { ToolCategory } from "@/convex/lib/validators";
import { CATEGORY_ART, CATEGORY_TINT } from "@/components/brand/art";
import { cn } from "@/lib/cn";

/**
 * The listing's photo, or its category's clay illustration when there's none
 * (and on the public page, which only knows name and category). Decorative:
 * the tool's name is always written next to it.
 */
export function ToolVisual({
  category,
  photoUrl,
  className,
  sizes = "(min-width: 1024px) 20vw, 50vw",
}: {
  category: ToolCategory;
  photoUrl?: string | null;
  className?: string;
  /** Rendered width hint for the illustration, as for next/image. */
  sizes?: string;
}) {
  return (
    <div aria-hidden className={cn("relative overflow-hidden", photoUrl ? "bg-sunken" : CATEGORY_TINT[category], className)}>
      {photoUrl ? (
        // Plain <img>: photos come from Convex storage and are already resized in the browser before upload.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photoUrl} alt="" loading="lazy" decoding="async" className="size-full object-cover" />
      ) : (
        <Image
          src={CATEGORY_ART[category]}
          alt=""
          fill
          sizes={sizes}
          className="object-contain p-[16%] drop-shadow-[0_4px_4px_rgb(23_23_56/0.14)]"
        />
      )}
    </div>
  );
}
