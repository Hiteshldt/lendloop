"use client";

import Link from "next/link";
import { useQuery } from "convex/react";
import { useMemo } from "react";
import { api } from "@/convex/_generated/api";
import { CATEGORIES, CATEGORY_LABELS } from "@/convex/lib/domain";
import type { ToolCategory } from "@/convex/lib/validators";
import { CategoryArt } from "@/components/brand/category-art";
import { cn } from "@/lib/cn";

/**
 * Everything here comes from the public query, which returns only each tool's
 * name and category. Pictures are the category illustrations, so listing
 * photos stay members-only.
 */

const TILE =
  "group flex items-center gap-3 rounded-2xl bg-surface p-2 pr-3 ring-1 ring-line transition " +
  "shadow-[0_1px_2px_rgb(23_23_56/0.05)] hover:-translate-y-0.5 hover:ring-brand-300 " +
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

const NEWEST_GRID = "grid gap-2.5 sm:grid-cols-2 sm:gap-3 lg:grid-cols-4";
/** Phones show the first four; wider screens two full rows. */
const shown = (index: number) => (index >= 4 ? "hidden sm:block" : undefined);

/** The newest listings as compact rows, each linking to a search for it in Browse. */
export function NewestTools() {
  const tools = useQuery(api.tools.listPublic);

  if (tools === undefined) {
    return (
      <ul role="status" aria-label="Loading tools" className={NEWEST_GRID}>
        {Array.from({ length: 8 }, (_, i) => (
          <li key={i} className={cn("flex items-center gap-3 rounded-2xl bg-surface p-2.5 ring-1 ring-line", shown(i))}>
            <span className="size-16 shrink-0 animate-pulse rounded-xl bg-sunken" />
            <span className="flex-1 space-y-2">
              <span className="block h-3.5 w-2/3 animate-pulse rounded bg-sunken" />
              <span className="block h-3 w-1/3 animate-pulse rounded bg-sunken" />
            </span>
          </li>
        ))}
      </ul>
    );
  }
  if (tools.length === 0) {
    return (
      <p className="rounded-2xl border border-line bg-surface px-5 py-8 text-center text-ink-muted">
        Nothing listed yet.{" "}
        <Link href="/listings/new" className="font-semibold text-brand-700 hover:underline">
          Be the first to lend something
        </Link>
      </p>
    );
  }
  return (
    <ul className={NEWEST_GRID}>
      {tools.slice(0, 8).map((tool, index) => (
        <li key={`${tool.name}-${index}`} className={shown(index)}>
          <Link href={`/browse?q=${encodeURIComponent(tool.name)}`} className={cn(TILE, "p-2.5")}>
            <CategoryArt category={tool.category} sizes="72px" className="size-[4.5rem] rounded-xl" imageClassName={LIFT} />
            <span className="min-w-0">
              <span className="block truncate font-semibold group-hover:underline">{tool.name}</span>
              <span className="block truncate text-sm text-ink-muted">{CATEGORY_LABELS[tool.category]}</span>
              <span className="mt-1 block text-xs font-semibold text-green-ink">Free to borrow</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
