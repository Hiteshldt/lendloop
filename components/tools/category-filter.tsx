"use client";

import { LayoutGrid, type LucideIcon } from "lucide-react";
import { CATEGORIES, CATEGORY_LABELS } from "@/convex/lib/domain";
import type { ToolCategory } from "@/convex/lib/validators";
import { cn } from "@/lib/cn";
import { CATEGORY_ICONS } from "./tool-visual";

/**
 * Single-choice category strip with an icon per category, scrollable on
 * phones. Buttons with aria-pressed, so it works with keyboards and screen readers.
 */
export function CategoryFilter({
  value,
  onChange,
  only,
  label,
}: {
  value: ToolCategory | null;
  onChange: (value: ToolCategory | null) => void;
  only?: Set<ToolCategory>;
  label: string;
}) {
  const options = only ? CATEGORIES.filter((c) => only.has(c)) : CATEGORIES;
  const item = (key: string, text: string, Icon: LucideIcon, active: boolean, onClick: () => void) => (
    <button
      key={key}
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "flex min-w-[5.5rem] shrink-0 flex-col items-center gap-1.5 border-b-2 px-2 pt-1 pb-2.5 text-[0.8rem] font-semibold whitespace-nowrap transition-colors focus-visible:-outline-offset-2",
        active ? "border-ink text-ink" : "border-transparent text-ink-muted hover:border-line-strong hover:text-ink",
      )}
    >
      <Icon aria-hidden className="size-6" strokeWidth={1.6} />
      {text}
    </button>
  );

  return (
    <div role="group" aria-label={label} className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <div className="flex gap-1 border-b border-line">
        {item("all", "All tools", LayoutGrid, value === null, () => onChange(null))}
        {options.map((category) =>
          item(category, CATEGORY_LABELS[category], CATEGORY_ICONS[category], value === category, () =>
            onChange(value === category ? null : category),
          ),
        )}
      </div>
    </div>
  );
}
