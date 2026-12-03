"use client";

import { CATEGORIES, CATEGORY_LABELS } from "@/convex/lib/domain";
import type { ToolCategory } from "@/convex/lib/validators";
import { cn } from "@/lib/cn";

/** Single-choice category chips. Buttons with aria-pressed, so they work with keyboard and screen readers. */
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
  const chip = (active: boolean) =>
    cn(
      "h-9 rounded-full border px-3.5 text-sm font-medium transition-colors",
      active
        ? "border-forest-700 bg-forest-700 text-white"
        : "border-line-strong bg-surface text-ink hover:border-forest-600 hover:text-forest-800",
    );

  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      <button type="button" aria-pressed={value === null} className={chip(value === null)} onClick={() => onChange(null)}>
        All
      </button>
      {options.map((category) => (
        <button
          key={category}
          type="button"
          aria-pressed={value === category}
          className={chip(value === category)}
          onClick={() => onChange(value === category ? null : category)}
        >
          {CATEGORY_LABELS[category]}
        </button>
      ))}
    </div>
  );
}
