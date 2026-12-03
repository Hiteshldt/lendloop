import { Suspense } from "react";
import { EditListingView } from "@/components/tools/edit-listing-view";
import { ListSkeleton } from "@/components/ui/states";

export const metadata = { title: "Edit listing" };

// The view reads the id from the URL on the client, so it streams in behind Suspense.
export default function EditListingPage() {
  return (
    <Suspense fallback={<ListSkeleton rows={2} label="Loading listing…" />}>
      <EditListingView />
    </Suspense>
  );
}
