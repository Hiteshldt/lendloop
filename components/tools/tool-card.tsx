import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import type { ToolCategory, ToolCondition } from "@/convex/lib/validators";
import { CATEGORY_LABELS } from "@/convex/lib/domain";
import { Skeleton } from "@/components/ui/states";
import { cn } from "@/lib/cn";
import { AvailabilityLabel, type Availability } from "./availability";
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
  "grid grid-cols-2 gap-x-4 gap-y-7 sm:gap-x-5 sm:gap-y-8 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6";

/** The same card width next to Browse's filter column. */
export const TOOL_GRID_BESIDE_FILTERS =
  "grid grid-cols-2 gap-x-4 gap-y-7 sm:gap-x-5 sm:gap-y-8 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5";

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

/**
 * A listing card in the style of a stay on Airbnb: the picture with rounded
 * corners and no box around it, a small pill on the picture (Trusted Lender,
 * or your own listing), then the name, the category and pickup area, and
 * whether it's free. Condition and the owner's name are on the tool page.
 * Photos fill the square; the tool page shows them whole (see ToolGallery).
 * `href` is omitted for the live preview while creating a listing.
 */
export function ToolCard({
  tool,
  href,
  meta,
  className,
}: {
  tool: ToolCardData;
  href?: string;
  /** Replaces the category name, e.g. while the listing form has no category yet. */
  meta?: string;
  className?: string;
}) {
  const kind = meta ?? CATEGORY_LABELS[tool.category];
  const pill = tool.isOwn ? "Your listing" : tool.owner?.isTrustedLender ? "Trusted Lender" : null;

  const body = (
    <>
      <div className="relative">
        <ToolVisual
          category={tool.category}
          photoUrl={tool.photoUrl}
          placeholder={tool.placeholder}
          sizes="(min-width: 1280px) 240px, (min-width: 768px) 25vw, 50vw"
          className="aspect-square w-full rounded-2xl ring-1 ring-line"
        />
        {pill && (
          <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-ink shadow-[0_1px_4px_rgb(23_23_56/0.22)]">
            {!tool.isOwn && <ShieldCheck aria-hidden className="size-3.5 text-brand-700" />}
            {pill}
          </span>
        )}
      </div>
      <div className="mt-2.5 min-w-0 px-0.5 text-[0.875rem] leading-snug">
        <p className="truncate text-[0.95rem] font-semibold text-ink group-hover:underline group-hover:underline-offset-2">{tool.name}</p>
        <p className="mt-0.5 truncate text-ink-muted">
          {kind}
          {tool.area && (
            <>
              {" · "}
              <span className="sr-only">pickup around </span>
              {tool.area}
            </>
          )}
        </p>
        {tool.availability && <AvailabilityLabel availability={tool.availability} className="mt-1 max-w-full text-[0.85rem]" />}
      </div>
    </>
  );

  const shell = "group block min-w-0 rounded-2xl";

  return href ? (
    <Link href={href} className={cn(shell, "focus-visible:outline-offset-4", className)}>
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
  /** Members' cards also show availability. */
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
          <ToolCardSkeleton key={i} members={members} className={grid === TOOL_GRID ? rowFill(i, rows) : undefined} />
        ))}
      </div>
    </div>
  );
}

/** One card's placeholder: the square picture and its lines of text. */
export function ToolCardSkeleton({ members = true, className }: { members?: boolean; className?: string }) {
  return (
    <div aria-hidden className={className}>
      <div className="aspect-square w-full animate-pulse rounded-2xl bg-sunken" />
      <div className="mt-3 space-y-2 px-0.5">
        <Skeleton className="h-3.5 w-3/4" />
        <Skeleton className="h-3 w-1/2" />
        {members && <Skeleton className="h-3 w-2/5" />}
      </div>
    </div>
  );
}
