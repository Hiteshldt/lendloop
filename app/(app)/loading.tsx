import { ToolGridSkeleton } from "@/components/tools/tool-card";
import { Skeleton } from "@/components/ui/states";

/** Shown while a member page's code loads; each view then shows its own data skeletons. */
export default function Loading() {
  return (
    <div>
      <Skeleton className="mb-6 h-7 w-48" />
      <ToolGridSkeleton label="Loading…" />
    </div>
  );
}
