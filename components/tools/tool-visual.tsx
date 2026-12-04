"use client";

import Image from "next/image";
import { useState } from "react";
import type { ToolCategory } from "@/convex/lib/validators";
import { CATEGORY_ART, CATEGORY_TINT } from "@/components/brand/art";
import { cn } from "@/lib/cn";
import helperArt from "@/public/art/spots/helper.webp";

/** Inside a card (`group`), the picture leans in a little on hover. */
const ZOOM = "transition-transform duration-500 ease-out group-hover:scale-[1.05] motion-reduce:transition-none motion-reduce:group-hover:scale-100";

/**
 * The listing's photo, or its category's clay illustration when there's none
 * (and on the public page, which only knows name and category). Photos fill
 * the frame edge to edge, like the pictures on Airbnb's cards; the tool page
 * shows each photo whole. Decorative: the tool's name is always written next
 * to it.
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
      className={cn("relative overflow-hidden", photoUrl || placeholder ? "bg-sunken" : CATEGORY_TINT[category], className)}
    >
      {photoUrl ? (
        // A new photo (say, in the listing form's preview) starts its own fade-in.
        <Photo key={photoUrl} src={photoUrl} />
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

/**
 * A soft grey shimmer until the photo arrives, then a short fade, so cards
 * never sit as empty boxes. The ref catches photos that finished loading
 * before React attached `onLoad` (from the cache, say).
 */
function Photo({ src }: { src: string }) {
  const [loaded, setLoaded] = useState(false);
  return (
    <>
      {!loaded && <span className="absolute inset-0 animate-pulse bg-sunken" />}
      {/* Plain <img>: photos come from Convex storage and are already resized in the browser before upload. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={(img) => {
          if (img?.complete && img.naturalWidth > 0) setLoaded(true);
        }}
        src={src}
        alt=""
        loading="lazy"
        decoding="async"
        onLoad={() => setLoaded(true)}
        onError={() => setLoaded(true)}
        className={cn(
          "relative size-full object-cover transition-opacity duration-300 motion-reduce:transition-none",
          loaded ? "opacity-100" : "opacity-0",
        )}
      />
    </>
  );
}
