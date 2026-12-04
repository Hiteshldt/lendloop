import { Skeleton } from "@/components/ui/states";

/**
 * Shown for a moment while a member page's code loads. It stays neutral (a
 * title and a block) because it's used for every member page: a grid of
 * card placeholders flashed before forms and lists that have no grid.
 */
export default function Loading() {
  return (
    <div role="status" aria-live="polite">
      <span className="sr-only">Loading…</span>
      <div className="mb-6 flex items-center gap-4 border-b border-line pb-5">
        <Skeleton className="size-12 rounded-2xl" />
        <Skeleton className="h-7 w-48" />
      </div>
      <Skeleton className="h-64 w-full rounded-2xl" />
    </div>
  );
}
