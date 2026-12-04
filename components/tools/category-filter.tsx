"use client";

import Image from "next/image";
import { CATEGORIES, CATEGORY_LABELS } from "@/convex/lib/domain";
import type { ToolCategory } from "@/convex/lib/validators";
import { CATEGORY_ART } from "@/components/brand/art";
import { cn } from "@/lib/cn";

/**
 * Single-choice category chips, each with its clay illustration. One row that
 * scrolls sideways when it doesn't fit. Buttons with aria-pressed, so it works
 * with keyboards and screen readers.
 */
export function CategoryFilter({
  value,
  onChange,
  label,
}: {
  value: ToolCategory | null;
  onChange: (value: ToolCategory | null) => void;
  label: string;
}) {
  const chip = (active: boolean) =>
    cn(
      "flex h-10 shrink-0 items-center gap-2 rounded-full border text-sm font-semibold whitespace-nowrap transition-colors",
      active ? "border-navy-900 bg-navy-900 text-white" : "border-line bg-surface text-ink hover:border-line-strong",
    );

  return (
    <div
      role="group"
      aria-label={label}
      className="-mx-4 overflow-x-auto px-4 py-1 [scrollbar-width:thin] sm:-mx-6 sm:px-6 lg:-mx-10 lg:px-10"
    >
      <div className="flex gap-2">
        <button type="button" aria-pressed={value === null} onClick={() => onChange(null)} className={cn(chip(value === null), "px-4")}>
          All tools
        </button>
        {CATEGORIES.map((category) => {
          const active = value === category;
          return (
            <button
              key={category}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(active ? null : category)}
              className={cn(chip(active), "pr-4 pl-1")}
            >
              <span aria-hidden className="relative size-8 overflow-hidden rounded-full bg-clay">
                <Image src={CATEGORY_ART[category]} alt="" fill sizes="32px" className="object-cover" />
              </span>
              {CATEGORY_LABELS[category]}
            </button>
          );
        })}
      </div>
    </div>
  );
}
