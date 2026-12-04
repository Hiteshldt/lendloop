"use client";

import Image from "next/image";
import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import { useQuery } from "convex/react";
import { ChevronRight } from "lucide-react";
import { useMemo } from "react";
import { api } from "@/convex/_generated/api";
import { CATEGORIES, CATEGORY_LABELS } from "@/convex/lib/domain";
import type { ToolCategory } from "@/convex/lib/validators";
import { CategoryArt } from "@/components/brand/category-art";
import { ButtonLink } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import pickupArt from "@/public/art/spots/pickup.webp";

/**
 * Everything here comes from the public query, which returns only each tool's
 * name and category. Pictures are the category illustrations, so listing
 * photos stay members-only.
 */

const TILE =
  "group flex items-center gap-3 rounded-2xl bg-surface p-2 pr-3 ring-1 ring-line transition " +
  // No lift on the tile itself: moving the hover target makes it flicker at its edge. The object inside lifts instead.
  "shadow-[0_1px_2px_rgb(23_23_56/0.05)] hover:ring-brand-300 " +
  "hover:shadow-[0_12px_24px_-14px_rgb(23_23_56/0.35)]";

/** The object leans in a little on hover, like picking it up. */
const LIFT = "transition duration-300 ease-out group-hover:scale-110 group-hover:-rotate-3 motion-reduce:transition-none motion-reduce:group-hover:transform-none";

/** Tile labels have little room; the full name stays in Browse. */
const SHORT_LABELS: Partial<Record<ToolCategory, string>> = { camping: "Camping" };

/** One row of small category tiles with live counts. Each opens Browse filtered (sign-in first if needed). */
export function CategoryTiles() {
  const tools = useQuery(api.tools.listPublic);
  const counts = useMemo(() => {
    const map = new Map<ToolCategory, number>();
    for (const tool of tools ?? []) map.set(tool.category, (map.get(tool.category) ?? 0) + 1);
    return map;
  }, [tools]);

  return (
    <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3 lg:grid-cols-8">
      {CATEGORIES.map((value) => {
        const count = counts.get(value) ?? 0;
        return (
          <li key={value}>
            {/* Side by side on small screens; stacked in one row of eight on wide ones, so labels never cut. */}
            <Link href={`/browse?category=${value}`} className={cn(TILE, "lg:flex-col lg:gap-2 lg:p-2 lg:pb-2.5 lg:text-center")}>
              <CategoryArt
                category={value}
                sizes="(min-width: 1024px) 180px, 56px"
                className="size-12 rounded-xl sm:size-14 lg:h-[5.5rem] lg:w-full"
                imageClassName={cn(LIFT, "p-[12%] lg:p-[10%]")}
              />
              <span className="min-w-0 lg:w-full">
                <span className="block truncate text-[0.9rem] font-semibold">{SHORT_LABELS[value] ?? CATEGORY_LABELS[value]}</span>
                <span className="block h-4 text-xs text-ink-muted">
                  {tools === undefined ? null : count === 0 ? "None yet" : `${count} to borrow`}
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** Phones show the first four rows; wider screens all eight, in two columns. */
const shownRow = (index: number) => (index >= 4 ? "hidden sm:flex" : undefined);

/**
 * The newest listings as a compact list beside a note on what members see.
 * The public query only knows each tool's name and category, so this stays a
 * list rather than repeating the big category pictures from the row above.
 */
export function NewestTools() {
  const tools = useQuery(api.tools.listPublic);
  const { isSignedIn } = useAuth();

  return (
    <div className="card grid overflow-hidden lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <div className="flex flex-col justify-center p-2 sm:p-3">
        {tools === undefined ? (
          <ul role="status" aria-label="Loading tools" className="grid sm:grid-cols-2">
            {Array.from({ length: 8 }, (_, i) => (
              <li key={i} className={cn("flex items-center gap-3 rounded-xl p-2.5", shownRow(i))}>
                <span className="size-11 shrink-0 animate-pulse rounded-xl bg-sunken" />
                <span className="flex-1 space-y-2">
                  <span className="block h-3.5 w-2/3 animate-pulse rounded bg-sunken" />
                  <span className="block h-3 w-1/3 animate-pulse rounded bg-sunken" />
                </span>
              </li>
            ))}
          </ul>
        ) : tools.length === 0 ? (
          <p className="px-4 py-10 text-center text-ink-muted">
            Nothing listed yet.{" "}
            <Link href="/listings/new" className="font-semibold text-brand-700 hover:underline">
              Be the first to lend something
            </Link>
          </p>
        ) : (
          <ul className="grid sm:grid-cols-2">
            {tools.slice(0, 8).map((tool, index) => (
              <li key={`${tool.name}-${index}`} className={cn("flex", shownRow(index))}>
                <Link
                  href={`/browse?q=${encodeURIComponent(tool.name)}`}
                  className="group flex w-full items-center gap-3 rounded-xl p-2.5 transition-colors hover:bg-sunken lg:py-3.5"
                >
                  <CategoryArt category={tool.category} sizes="48px" className="size-11 rounded-xl" imageClassName={cn(LIFT, "p-[10%]")} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold group-hover:underline group-hover:underline-offset-2">{tool.name}</span>
                    <span className="block truncate text-[0.85rem] text-ink-muted">{CATEGORY_LABELS[tool.category]}</span>
                  </span>
                  <span className="shrink-0 rounded-full bg-green-tint px-2.5 py-0.5 text-[0.75rem] font-semibold text-green-ink">Free</span>
                  <ChevronRight aria-hidden className="size-4 shrink-0 text-ink-muted transition-transform group-hover:translate-x-0.5" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Why there are no photos here: they, the dates and the pickup area are for members. */}
      <aside className="relative flex items-center gap-4 overflow-hidden border-t border-line bg-peach p-5 sm:p-6 lg:flex-col lg:items-start lg:justify-center lg:border-t-0 lg:border-l">
        <Image
          src={pickupArt}
          alt=""
          sizes="(min-width: 1024px) 128px, 80px"
          className="w-20 shrink-0 drop-shadow-[0_10px_10px_rgb(120_60_20/0.16)] motion-safe:animate-float lg:w-28"
        />
        <div>
          <h3 className="text-[1.05rem] leading-snug">Photos, dates and pickup areas are for members</h3>
          <p className="mt-1.5 text-[0.9rem] text-ink-muted">
            See each tool&apos;s photo, when it&apos;s free, and roughly where to collect it. Your address is never shown.
          </p>
          <div className="mt-4">
            {isSignedIn ? (
              <ButtonLink href="/browse" size="sm">
                Browse all tools
              </ButtonLink>
            ) : (
              <ButtonLink href="/sign-up" size="sm">
                Join free
              </ButtonLink>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
}
