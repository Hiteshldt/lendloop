"use client";

import { Inbox, PackageSearch } from "lucide-react";
import { api } from "@/convex/_generated/api";
import { useMemberQuery } from "@/lib/hooks";
import type { LoanPhase, Perspective } from "@/convex/lib/lifecycle";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState, ListSkeleton, PageHeader, SectionHeading } from "@/components/ui/states";
import { LoanRow, type LoanRowData } from "./loan-row";

type Group = { title: string; phases: LoanPhase[]; emptyHint?: string };

function GroupedLoans({ loans, groups, perspective }: { loans: LoanRowData[]; groups: Group[]; perspective: Perspective }) {
  return (
    <div className="space-y-10">
      {groups.map((group) => {
        const items = loans.filter((loan) => group.phases.includes(loan.phase));
        if (items.length === 0 && !group.emptyHint) return null;
        return (
          <section key={group.title} aria-label={group.title}>
            <SectionHeading title={group.title} count={items.length} />
            {items.length === 0 ? (
              <p className="rounded-xl border border-dashed border-line-strong px-4 py-4 text-[0.95rem] text-ink-muted">
                {group.emptyHint}
              </p>
            ) : (
              <ul className="space-y-3">
                {items.map((loan) => (
                  <LoanRow key={loan._id} loan={loan} perspective={perspective} />
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}

export function MyRequestsView() {
  const loans = useMemberQuery(api.loans.myRequests);
  return (
    <>
      <PageHeader title="My requests" description="Things you've asked to borrow, and what happens next with each." />
      {loans === undefined ? (
        <ListSkeleton label="Loading your requests…" />
      ) : loans.length === 0 ? (
        <EmptyState icon={PackageSearch} title="You haven't asked to borrow anything yet" action={<ButtonLink href="/browse">Browse tools</ButtonLink>}>
          Find a tool, pick your dates, and the owner will get your request.
        </EmptyState>
      ) : (
        <GroupedLoans
          perspective="borrower"
          loans={loans}
          groups={[
            { title: "Please return", phases: ["overdue"] },
            { title: "Borrowing now and coming up", phases: ["active", "upcoming"] },
            { title: "Waiting for a reply", phases: ["awaiting_decision", "expired"] },
            { title: "History", phases: ["returned", "declined", "cancelled"] },
          ]}
        />
      )}
    </>
  );
}

export function IncomingView() {
  const loans = useMemberQuery(api.loans.incoming);
  return (
    <>
      <PageHeader title="Incoming requests" description="Requests to borrow your tools. Approve, decline, and record returns here." />
      {loans === undefined ? (
        <ListSkeleton label="Loading incoming requests…" />
      ) : loans.length === 0 ? (
        <EmptyState icon={Inbox} title="No requests yet" action={<ButtonLink href="/listings" variant="secondary">See my listings</ButtonLink>}>
          When someone asks to borrow one of your tools, it shows up here and you get an email.
        </EmptyState>
      ) : (
        <GroupedLoans
          perspective="lender"
          loans={loans}
          groups={[
            {
              title: "Needs your decision",
              phases: ["awaiting_decision", "expired"],
              emptyHint: "You're all caught up. No requests are waiting for you.",
            },
            { title: "Lent out", phases: ["overdue", "active", "upcoming"] },
            { title: "History", phases: ["returned", "declined", "cancelled"] },
          ]}
        />
      )}
    </>
  );
}
