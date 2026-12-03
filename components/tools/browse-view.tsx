"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronRight, PackageSearch, Plus, Search } from "lucide-react";
import { api } from "@/convex/_generated/api";
import { CATEGORY_LABELS, CONDITION_LABELS } from "@/convex/lib/domain";
import type { ToolCategory } from "@/convex/lib/validators";
import { useDebouncedValue, useStableMemberQuery } from "@/lib/hooks";
import { ButtonLink, Button } from "@/components/ui/button";
import { EmptyState, ListSkeleton, PageHeader } from "@/components/ui/states";
import { CategoryFilter } from "./category-filter";
import { AvailabilityLabel, TrustedLenderBadge } from "./availability";

export function BrowseView() {
  const [category, setCategory] = useState<ToolCategory | null>(null);
  const [search, setSearch] = useState("");
  const term = useDebouncedValue(search.trim());
  const tools = useStableMemberQuery(api.tools.browse, {
    category: category ?? undefined,
    search: term || undefined,
  });
  const filtered = Boolean(category || term);

  return (
    <>
      <PageHeader
        title="Browse tools"
        description="Everything your neighbours are happy to lend. Open a tool to see its booked dates and ask to borrow it."
        actions={
          <ButtonLink href="/listings/new" variant="secondary">
            <Plus aria-hidden className="size-4" />
            List a tool
          </ButtonLink>
        }
      />

      <div className="mb-6 flex flex-col gap-4">
        <div className="relative max-w-md">
          <label htmlFor="tool-search" className="sr-only">
            Search tools by name
          </label>
          <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-muted" />
          <input
            id="tool-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search, e.g. ladder"
            className="h-11 w-full rounded-lg border border-line-strong bg-surface pr-3 pl-9 hover:border-ink-muted/60 focus-visible:border-forest-700"
          />
        </div>
        <CategoryFilter value={category} onChange={setCategory} label="Filter by category" />
      </div>

      {tools === undefined ? (
        <ListSkeleton rows={5} label="Loading tools…" />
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
            When neighbours list tools, they&apos;ll appear here.
          </EmptyState>
        )
      ) : (
        <ul className="overflow-hidden rounded-xl border border-line bg-surface" aria-label="Tools">
          {tools.map((tool) => (
            <li key={tool._id} className="border-b border-line last:border-0">
              <Link
                href={`/tools/${tool._id}`}
                className="group flex items-center gap-4 px-4 py-4 transition-colors hover:bg-canvas focus-visible:-outline-offset-2 sm:px-5"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <span className="text-[1.05rem] font-semibold group-hover:text-forest-800">{tool.name}</span>
                    {tool.isOwn && <span className="text-sm text-ink-muted">Your listing</span>}
                  </div>
                  <p className="mt-1 text-sm text-ink-muted">
                    {CATEGORY_LABELS[tool.category]} · {CONDITION_LABELS[tool.condition]} · Lent by {tool.owner.name}
                    {tool.owner.isTrustedLender && (
                      <>
                        {" "}
                        <TrustedLenderBadge className="ml-1 align-[-2px]" />
                      </>
                    )}
                  </p>
                </div>
                <AvailabilityLabel availability={tool.availability} className="hidden shrink-0 md:inline-flex" />
                <ChevronRight aria-hidden className="size-5 shrink-0 text-ink-muted group-hover:text-forest-700" />
              </Link>
              <AvailabilityLabel availability={tool.availability} className="-mt-2 px-4 pb-4 md:hidden" />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
