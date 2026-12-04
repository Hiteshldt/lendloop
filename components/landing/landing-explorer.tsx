"use client";

import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import { useQuery } from "convex/react";
import { useMemo } from "react";
import { api } from "@/convex/_generated/api";
import { CATEGORIES, CATEGORY_LABELS } from "@/convex/lib/domain";
import type { ToolCategory } from "@/convex/lib/validators";
import { Skeleton } from "@/components/ui/states";
import drill from "@/public/demo/drill.jpg";
import jack from "@/public/demo/jack.jpg";
import ladder from "@/public/demo/ladder.jpg";
import mixer from "@/public/demo/mixer.jpg";
import socket from "@/public/demo/socket.jpg";
import tent from "@/public/demo/tent.jpg";
import trimmer from "@/public/demo/trimmer.jpg";
import washer from "@/public/demo/washer.jpg";

/**
 * Static category pictures (public-domain photos bundled with the app). They
 * illustrate a category, not a listing: the public query still returns only
 * each tool's name and category, so listing photos stay members-only.
 */
const CATEGORY_PHOTOS: Record<ToolCategory, StaticImageData> = {
  power_tools: drill,
  hand_tools: socket,
  garden: trimmer,
  kitchen: mixer,
  camping: tent,
  automotive: jack,
  cleaning: washer,
  household: ladder,
};

/** Category photo tiles with live counts. Each opens Browse filtered (sign-in first if needed). */
export function CategoryTiles() {
  const tools = useQuery(api.tools.listPublic);
  const counts = useMemo(() => {
    const map = new Map<ToolCategory, number>();
    for (const tool of tools ?? []) map.set(tool.category, (map.get(tool.category) ?? 0) + 1);
    return map;
  }, [tools]);

  return (
    <ul className="-mx-4 flex snap-x scroll-px-4 gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-4 sm:gap-6 sm:overflow-visible sm:px-0 lg:grid-cols-8">
      {CATEGORIES.map((value) => {
        const count = counts.get(value) ?? 0;
        return (
          <li key={value} className="w-24 shrink-0 snap-start sm:w-auto">
            <Link href={`/browse?category=${value}`} className="group block text-center focus-visible:outline-offset-4">
              <span className="relative mx-auto block aspect-square w-full max-w-[9rem] overflow-hidden rounded-full bg-sunken">
                <Image
                  src={CATEGORY_PHOTOS[value]}
                  alt=""
                  fill
                  sizes="(min-width: 1024px) 144px, 96px"
                  placeholder="blur"
                  className="object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </span>
              <span className="mt-2.5 block text-sm leading-tight font-semibold group-hover:underline">
                {CATEGORY_LABELS[value]}
              </span>
              <span className="block text-xs text-ink-muted">
                {tools === undefined ? " " : count === 0 ? "None yet" : `${count} to borrow`}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** Everything currently listed, as links into Browse. Names and categories only. */
export function ShelfChips() {
  const tools = useQuery(api.tools.listPublic);

  if (tools === undefined) {
    return (
      <div role="status" className="flex flex-wrap gap-2">
        <span className="sr-only">Loading tools…</span>
        {Array.from({ length: 10 }, (_, i) => (
          <Skeleton key={i} className="h-10 w-36 rounded-full" />
        ))}
      </div>
    );
  }
  if (tools.length === 0) {
    return <p className="text-ink-muted">Nothing listed yet. Sign in and be the first to lend something.</p>;
  }
  return (
    <ul className="flex flex-wrap gap-2">
      {tools.map((tool, index) => (
        <li key={`${tool.name}-${index}`}>
          <Link
            href={`/browse?q=${encodeURIComponent(tool.name)}`}
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-line bg-surface px-4 text-sm font-semibold transition-colors hover:border-brand-700 hover:bg-brand-50"
          >
            {tool.name}
            <span className="hidden font-normal text-ink-muted sm:inline">· {CATEGORY_LABELS[tool.category]}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function ShelfCount() {
  const tools = useQuery(api.tools.listPublic);
  return tools === undefined ? null : <span className="ml-1.5 font-normal text-ink-muted">({tools.length})</span>;
}
