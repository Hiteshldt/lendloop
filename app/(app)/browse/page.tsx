import { Suspense } from "react";
import { BrowseView } from "@/components/tools/browse-view";
import { ListSkeleton } from "@/components/ui/states";

export const metadata = { title: "Browse tools" };

// The view reads ?q= and ?category= from the URL, so it renders behind Suspense.
export default function BrowsePage() {
  return (
    <Suspense fallback={<ListSkeleton rows={4} label="Loading tools…" />}>
      <BrowseView />
    </Suspense>
  );
}
