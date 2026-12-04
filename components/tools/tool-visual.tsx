import Image from "next/image";
import type { ToolCategory } from "@/convex/lib/validators";
import { CATEGORY_ART, CATEGORY_TINT } from "@/components/brand/art";
import { cn } from "@/lib/cn";
import helperArt from "@/public/art/spots/helper.webp";

/** Inside a card (`group`), the picture leans in a little on hover. */
const ZOOM = "transition-transform duration-500 ease-out group-hover:scale-[1.05] motion-reduce:transition-none motion-reduce:group-hover:scale-100";

/**
 * The listing's photo, or its category's clay illustration when there's none
 * (and on the public page, which only knows name and category). Photos are
 * shown whole on white, never cropped, like a shop's product pictures: a
 * cut-off corner can hide what a tool comes with. Decorative: the tool's name
 * is always written next to it.
 */
export function ToolVisual({
  category,
  photoUrl,
  className,
  placeholder = false,
  sizes = "(min-width: 1024px) 20vw, 50vw",
}: {
  category: ToolCategory;
  photoUrl?: string | null;
  /** No category yet (the listing form's preview): a neutral toolbox instead of a category's picture. */
  placeholder?: boolean;
  className?: string;
  /** Rendered width hint for the illustration, as for next/image. */
  sizes?: string;
}) {
  return (
    <div
      aria-hidden
      className={cn("relative overflow-hidden", photoUrl ? "bg-white" : placeholder ? "bg-sunken" : CATEGORY_TINT[category], className)}
    >
      {photoUrl ? (
        // Plain <img>: photos come from Convex storage and are already resized in the browser before upload.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photoUrl} alt="" loading="lazy" decoding="async" className="size-full object-contain" />
      ) : (
        <Image
          src={placeholder ? helperArt : CATEGORY_ART[category]}
          alt=""
          fill
          sizes={sizes}
          className={cn("object-contain p-[16%] drop-shadow-[0_4px_4px_rgb(23_23_56/0.14)]", ZOOM)}
        />
      )}
    </div>
  );
}
