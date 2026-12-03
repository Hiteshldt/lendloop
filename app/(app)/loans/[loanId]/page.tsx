import { Suspense } from "react";
import { LoanDetailView } from "@/components/loans/loan-detail-view";
import { ListSkeleton } from "@/components/ui/states";

export const metadata = { title: "Loan" };

// The view reads the id from the URL on the client, so it streams in behind Suspense.
export default function LoanPage() {
  return (
    <Suspense fallback={<ListSkeleton rows={2} label="Loading loan…" />}>
      <LoanDetailView />
    </Suspense>
  );
}
