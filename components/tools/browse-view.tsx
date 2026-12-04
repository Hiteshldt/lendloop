"use client";

import { useMemo, useState, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { Plus, Search, SlidersHorizontal, X } from "lucide-react";
import { api } from "@/convex/_generated/api";
import type { FunctionReturnType } from "convex/server";
import { CATEGORIES, CATEGORY_LABELS, CONDITIONS, CONDITION_LABELS } from "@/convex/lib/domain";
import type { ToolCategory, ToolCondition } from "@/convex/lib/validators";
import { CategoryArt } from "@/components/brand/category-art";
import { cn } from "@/lib/cn";
import { useDebouncedValue, useStableMemberQuery } from "@/lib/hooks";
import { Button, ButtonLink } from "@/components/ui/button";
import { EmptyState, Skeleton } from "@/components/ui/states";
import { CategoryFilter } from "./category-filter";
import { TOOL_GRID_BESIDE_FILTERS, ToolCard, ToolGridSkeleton } from "./tool-card";

type Tool = FunctionReturnType<typeof api.tools.browse>[number];
type Sort = "relevance" | "available" | "name";

type Filters = {
  category: ToolCategory | null;
  availableNow: boolean;
  trustedOnly: boolean;
  conditions: ToolCondition[];
  areas: string[];
};

const NO_FILTERS: Filters = { category: null, availableNow: false, trustedOnly: false, conditions: [], areas: [] };

/** "Booked from next week" still means it can be borrowed today. */
const isFreeNow = (tool: Tool) => tool.availability.state !== "on_loan";

function matches(tool: Tool, f: Filters, ignore?: keyof Filters) {
  return (
    (ignore === "category" || !f.category || tool.category === f.category) &&
    (!f.availableNow || isFreeNow(tool)) &&
    (!f.trustedOnly || tool.owner.isTrustedLender) &&
    (ignore === "conditions" || f.conditions.length === 0 || f.conditions.includes(tool.condition)) &&
    (ignore === "areas" || f.areas.length === 0 || (tool.area !== null && f.areas.includes(tool.area)))
  );
}

const toggle = <T,>(list: T[], item: T) => (list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);

const countBy = <K,>(tools: Tool[], key: (tool: Tool) => K | null) => {
  const map = new Map<K, number>();
  for (const tool of tools) {
    const k = key(tool);
    if (k !== null) map.set(k, (map.get(k) ?? 0) + 1);
  }
  return map;
};

/** One titled group in the filter column. */
function FilterGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    // The divider sits on a wrapper: a fieldset draws its border through the legend.
    <div className="border-t border-line pt-4 first:border-0 first:pt-0">
      <fieldset>
        <legend className="mb-2 text-sm font-bold">{title}</legend>
        <div className="space-y-1">{children}</div>
      </fieldset>
    </div>
  );
}

function Check({ checked, onChange, children, count }: { checked: boolean; onChange: () => void; children: ReactNode; count?: number }) {
  return (
    <label className="flex cursor-pointer items-center gap-2.5 rounded-md py-1 text-[0.9rem] hover:text-brand-700">
      <input type="checkbox" checked={checked} onChange={onChange} className="size-4 shrink-0 accent-brand-700" />
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {count !== undefined && <span className="text-xs text-ink-muted">{count}</span>}
    </label>
  );
}

/** Reads ?q= and ?category= so links from the landing page open a filtered view. */
export function BrowseView() {
  const params = useSearchParams();
  const initialCategory = params.get("category");
  const [search, setSearch] = useState(() => (params.get("q") ?? "").slice(0, 60));
  const term = useDebouncedValue(search.trim());
  // Search runs on the server; every other filter runs in BrowseLayout over at most 100 results, so counts stay live.
  const tools = useStableMemberQuery(api.tools.browse, { search: term || undefined });
  return (
    <BrowseLayout
      tools={tools}
      search={search}
      onSearch={setSearch}
      term={term}
      initialCategory={CATEGORIES.includes(initialCategory as ToolCategory) ? (initialCategory as ToolCategory) : null}
    />
  );
}

