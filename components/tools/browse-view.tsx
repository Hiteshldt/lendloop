"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { CATEGORIES } from "@/convex/lib/domain";
import { PackageSearch, Plus, Search } from "lucide-react";
import { api } from "@/convex/_generated/api";
import type { ToolCategory } from "@/convex/lib/validators";
import { useDebouncedValue, useStableMemberQuery } from "@/lib/hooks";
import { ButtonLink, Button } from "@/components/ui/button";
import { EmptyState, Skeleton } from "@/components/ui/states";
import { CategoryFilter } from "./category-filter";
import { ToolCard } from "./tool-card";

function GridSkeleton() {
  return (
    <div role="status" className="grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
      <span className="sr-only">Loading tools…</span>
      {Array.from({ length: 8 }, (_, i) => (
        <div key={i}>
          <Skeleton className="aspect-[4/3] w-full rounded-xl" />
          <Skeleton className="mt-3 h-4 w-2/3" />
          <Skeleton className="mt-2 h-3.5 w-1/2" />
        </div>
      ))}
    </div>
  );
}

/** Reads ?q= and ?category= so links from the landing page open a filtered view. */
export function BrowseView() {
  const params = useSearchParams();
  const initialCategory = params.get("category");
  const [category, setCategory] = useState<ToolCategory | null>(
    CATEGORIES.includes(initialCategory as ToolCategory) ? (initialCategory as ToolCategory) : null,
  );
  const [search, setSearch] = useState(() => (params.get("q") ?? "").slice(0, 60));
  const term = useDebouncedValue(search.trim());
  const tools = useStableMemberQuery(api.tools.browse, {
    category: category ?? undefined,
    search: term || undefined,
  });
  const filtered = Boolean(category || term);

  return (
    <>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
        <h1 className="shrink-0 text-[1.5rem] leading-none">Browse tools</h1>
        <div className="relative order-last w-full md:order-none md:w-auto md:max-w-xl md:flex-1">
          <label htmlFor="tool-search" className="sr-only">
            Search tools by name
          </label>
          <Search aria-hidden className="pointer-events-none absolute top-1/2 left-4 size-[1.1rem] -translate-y-1/2 text-ink-muted" />
          <input
            id="tool-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="What do you need? Try “ladder”"
            className="h-12 w-full rounded-full border border-line-strong bg-surface pr-4 pl-11 text-[0.98rem] hover:border-ink-muted focus-visible:border-brand-700"
          />
        </div>
        <ButtonLink href="/listings/new" className="ml-auto h-10 px-4 md:h-11">
          <Plus aria-hidden className="size-4" />
          List a tool
        </ButtonLink>
      </div>

      <div className="mt-6 mb-8">
        <CategoryFilter value={category} onChange={setCategory} label="Filter by category" />
      </div>

      {tools === undefined ? (
        <GridSkeleton />
      ) : tools.length === 0 ? (
        filtered ? (
          <EmptyState
            icon={PackageSearch}
            title="No tools match"
            action={
              <Button
                variant="secondary"
                onClick={() => {
                  setCategory(null);
                  setSearch("");
                }}
              >
                Clear filters
              </Button>
            }
          >
            Try another category or a shorter search.
          </EmptyState>
        ) : (
          <EmptyState icon={PackageSearch} title="Nothing to borrow yet" action={<ButtonLink href="/listings/new">List the first tool</ButtonLink>}>
            When neighbors list tools, they&apos;ll appear here.
          </EmptyState>
        )
      ) : (
        <>
          <p className="sr-only" aria-live="polite">
            {tools.length} {tools.length === 1 ? "tool" : "tools"} found
          </p>
          <ul className="grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5" aria-label="Tools">
            {tools.map((tool) => (
              <li key={tool._id}>
                <ToolCard tool={tool} href={`/tools/${tool._id}`} />
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
