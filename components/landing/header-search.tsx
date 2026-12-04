"use client";

import { useSearchParams } from "next/navigation";
import { ChevronDown, Search } from "lucide-react";
import { CATEGORIES, CATEGORY_LABELS } from "@/convex/lib/domain";
import type { ToolCategory } from "@/convex/lib/validators";

/**
 * The small search bar the home page's header shows once the big one in the
 * hero has scrolled away, like Airbnb's. It sends the same GET request as the
 * hero's, and starts filled with the current search, so after searching it
 * shows what you looked for. Phones leave out the category picker, as the
 * hero does. Wrap it in Suspense: it reads the URL's query.
 */
export function HeaderSearch({ id, phone = false }: { id: string; phone?: boolean }) {
  const params = useSearchParams();
  const q = params.get("q") ?? "";
  const picked = params.get("category") as ToolCategory | null;
  const category = picked && CATEGORIES.includes(picked) ? picked : "";

  return (
    // Keyed by the query, so the fields refill after a new search.
    <form key={`${q}|${category}`} action="/#tool-results" role="search" aria-label="Search tools" className="w-full">
      <div
        className={
          "flex h-11 items-center rounded-full border border-line bg-white pr-1 pl-4 text-ink transition-shadow " +
          "shadow-[0_1px_2px_rgb(23_23_56/0.08),0_4px_12px_-2px_rgb(23_23_56/0.10)] hover:shadow-[0_2px_4px_rgb(23_23_56/0.10),0_8px_18px_-4px_rgb(23_23_56/0.18)] " +
          "focus-within:ring-2 focus-within:ring-brand-500"
        }
      >
        <label htmlFor={id} className="sr-only">
          Search tools
        </label>
        <input
          id={id}
          name="q"
          type="search"
          maxLength={60}
          defaultValue={q}
          placeholder="Search tools"
          className="min-w-0 flex-1 bg-transparent text-[0.95rem] outline-none placeholder:text-ink-muted/80"
        />
        {!phone && (
          <>
            <label htmlFor={`${id}-category`} className="sr-only">
              Category
            </label>
            <span className="relative flex h-full items-center border-l border-line">
              <select
                id={`${id}-category`}
                name="category"
                defaultValue={category}
                className="h-full max-w-40 cursor-pointer appearance-none truncate bg-transparent pr-7 pl-3 text-sm font-semibold text-navy-800 outline-none hover:bg-sunken focus-visible:bg-sunken"
              >
                <option value="">All categories</option>
                {CATEGORIES.map((value) => (
                  <option key={value} value={value}>
                    {CATEGORY_LABELS[value]}
                  </option>
                ))}
              </select>
              <ChevronDown aria-hidden className="pointer-events-none absolute right-2 size-4 text-ink-muted" />
            </span>
          </>
        )}
        <button
          type="submit"
          className="ml-1 grid size-9 shrink-0 place-items-center rounded-full bg-brand-700 text-white transition-colors hover:bg-brand-800"
        >
          <Search aria-hidden className="size-4" />
          <span className="sr-only">Search</span>
        </button>
      </div>
    </form>
  );
}
