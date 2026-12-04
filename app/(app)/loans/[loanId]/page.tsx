import { Suspense } from "react";
import { LoanDetailSkeleton, LoanDetailView } from "@/components/loans/loan-detail-view";

export const metadata = { title: "Loan" };

// The view reads the id from the URL on the client, so it streams in behind Suspense.
export default function LoanPage() {
  return (
    <Suspense fallback={<LoanDetailSkeleton />}>
      <LoanDetailView />
    </Suspense>
  );
}
