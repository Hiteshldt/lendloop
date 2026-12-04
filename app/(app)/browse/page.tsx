import { Suspense } from "react";
import { BrowseSkeleton, BrowseView } from "@/components/tools/browse-view";

export const metadata = { title: "Browse tools" };

// The view reads ?q= and ?category= from the URL, so it renders behind Suspense.
export default function BrowsePage() {
  return (
    <Suspense fallback={<BrowseSkeleton />}>
      <BrowseView />
    </Suspense>
  );
}
