"use client";

import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import { useQuery } from "convex/react";
import { useSyncExternalStore } from "react";
import { api } from "@/convex/_generated/api";
import type { ToolCategory } from "@/convex/lib/validators";
import { useMemberQuery } from "@/lib/hooks";
import { CardRow, ROW_ITEM } from "@/components/tools/tool-row";
import { ToolCard, ToolCardSkeleton, type ToolCardData } from "@/components/tools/tool-card";
import { Skeleton } from "@/components/ui/states";

/**
 * The listings on the home page: one row of the newest tools that scrolls
 * sideways, and further down, the row an admin hand-picked. Searches and
 * category tiles open Browse.
 *
 * Members get the same data as Browse, photos included. Visitors get only
 * the public query's name and category (the brief allows nothing else), so
 * their cards show the category's clay picture and open Browse after sign-in.
 */

type Item = ToolCardData & { key: string; href: string };

const ROW_LENGTH = 16;

// Render the loading state on the server and in the first client pass, so hydration always matches.
const subscribe = () => () => {};
const onClient = () => true;
const onServer = () => false;

/** Whether we know yet who's looking, and whether it's a signed-in member. */
function useAudience() {
  const hydrated = useSyncExternalStore(subscribe, onClient, onServer);
  const { isLoaded, isSignedIn } = useAuth();
  const known = hydrated && isLoaded;
  return { known, member: known && Boolean(isSignedIn) };
}

const publicHref = (tool: { name: string; category: ToolCategory }) =>
  `/browse?${new URLSearchParams({ q: tool.name, category: tool.category })}`;

export function HomeListings() {
  const { known, member } = useAudience();
  const memberTools = useMemberQuery(api.tools.browse, member ? {} : "skip");
  const publicTools = useQuery(api.tools.listPublic, known && !member ? {} : "skip");

  const items: Item[] | undefined = member
    ? memberTools?.map((tool) => ({ ...tool, key: tool._id, href: `/tools/${tool._id}` }))
    : publicTools?.map((tool, index) => ({ ...tool, key: `${tool.name}-${index}`, href: publicHref(tool) }));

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
    <CardRow
      id="newest-heading"
      title="Just listed near you"
      description={member ? "The newest tools from your neighbors" : "Sign in to see photos, free dates and pickup areas"}
      href="/browse"
    >
      {items.slice(0, ROW_LENGTH).map((item) => (
        <li key={item.key} className={ROW_ITEM}>
          <ToolCard tool={item} href={item.href} />
        </li>
      ))}
    </CardRow>
  );
}

/**
 * Listings an admin hand-picked (Admin → Listings). Hidden until there are
 * some, and while loading, so an empty row never flashes.
 */
export function HandPickedRow() {
  const { known, member } = useAudience();
  const memberTools = useMemberQuery(api.tools.handPicked, member ? {} : "skip");
  const publicTools = useQuery(api.tools.listHandPickedPublic, known && !member ? {} : "skip");
  const items: Item[] | undefined = member
    ? memberTools?.map((tool) => ({ ...tool, key: tool._id, href: `/tools/${tool._id}` }))
    : publicTools?.map((tool, index) => ({ ...tool, key: `${tool.name}-${index}`, href: publicHref(tool) }));
  if (!items || items.length === 0) return null;

  return (
    <CardRow
      id="handpicked-heading"
      title="Hand-picked by our team"
      description={member ? "A few favorites from around the neighborhood" : "Sign in to see photos, free dates and pickup areas"}
    >
      {items.map((item) => (
        <li key={item.key} className={ROW_ITEM}>
          <ToolCard tool={item} href={item.href} />
        </li>
      ))}
    </CardRow>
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
