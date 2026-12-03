"use client";

import { useQuery } from "convex/react";
import { useMemo, useState } from "react";
import { PackageOpen } from "lucide-react";
import { api } from "@/convex/_generated/api";
import { CATEGORY_LABELS } from "@/convex/lib/domain";
import type { ToolCategory } from "@/convex/lib/validators";
import { EmptyState, Skeleton } from "@/components/ui/states";
import { CategoryFilter } from "@/components/tools/category-filter";

/**
 * Live list from the public Convex query, which only returns names and
 * categories. There's nothing more to hide here because nothing more is sent.
 */
export function PublicToolList() {
  const tools = useQuery(api.tools.listPublic);
  const [category, setCategory] = useState<ToolCategory | null>(null);

  const available = useMemo(
    () => new Set((tools ?? []).map((tool) => tool.category)),
    [tools],
  );
  const visible = (tools ?? []).filter((tool) => !category || tool.category === category);

  if (tools === undefined) {
    return (
      <div role="status" className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        <span className="sr-only">Loading tools…</span>
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-16 rounded-xl" />
        ))}
      </div>
    );
  }

  if (tools.length === 0) {
    return (
      <EmptyState icon={PackageOpen} title="The shelf is empty for now">
        Nobody has listed a tool yet. Sign in and be the first to lend something.
      </EmptyState>
    );
  }

  return (
    <div>
      <CategoryFilter value={category} onChange={setCategory} only={available} label="Filter public tools by category" />
      <ul className="mt-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-3" aria-live="polite">
        {visible.map((tool, index) => (
          <li
            key={`${tool.name}-${index}`}
            className="flex items-center justify-between gap-3 rounded-xl border border-line bg-surface px-4 py-3.5"
          >
            <span className="font-medium">{tool.name}</span>
            <span className="text-sm text-ink-muted">{CATEGORY_LABELS[tool.category]}</span>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-sm text-ink-muted">
        Showing {visible.length} of {tools.length} listed tools. Owners, descriptions and dates are visible to members only.
      </p>
    </div>
  );
}