/** Search box, filter column, sort and results for a list of tools (undefined while loading). */
function BrowseLayout({
  tools,
  search,
  onSearch: setSearch,
  term,
  initialCategory,
}: {
  tools: Tool[] | undefined;
  search: string;
  onSearch: (value: string) => void;
  term: string;
  initialCategory: ToolCategory | null;
}) {
  const [filters, setFilters] = useState<Filters>({ ...NO_FILTERS, category: initialCategory });
  const [sort, setSort] = useState<Sort>("relevance");
  const [showFilters, setShowFilters] = useState(false);

  const set = (patch: Partial<Filters>) => setFilters((f) => ({ ...f, ...patch }));
  const clearAll = () => {
    setFilters(NO_FILTERS);
    setSearch("");
  };

  const facets = useMemo(() => {
    const all = tools ?? [];
    return {
      categories: countBy(
        all.filter((t) => matches(t, filters, "category")),
        (t) => t.category,
      ),
      conditions: countBy(
        all.filter((t) => matches(t, filters, "conditions")),
        (t) => t.condition,
      ),
      areas: countBy(
        all.filter((t) => matches(t, filters, "areas")),
        (t) => t.area,
      ),
      free: all.filter((t) => matches(t, { ...filters, availableNow: false }) && isFreeNow(t)).length,
      trusted: all.filter((t) => matches(t, { ...filters, trustedOnly: false }) && t.owner.isTrustedLender).length,
    };
  }, [tools, filters]);

  const results = useMemo(() => {
    const list = (tools ?? []).filter((t) => matches(t, filters));
    if (sort === "name") return [...list].sort((a, b) => a.name.localeCompare(b.name));
    if (sort === "available") return [...list].sort((a, b) => Number(isFreeNow(b)) - Number(isFreeNow(a)));
    return list;
  }, [tools, filters, sort]);

  const chips: { label: string; clear: () => void }[] = [
    ...(filters.category ? [{ label: CATEGORY_LABELS[filters.category], clear: () => set({ category: null }) }] : []),
    ...(filters.availableNow ? [{ label: "Available now", clear: () => set({ availableNow: false }) }] : []),
    ...(filters.trustedOnly ? [{ label: "Trusted Lenders", clear: () => set({ trustedOnly: false }) }] : []),
    ...filters.conditions.map((c) => ({ label: CONDITION_LABELS[c], clear: () => set({ conditions: toggle(filters.conditions, c) }) })),
    ...filters.areas.map((a) => ({ label: a, clear: () => set({ areas: toggle(filters.areas, a) }) })),
  ];
  const filtered = chips.length > 0 || Boolean(term);
  const areaNames = [...facets.areas.keys()].sort((a, b) => a.localeCompare(b));

  return (
    <>
      {/* Phones: the title and "List a tool" share the first line, the search goes under them. */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-4 md:gap-x-6">
        <div className="min-w-0 flex-1 md:flex-none">
          <h1 className="text-2xl leading-tight">Browse tools</h1>
          <p className="mt-1 text-sm text-ink-muted">Free to borrow from neighbors</p>
        </div>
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
            className="h-11 w-full rounded-full border border-line-strong bg-surface pr-4 pl-11 text-[0.95rem] hover:border-ink-muted focus-visible:border-brand-700"
          />
        </div>
        <ButtonLink href="/listings/new" className="shrink-0 md:ml-auto">
          <Plus aria-hidden className="size-4" />
          List a tool
        </ButtonLink>
      </div>

      {/* Phones and tablets: quick category chips; the full filters open below the button. */}
      <div className="mt-5 lg:hidden">
        <CategoryFilter value={filters.category} onChange={(category) => set({ category })} label="Filter by category" />
      </div>

      <div className="mt-5 grid gap-6 lg:mt-7 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-8">
        <aside
          id="browse-filters"
          aria-label="Filters"
          className={cn("lg:sticky lg:top-24 lg:block lg:self-start", showFilters ? "block" : "hidden")}
        >
          <div className="card space-y-4 p-4">
            <FilterGroup title="Category">
              <button
                type="button"
                aria-pressed={filters.category === null}
                onClick={() => set({ category: null })}
                className={cn(
                  "flex w-full items-center gap-2.5 rounded-lg px-1.5 py-1 text-left text-[0.9rem]",
                  filters.category === null ? "bg-brand-50 font-semibold text-brand-800" : "hover:bg-sunken",
                )}
              >
                <span className="min-w-0 flex-1">All tools</span>
                <span className="text-xs text-ink-muted">{tools?.filter((t) => matches(t, filters, "category")).length}</span>
              </button>
              {CATEGORIES.map((c) => {
                const active = filters.category === c;
                return (
                  <button
                    key={c}
                    type="button"
                    aria-pressed={active}
                    onClick={() => set({ category: active ? null : c })}
                    className={cn(
                      "flex w-full items-center gap-2.5 rounded-lg px-1.5 py-1 text-left text-[0.9rem]",
                      active ? "bg-brand-50 font-semibold text-brand-800" : "hover:bg-sunken",
                    )}
                  >
                    <CategoryArt category={c} sizes="28px" className="size-7 rounded-md" imageClassName="p-[10%]" />
                    <span className="min-w-0 flex-1 truncate">{CATEGORY_LABELS[c]}</span>
                    <span className="text-xs text-ink-muted">{facets.categories.get(c) ?? 0}</span>
                  </button>
                );
              })}
            </FilterGroup>

            <FilterGroup title="Availability">
              <Check checked={filters.availableNow} onChange={() => set({ availableNow: !filters.availableNow })} count={facets.free}>
                Available now
              </Check>
            </FilterGroup>

            {areaNames.length > 0 && (
              <FilterGroup title="Neighborhood">
                {areaNames.map((area) => (
                  <Check
                    key={area}
                    checked={filters.areas.includes(area)}
                    onChange={() => set({ areas: toggle(filters.areas, area) })}
                    count={facets.areas.get(area)}
                  >
                    {area}
                  </Check>
                ))}
              </FilterGroup>
            )}

            <FilterGroup title="Condition">
              {CONDITIONS.map((c) => (
                <Check
                  key={c}
                  checked={filters.conditions.includes(c)}
                  onChange={() => set({ conditions: toggle(filters.conditions, c) })}
                  count={facets.conditions.get(c) ?? 0}
                >
                  {CONDITION_LABELS[c]}
                </Check>
              ))}
            </FilterGroup>

            <FilterGroup title="Lender">
              <Check checked={filters.trustedOnly} onChange={() => set({ trustedOnly: !filters.trustedOnly })} count={facets.trusted}>
                Trusted Lenders only
              </Check>
            </FilterGroup>
          </div>
        </aside>

        <section aria-label="Results" className="min-w-0">
          <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-2.5">
            <p className="text-[0.95rem]" aria-live="polite">
              {tools === undefined ? (
                "Loading tools…"
              ) : (
                <>
                  <span className="font-semibold">
                    {results.length} {results.length === 1 ? "tool" : "tools"}
                  </span>
                  {term && (
                    <>
                      {" "}
                      for <span className="font-semibold text-brand-800">“{term}”</span>
                    </>
                  )}
                </>
              )}
            </p>
            {chips.map((chip) => (
              <button
                key={chip.label}
                type="button"
                onClick={chip.clear}
                className="inline-flex h-7 items-center gap-1 rounded-full border border-line bg-surface pr-2 pl-3 text-[0.8rem] font-semibold hover:border-line-strong"
              >
                {chip.label}
                <X aria-hidden className="size-3.5" />
                <span className="sr-only">(remove filter)</span>
              </button>
            ))}
            {filtered && (
              <button type="button" onClick={clearAll} className="text-[0.85rem] font-semibold text-brand-700 hover:underline">
                Clear all
              </button>
            )}
            <div className="ml-auto flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                className="lg:hidden"
                aria-expanded={showFilters}
                aria-controls="browse-filters"
                onClick={() => setShowFilters((open) => !open)}
              >
                <SlidersHorizontal aria-hidden className="size-4" />
                Filters
              </Button>
              <label htmlFor="browse-sort" className="sr-only sm:not-sr-only sm:text-[0.85rem] sm:text-ink-muted">
                Sort by
              </label>
              <select
                id="browse-sort"
                value={sort}
                onChange={(e) => setSort(e.target.value as Sort)}
                className="h-9 rounded-lg border border-line-strong bg-surface px-2.5 text-[0.85rem] font-semibold hover:border-ink-muted"
              >
                <option value="relevance">{term ? "Best match" : "Newest first"}</option>
                <option value="available">Available first</option>
                <option value="name">Name, A to Z</option>
              </select>
            </div>
          </div>

          {tools === undefined ? (
            <ToolGridSkeleton grid={TOOL_GRID_BESIDE_FILTERS} count={10} />
          ) : results.length === 0 ? (
            filtered ? (
              <EmptyState
                art="signpost"
                title="No tools match"
                action={
                  <Button variant="secondary" onClick={clearAll}>
                    Clear filters
                  </Button>
                }
              >
                Try fewer filters or a shorter search.
              </EmptyState>
            ) : (
              <EmptyState
                art="shed"
                title="Nothing to borrow yet"
                action={<ButtonLink href="/listings/new">List the first tool</ButtonLink>}
              >
                When neighbors list tools, they&apos;ll appear here.
              </EmptyState>
            )
          ) : (
            <ul className={TOOL_GRID_BESIDE_FILTERS} aria-label="Tools">
              {results.map((tool) => (
                <li key={tool._id}>
                  <ToolCard tool={tool} href={`/tools/${tool._id}`} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}

/**
 * Browse's first paint, before the URL's filters are read: the same title
 * row, filter column and grid as the real page, so nothing jumps when it
 * arrives.
 */
export function BrowseSkeleton() {
  return (
    <div role="status" aria-live="polite">
      <span className="sr-only">Loading tools…</span>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
        <h1 className="shrink-0 text-[1.5rem] leading-none">Browse tools</h1>
        <Skeleton className="order-last h-11 w-full rounded-full md:order-none md:w-auto md:max-w-xl md:flex-1" />
        <Skeleton className="ml-auto h-11 w-32 rounded-lg" />
      </div>
      <div className="mt-5 grid gap-6 lg:mt-7 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-8">
        <div aria-hidden className="card hidden h-[28rem] lg:block" />
        <div>
          <Skeleton className="mb-4 h-9 w-48" />
          <ToolGridSkeleton grid={TOOL_GRID_BESIDE_FILTERS} count={10} />
        </div>
      </div>
    </div>
  );
}
