import Link from "next/link";
import { MapPin } from "lucide-react";
import type { ToolCategory, ToolCondition } from "@/convex/lib/validators";
import { CATEGORY_LABELS, CONDITION_LABELS } from "@/convex/lib/domain";
import { Skeleton } from "@/components/ui/states";
import { cn } from "@/lib/cn";
import { AvailabilityLabel, TrustedLenderBadge, type Availability } from "./availability";
import { ToolVisual } from "./tool-visual";

/**
 * What a card can show. Only name and category are required, so the public
 * landing page (which knows nothing else) uses the same card as Browse.
 */
export type ToolCardData = {
  name: string;
  category: ToolCategory;
  condition?: ToolCondition;
  photoUrl?: string | null;
  /** The listing's neighborhood, for members. */
  area?: string | null;
  owner?: { name: string; isTrustedLender: boolean };
  availability?: Availability;
  isOwn?: boolean;
  /** The listing form's preview before a category is chosen. */
  placeholder?: boolean;
};

/** The grid for full-width rows of tool cards (similar tools, my listings). */
export const TOOL_GRID =
  "grid grid-cols-2 gap-x-3 gap-y-5 sm:gap-x-5 sm:gap-y-6 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6";

/** The same card width next to Browse's filter column. */
export const TOOL_GRID_BESIDE_FILTERS =
  "grid grid-cols-2 gap-x-3 gap-y-5 sm:gap-x-5 sm:gap-y-6 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5";

/**
 * For a fixed number of rows: hides the cards that would start an incomplete
 * row at the current column count (2, 3, 4, 5 or 6 columns).
 */
export function rowFill(index: number, rows: 1 | 2): string | undefined {
  if (rows === 2) {
    if (index >= 10) return "hidden 2xl:block";
    if (index >= 8) return "hidden xl:block";
    if (index >= 6) return "hidden lg:block";
    return undefined;
  }
  // One row from md up, two rows of two on phones.
  if (index >= 5) return "hidden 2xl:block";
  if (index >= 4) return "hidden xl:block";
  if (index === 3) return "md:hidden lg:block";
  return undefined;
}

/** A listing card. `href` is omitted for the live preview while creating a listing. */
export function ToolCard({
  tool,
  href,
  meta,
  className,
}: {
  tool: ToolCardData;
  href?: string;
  /** Replaces "Category · Condition", e.g. while the listing form is incomplete. */
  meta?: string;
  className?: string;
}) {
  const subtitle =
    meta ??
    (tool.condition
      ? `${CATEGORY_LABELS[tool.category]} · ${CONDITION_LABELS[tool.condition]}`
      : CATEGORY_LABELS[tool.category]);

  const body = (
    <>
      <div className="relative">
        <ToolVisual
          category={tool.category}
          photoUrl={tool.photoUrl}
          placeholder={tool.placeholder}
          sizes="(min-width: 768px) 240px, 50vw"
          className="aspect-[4/3] w-full border-b border-line"
        />
        {tool.isOwn && (
          <span className="absolute top-2 left-2 rounded-full bg-surface px-2 py-0.5 text-[0.75rem] font-semibold shadow-sm">
            Your listing
          </span>
        )}
        <span className="absolute right-2 bottom-2 rounded-full bg-navy-900/85 px-2 py-0.5 text-[0.75rem] font-semibold text-white">
          Free to borrow
        </span>
      </div>
      <div className="flex flex-1 flex-col px-3 pt-2.5 pb-3">
        <p className="truncate text-[0.95rem] font-semibold group-hover:underline group-hover:underline-offset-2">
          {tool.name}
        </p>
        <p className="truncate text-[0.8rem] text-ink-muted">{subtitle}</p>
        {tool.area && (
          <p className="mt-0.5 flex items-center gap-1 text-[0.8rem] text-ink-muted">
            <MapPin aria-hidden className="size-3.5 shrink-0" />
            <span className="truncate">
              <span className="sr-only">Pickup around </span>
              {tool.area}
            </span>
          </p>
        )}
        {tool.availability && (
          <AvailabilityLabel availability={tool.availability} className="mt-1.5 max-w-full text-[0.8rem]" />
        )}
        {tool.owner && (
          <p className="mt-auto flex items-center gap-1.5 pt-2.5 text-[0.8rem] text-ink-muted">
            <span
              aria-hidden
              className="grid size-6 shrink-0 place-items-center rounded-full bg-brand-100 text-[0.7rem] font-bold text-brand-700 uppercase"
            >
              {tool.owner.name.slice(0, 1)}
            </span>
            <span className="truncate">
              <span className="sr-only">Lent by </span>
              {tool.owner.name}
            </span>
            {tool.owner.isTrustedLender && <TrustedLenderBadge compact />}
          </p>
        )}
      </div>
    </>
  );

  const shell = "card group flex h-full flex-col overflow-hidden transition-[border-color,box-shadow] duration-200";

  return href ? (
    <Link
      href={href}
      className={cn(
        shell,
        "hover:border-brand-300 hover:shadow-[0_14px_28px_-16px_rgb(23_23_56/0.4)] focus-visible:outline-offset-2",
        className,
      )}
    >
      {body}
    </Link>
  ) : (
    <div className={cn(shell, className)}>{body}</div>
  );
}

/** Card-shaped placeholders in the same grid, so nothing jumps when data arrives. */
export function ToolGridSkeleton({
  count = 12,
  label = "Loading tools…",
  members = true,
  grid = TOOL_GRID,
  rows = 2,
}: {
  count?: number;
  label?: string;
  /** Members' cards also show availability and the owner. */
  members?: boolean;
  /** Another grid, e.g. beside Browse's filters; all `count` cards are then shown. */
  grid?: string;
  /** In TOOL_GRID, how many full rows to fill. */
  rows?: 1 | 2;
}) {
  return (
    <div role="status" aria-live="polite">
      <span className="sr-only">{label}</span>
      <div className={grid}>
        {Array.from({ length: count }, (_, i) => (
          <div
            key={i}
            className={cn("card overflow-hidden", grid === TOOL_GRID && rowFill(i, rows))}
          >
            <div aria-hidden className="aspect-[4/3] w-full animate-pulse bg-sunken" />
            <div className="space-y-2 px-3 pt-3 pb-3.5">
              <Skeleton className="h-3.5 w-3/4" />
              <Skeleton className="h-3 w-1/2" />
              {members && <Skeleton className="h-3 w-2/5" />}
              {members && <Skeleton className="mt-3 h-5 w-1/2" />}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
