"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { ToolCategory } from "@/convex/lib/validators";
import { cn } from "@/lib/cn";
import { ToolVisual } from "./tool-visual";

/**
 * A listing's photos: the chosen one large, the rest as thumbnails under it.
 * Here each photo is shown whole (not cropped), since a missing corner can
 * hide what a tool comes with. A blurred, enlarged copy of the same photo
 * fills the frame behind it, so a tall photo doesn't float in an empty white
 * box. No photos: the category's icon.
 */
export function ToolGallery({ name, category, photos }: { name: string; category: ToolCategory; photos: { url: string }[] }) {
  const [index, setIndex] = useState(0);
  const current = photos[Math.min(index, photos.length - 1)];

  if (!current) {
    return (
      <ToolVisual
        category={category}
        sizes="(min-width: 1024px) 55vw, 100vw"
        className="aspect-[16/10] max-h-[30rem] w-full rounded-xl border border-line"
      />
    );
  }

  const many = photos.length > 1;
  const go = (by: number) => setIndex((i) => (i + by + photos.length) % photos.length);

  return (
    <div>
      <div className="relative isolate overflow-hidden rounded-xl border border-line bg-sunken">
        {/* eslint-disable-next-line @next/next/no-img-element -- the same file as the photo below, so it comes from the cache */}
        <img src={current.url} alt="" aria-hidden className="absolute inset-0 -z-10 size-full scale-110 object-cover opacity-70 blur-2xl" />
        {/* eslint-disable-next-line @next/next/no-img-element -- photos come from Convex storage, already resized before upload */}
        <img
          src={current.url}
          alt={many ? `${name}, photo ${index + 1} of ${photos.length}` : name}
          className="aspect-[16/10] max-h-[30rem] w-full object-contain drop-shadow-[0_10px_24px_rgb(23_23_56/0.25)]"
        />
        {many && (
          <>
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label="Previous photo"
              className="absolute top-1/2 left-3 grid size-9 -translate-y-1/2 place-items-center rounded-full bg-white text-ink shadow-md ring-1 ring-line hover:bg-sunken"
            >
              <ChevronLeft aria-hidden className="size-5" />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              aria-label="Next photo"
              className="absolute top-1/2 right-3 grid size-9 -translate-y-1/2 place-items-center rounded-full bg-white text-ink shadow-md ring-1 ring-line hover:bg-sunken"
            >
              <ChevronRight aria-hidden className="size-5" />
            </button>
            <span className="absolute right-3 bottom-3 rounded-full bg-navy-900/80 px-2 py-0.5 text-xs font-semibold text-white">
              {index + 1} / {photos.length}
            </span>
          </>
        )}
      </div>
      {many && (
        <ul className="mt-2 flex gap-2">
          {photos.map((photo, i) => (
            <li key={photo.url}>
              <button
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Show photo ${i + 1}`}
                aria-current={i === index || undefined}
                className={cn(
                  "block overflow-hidden rounded-lg bg-white transition",
                  i === index ? "ring-2 ring-brand-700" : "ring-1 ring-line hover:ring-line-strong",
                )}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- see above */}
                <img src={photo.url} alt="" loading="lazy" className="aspect-[4/3] h-14 object-cover sm:h-16" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
