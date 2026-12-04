import Link from "next/link";
import type { ToolCategory, ToolCondition } from "@/convex/lib/validators";
import { CATEGORY_LABELS, CONDITION_LABELS } from "@/convex/lib/domain";
import { cn } from "@/lib/cn";
import { AvailabilityLabel, TrustedLenderBadge, type Availability } from "./availability";
import { ToolVisual } from "./tool-visual";

export type ToolCardData = {
  name: string;
  category: ToolCategory;
  condition: ToolCondition;
  photoUrl: string | null;
  owner: { name: string; isTrustedLender: boolean };
  availability: Availability;
  isOwn?: boolean;
};

/** A listing in the Browse grid. `href` is omitted for the live preview while creating a listing. */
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
  const body = (
    <>
      <div className="relative overflow-hidden rounded-xl">
        <ToolVisual
          category={tool.category}
          photoUrl={tool.photoUrl}
          className="aspect-[4/3] w-full transition-transform duration-300 group-hover:scale-[1.02]"
        />
        <AvailabilityLabel
          availability={tool.availability}
          className="absolute top-3 left-3 rounded-full bg-surface/95 px-2.5 py-1 text-[0.8rem] shadow-sm"
        />
        {tool.isOwn && (
          <span className="absolute right-3 bottom-3 rounded-full bg-navy-900 px-2.5 py-1 text-[0.72rem] font-semibold text-white">
            Your listing
          </span>
        )}
      </div>
      <div className="pt-3">
        <p className="text-[1rem] leading-snug font-semibold group-hover:underline group-hover:underline-offset-2">
          {tool.name}
        </p>
        <p className="mt-0.5 text-sm text-ink-muted">
          {meta ?? `${CATEGORY_LABELS[tool.category]} · ${CONDITION_LABELS[tool.condition]}`}
        </p>
        <p className="mt-1 text-[0.95rem] font-bold">Free to borrow</p>
        <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-ink-muted">
          <span>Lent by {tool.owner.name}</span>
          {tool.owner.isTrustedLender && <TrustedLenderBadge />}
        </p>
      </div>
    </>
  );

  return href ? (
    <Link href={href} className={cn("group block focus-visible:outline-offset-4", className)}>
      {body}
    </Link>
  ) : (
    <div className={cn("group block", className)}>{body}</div>
  );
}
