"use client";

import Link from "next/link";
import { useQuery } from "convex/react";
import { useMemo } from "react";
import { api } from "@/convex/_generated/api";
import { CATEGORIES, CATEGORY_LABELS } from "@/convex/lib/domain";
import type { ToolCategory } from "@/convex/lib/validators";
import { CategoryIcon } from "@/components/brand/category-icon";
import { cn } from "@/lib/cn";

/*
 * Everything here comes from the public query, which returns only each tool's
 * name and category. Listing photos stay members-only, so tools show their
 * category's icon.
 */

/** Tile labels have little room; the full name stays in Browse. */
const SHORT_LABELS: Partial<Record<ToolCategory, string>> = { camping: "Camping" };

/** A row of round category icons with live counts, like a shop's departments. Each opens Browse filtered (sign-in first if needed). */
export function CategoryTiles() {
  const tools = useQuery(api.tools.listPublic);
  const counts = useMemo(() => {
    const map = new Map<ToolCategory, number>();
    for (const tool of tools ?? []) map.set(tool.category, (map.get(tool.category) ?? 0) + 1);
    return map;
  }, [tools]);

  return (
    <ul className="grid grid-cols-4 gap-x-2 gap-y-4 sm:grid-cols-8">
      {CATEGORIES.map((value) => {
        const count = counts.get(value) ?? 0;
        return (
          <li key={value}>
            <Link
              href={`/browse?category=${value}`}
              className="group flex flex-col items-center gap-2 rounded-xl p-1 text-center"
            >
              <CategoryIcon
                category={value}
                className="size-14 rounded-full ring-1 ring-black/5 transition group-hover:ring-2 group-hover:ring-brand-700 sm:size-[4.5rem]"
                iconClassName="size-6 sm:size-7"
              />
              <span className="w-full">
                <span className="block text-[0.82rem] leading-tight font-semibold group-hover:underline sm:truncate sm:text-[0.9rem]">
                  {SHORT_LABELS[value] ?? CATEGORY_LABELS[value]}
                </span>
                <span className="mt-0.5 block h-4 text-[0.75rem] text-ink-muted">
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

/** Phones show the first four; wider screens all eight. */
const shown = (index: number) => (index >= 4 ? "hidden sm:block" : undefined);

/** The newest listings as compact tiles: an icon for the category, the name, and the category. */
export function NewestTools() {
  const tools = useQuery(api.tools.listPublic);

  if (tools === undefined) {
    return (
      <ul role="status" aria-label="Loading tools" className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => (
          <li key={i} className={cn("card flex items-center gap-3 p-2.5", shown(i))}>
            <span className="size-12 shrink-0 animate-pulse rounded-lg bg-sunken" />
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
      <p className="card px-4 py-8 text-center text-ink-muted">
        Nothing listed yet.{" "}
        <Link href="/listings/new" className="font-semibold text-brand-700 hover:underline">
          Be the first to lend something
        </Link>
      </p>
    );
  }

  return (
    <ul className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
      {tools.slice(0, 8).map((tool, index) => (
        <li key={`${tool.name}-${index}`} className={shown(index)}>
          <Link
            href={`/browse?q=${encodeURIComponent(tool.name)}`}
            className="card group flex items-center gap-3 p-2.5 transition-colors hover:border-line-strong/50"
          >
            <CategoryIcon category={tool.category} className="size-12 rounded-lg" iconClassName="size-5" />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold group-hover:underline group-hover:underline-offset-2">{tool.name}</span>
              <span className="block truncate text-[0.82rem] text-ink-muted">{CATEGORY_LABELS[tool.category]}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
