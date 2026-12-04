import { Suspense } from "react";
import { ToolDetailSkeleton, ToolDetailView } from "@/components/tools/tool-detail-view";

export const metadata = { title: "Tool" };

// The view reads the id from the URL on the client, so it streams in behind Suspense.
export default function ToolPage() {
  return (
    <Suspense fallback={<ToolDetailSkeleton />}>
      <ToolDetailView />
    </Suspense>
  );
}
