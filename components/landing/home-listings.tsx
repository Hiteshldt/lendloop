"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import { useQuery } from "convex/react";
import { useSyncExternalStore } from "react";
import { api } from "@/convex/_generated/api";
import { CATEGORIES, CATEGORY_LABELS } from "@/convex/lib/domain";
import type { ToolCategory } from "@/convex/lib/validators";
import { useMemberQuery } from "@/lib/hooks";
import { CardRow, ROW_ITEM } from "@/components/tools/tool-row";
import { TOOL_GRID, ToolCard, ToolCardSkeleton, type ToolCardData } from "@/components/tools/tool-card";
import { Skeleton } from "@/components/ui/states";

/**
 * The listings on the home page, as rows that scroll sideways (newest, free
 * today, by pickup area, by kind of job), or as a grid of results after a
 * search or a category tile.
 *
 * Members get the same data as Browse, photos included. Visitors get only
 * the public query's name and category (the brief allows nothing else), so
 * their cards show the category's clay picture and open Browse after sign-in.
 */

type Item = ToolCardData & { key: string; href: string };
type Row = { id: string; title: string; description?: string; href?: string; items: Item[] };

/** Rows by kind of job mix a few categories, so each row has enough cards and varied pictures. */
const GROUPS: { id: string; title: string; categories: ToolCategory[] }[] = [
  { id: "fix", title: "Fix and build", categories: ["power_tools", "hand_tools", "automotive"] },
  { id: "outdoors", title: "Garden and outdoors", categories: ["garden", "camping"] },
  { id: "house", title: "Around the house", categories: ["household", "cleaning", "kitchen"] },
];

/** A row with fewer cards looks like an empty shelf, so it's left out. */
const MIN_ROW = 3;
const MAX_ROW = 14;
const MAX_AREA_ROWS = 3;

const slug = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, "-");

function buildRows(items: Item[], member: boolean): Row[] {
  const rows: Row[] = [
    {
      id: "row-newest",
      title: "Just listed near you",
      description: member ? "The newest tools from your neighbors" : "Sign in to see photos, free dates and pickup areas",
      href: "/browse",
      items: items.slice(0, MAX_ROW),
    },
  ];
  if (member) {
    const freeToday = items.filter((item) => item.availability?.state !== "on_loan");
    if (freeToday.length >= MIN_ROW && freeToday.length < items.length) {
      rows.push({ id: "row-free", title: "Free to borrow today", description: "Not lent out right now", items: freeToday.slice(0, MAX_ROW) });
    }
    const byArea = new Map<string, Item[]>();
    for (const item of items) {
      if (item.area) byArea.set(item.area, [...(byArea.get(item.area) ?? []), item]);
    }
    [...byArea]
      .filter(([, list]) => list.length >= MIN_ROW)
      .sort((a, b) => b[1].length - a[1].length)
      .slice(0, MAX_AREA_ROWS)
      .forEach(([area, list]) =>
        rows.push({ id: `row-area-${slug(area)}`, title: `Pickup around ${area}`, items: list.slice(0, MAX_ROW) }),
      );
  }
  for (const group of GROUPS) {
    const list = items.filter((item) => group.categories.includes(item.category));
    if (list.length >= MIN_ROW && list.length < items.length) {
      rows.push({ id: `row-${group.id}`, title: group.title, items: list.slice(0, MAX_ROW) });
    }
  }
  return rows;
}

// Render the loading state on the server and in the first client pass, so hydration always matches.
const subscribe = () => () => {};
const onClient = () => true;
const onServer = () => false;

