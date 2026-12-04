import { Suspense } from "react";
import { BrowseView } from "@/components/tools/browse-view";
import { ToolGridSkeleton } from "@/components/tools/tool-card";

export const metadata = { title: "Browse tools" };

// The view reads ?q= and ?category= from the URL, so it renders behind Suspense.
export default function BrowsePage() {
  return (
    <Suspense fallback={<ToolGridSkeleton />}>
      <BrowseView />
    </Suspense>
  );
}
