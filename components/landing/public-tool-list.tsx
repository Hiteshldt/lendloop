"use client";

import { useQuery } from "convex/react";
import { useMemo, useState } from "react";
import { PackageOpen } from "lucide-react";
import { api } from "@/convex/_generated/api";
import { CATEGORY_LABELS } from "@/convex/lib/domain";
import type { ToolCategory } from "@/convex/lib/validators";
import { EmptyState, Skeleton } from "@/components/ui/states";
import { CategoryFilter } from "@/components/tools/category-filter";
import { ToolVisual } from "@/components/tools/tool-visual";

/**
 * Live list from the public Convex query, which only returns names and
 * categories. There's nothing more to hide here because nothing more is sent.
 */
export function PublicToolList() {
  const tools = useQuery(api.tools.listPublic);
  const [category, setCategory] = useState<ToolCategory | null>(null);

  const available = useMemo(() => new Set((tools ?? []).map((tool) => tool.category)), [tools]);
  const visible = (tools ?? []).filter((tool) => !category || tool.category === category);

  if (tools === undefined) {
    return (
      <div role="status" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <span className="sr-only">Loading tools…</span>
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-[4.5rem]" />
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
      <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3" aria-live="polite">
        {visible.map((tool, index) => (
          <li key={`${tool.name}-${index}`} className="flex items-center gap-4 border border-line bg-surface p-2.5 pr-4">
            <ToolVisual category={tool.category} className="size-14 shrink-0" iconClassName="size-6" />
            <div className="min-w-0">
              <p className="truncate font-semibold">{tool.name}</p>
              <p className="text-sm text-ink-muted">{CATEGORY_LABELS[tool.category]}</p>
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-5 text-sm text-ink-muted">
        Showing {visible.length} of {tools.length} listed tools. Owners, descriptions and dates are visible to members only.
      </p>
    </div>
  );
}

/** The live number of listed tools, from the same public query. */
export function ShelfCount() {
  const tools = useQuery(api.tools.listPublic);
  if (tools === undefined) return <Skeleton className="mx-auto h-16 w-24 bg-white/40" />;
  return <>{tools.length}</>;
}