export function HomeListings() {
  const params = useSearchParams();
  const search = (params.get("q") ?? "").trim().slice(0, 60);
  const picked = params.get("category") as ToolCategory | null;
  const category = picked && CATEGORIES.includes(picked) ? picked : undefined;
  const filtered = Boolean(search || category);

  const hydrated = useSyncExternalStore(subscribe, onClient, onServer);
  const { isLoaded, isSignedIn } = useAuth();
  const known = hydrated && isLoaded;
  const member = known && Boolean(isSignedIn);
  const args = { search: search || undefined, category };

  const memberTools = useMemberQuery(api.tools.browse, member ? args : "skip");
  const publicTools = useQuery(api.tools.listPublic, known && !member ? args : "skip");

  const items: Item[] | undefined = member
    ? memberTools?.map((tool) => ({ ...tool, key: tool._id, href: `/tools/${tool._id}` }))
    : publicTools?.map((tool, index) => ({
        ...tool,
        key: `${tool.name}-${index}`,
        href: `/browse?${new URLSearchParams({ q: tool.name, category: tool.category })}`,
      }));

  if (filtered) {
    return <Results search={search} category={category} items={items} member={member} />;
  }
  if (items === undefined) return <RowSkeleton />;
  if (items.length === 0) {
    return (
      <p className="card px-5 py-10 text-center text-ink-muted">
        Nothing listed yet.{" "}
        <Link href="/listings/new" className="font-semibold text-brand-700 hover:underline">
          Be the first to lend something
        </Link>
      </p>
    );
  }

  return (
    <div className="space-y-10 sm:space-y-12">
      {buildRows(items, member).map((row) => (
        <CardRow key={row.id} id={row.id} title={row.title} description={row.description} href={row.href}>
          {row.items.map((item) => (
            <li key={item.key} className={ROW_ITEM}>
              <ToolCard tool={item} href={item.href} />
            </li>
          ))}
        </CardRow>
      ))}
    </div>
  );
}

function Results({
  search,
  category,
  items,
  member,
}: {
  search: string;
  category?: ToolCategory;
  items?: Item[];
  member: boolean;
}) {
  const browse = new URLSearchParams();
  if (search) browse.set("q", search);
  if (category) browse.set("category", category);

  return (
    <section aria-labelledby="results-heading">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <h2 id="results-heading" className="text-[1.25rem] leading-tight wrap-anywhere sm:text-[1.375rem]">
            {search ? `Results for “${search}”` : CATEGORY_LABELS[category!]}
            {search && category && <span className="text-ink-muted"> in {CATEGORY_LABELS[category]}</span>}
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            {items === undefined
              ? "Looking…"
              : `${items.length} ${items.length === 1 ? "tool" : "tools"}${member ? "" : " · Sign in to see photos, free dates and pickup areas"}`}
          </p>
        </div>
        <div className="flex items-center gap-4 text-sm font-semibold">
          <Link href="/#tool-results" className="text-ink-muted hover:text-ink hover:underline">
            Clear
          </Link>
          <Link href={`/browse?${browse}`} className="text-brand-700 hover:underline">
            {member ? "Open in Browse" : "Sign in to see details"}
          </Link>
        </div>
      </div>
      {items === undefined ? (
        <div role="status" className={TOOL_GRID}>
          <span className="sr-only">Loading tools…</span>
          {Array.from({ length: 6 }, (_, i) => (
            <ToolCardSkeleton key={i} members={member} />
          ))}
        </div>
      ) : items.length === 0 ? (
        <p role="status" className="card px-5 py-10 text-center text-ink-muted">
          No tools match. Try another word or category.
        </p>
      ) : (
        <ul className={TOOL_GRID}>
          {items.map((item) => (
            <li key={item.key}>
              <ToolCard tool={item} href={item.href} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** The first row's shape while listings load, so nothing jumps. */
function RowSkeleton() {
  return (
    <div role="status">
      <span className="sr-only">Loading tools…</span>
      <Skeleton className="mb-4 h-6 w-56" />
      <div className="-mx-4 flex gap-5 overflow-hidden px-4 py-1 sm:-mx-1 sm:px-1">
        {Array.from({ length: 7 }, (_, i) => (
          <ToolCardSkeleton key={i} className={ROW_ITEM} />
        ))}
      </div>
    </div>
  );
}
