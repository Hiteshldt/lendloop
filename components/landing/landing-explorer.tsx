"use client";

import Link from "next/link";
import { useQuery } from "convex/react";
import { useMemo } from "react";
import { api } from "@/convex/_generated/api";
import { CATEGORIES, CATEGORY_LABELS } from "@/convex/lib/domain";
import type { ToolCategory } from "@/convex/lib/validators";
import { CategoryArt } from "@/components/brand/category-art";
import { TOOL_GRID, ToolCard, ToolGridSkeleton, rowFill } from "@/components/tools/tool-card";
import { Reveal } from "@/components/ui/reveal";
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

/** The newest listings as the same cards Browse uses, one row on wide screens. Each opens a search for it in Browse. */
export function NewestTools() {
  const tools = useQuery(api.tools.listPublic);

  if (tools === undefined) {
    return <ToolGridSkeleton count={6} members={false} label="Loading tools…" grid={TOOL_GRID} rows={1} />;
  }
  if (tools.length === 0) {
    return (
      <p className="card px-5 py-8 text-center text-ink-muted">
        Nothing listed yet.{" "}
        <Link href="/listings/new" className="font-semibold text-brand-700 hover:underline">
          Be the first to lend something
        </Link>
      </p>
    );
  }
  return (
    <ul className={TOOL_GRID}>
      {tools.slice(0, 6).map((tool, index) => (
        <li key={`${tool.name}-${index}`} className={rowFill(index, 1)}>
          <Reveal delay={index * 0.06} className="h-full">
            <ToolCard tool={tool} href={`/browse?q=${encodeURIComponent(tool.name)}`} />
          </Reveal>
        </li>
      ))}
    </ul>
  );
}
