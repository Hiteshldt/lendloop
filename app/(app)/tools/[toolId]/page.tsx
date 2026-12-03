import { Suspense } from "react";
import { ToolDetailView } from "@/components/tools/tool-detail-view";
import { ListSkeleton } from "@/components/ui/states";

export const metadata = { title: "Tool" };

// The view reads the id from the URL on the client, so it streams in behind Suspense.
export default function ToolPage() {
  return (
    <Suspense fallback={<ListSkeleton rows={2} label="Loading tool…" />}>
      <ToolDetailView />
    </Suspense>
  );
}
