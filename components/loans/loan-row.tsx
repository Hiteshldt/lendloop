"use client";

import Link from "next/link";
import { BellRing, MessageSquareText } from "lucide-react";
import type { Id } from "@/convex/_generated/dataModel";
import type { LoanAction, LoanPhase, Perspective } from "@/convex/lib/lifecycle";
import type { LoanCloseReason, ToolCategory } from "@/convex/lib/validators";
import { dayCount, formatRange, formatRelative } from "@/lib/format";
import { nextStep } from "@/lib/loan-copy";
import { cn } from "@/lib/cn";
import { PhaseBadge } from "@/components/ui/status-badge";
import { ToolVisual } from "@/components/tools/tool-visual";
import { LoanActions } from "./loan-actions";

export type LoanRowData = {
  _id: Id<"loans">;
  tool: { _id: Id<"tools">; name: string; category: ToolCategory; isRemoved: boolean; photoUrl: string | null } | null;
  otherPartyName: string;
  startDate: string;
  endDate: string;
  phase: LoanPhase;
  closeReason: LoanCloseReason | null;
  actions: LoanAction[];
  lastReminderAt: number | null;
  note?: string | null;
  overlappingRequests?: number;
};

export function LoanRow({ loan, perspective }: { loan: LoanRowData; perspective: Perspective }) {
  const toolName = loan.tool?.name ?? "Removed tool";
  const isLender = perspective === "lender";
  const needsDecision = isLender && loan.phase === "awaiting_decision";
  const days = dayCount(loan.startDate, loan.endDate);
  const closed = loan.phase === "returned" || loan.phase === "declined" || loan.phase === "cancelled";
  const step = nextStep({
    phase: loan.phase,
    perspective,
    otherName: loan.otherPartyName,
    startDate: loan.startDate,
    endDate: loan.endDate,
    closeReason: loan.closeReason,
  });
  return (
    // The picture, the loan's details, then its buttons: under the details on smaller screens, on the right on wide ones.
    <li
      className={cn(
        "grid gap-x-4 gap-y-3 rounded-2xl border bg-surface p-4 sm:grid-cols-[auto_minmax(0,1fr)] lg:grid-cols-[auto_minmax(0,1fr)_auto]",
        loan.phase === "overdue" ? "border-red-line" : "border-line",
      )}
    >
      <Link href={`/loans/${loan._id}`} tabIndex={-1} aria-hidden className="hidden self-start sm:row-span-2 sm:block lg:row-span-1">
        <ToolVisual
          category={loan.tool?.category ?? "household"}
          photoUrl={loan.tool?.photoUrl}
          sizes="112px"
          className={cn("size-14 rounded-lg ring-1 ring-line", closed && "opacity-70")}
        />
      </Link>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <Link href={`/loans/${loan._id}`} className="text-base font-semibold wrap-anywhere hover:underline">
            {isLender ? loan.otherPartyName : toolName}
          </Link>
          <PhaseBadge phase={loan.phase} />
        </div>
        <p className="mt-1 text-sm font-medium">{formatRange(loan.startDate, loan.endDate)}</p>
        <p className="mt-0.5 text-sm text-ink-muted">
          {isLender ? toolName : `Lent by ${loan.otherPartyName}`} · {days} {days === 1 ? "day" : "days"}
        </p>

        {loan.note && (
          <blockquote className="mt-2 flex gap-2 rounded-lg bg-sunken px-2.5 py-1.5 text-[0.85rem]">
            <MessageSquareText aria-hidden className="mt-0.5 size-3.5 shrink-0 text-brand-700" />
            <span className="line-clamp-2">
              <span className="sr-only">Message from {loan.otherPartyName}: </span>
              {loan.note}
            </span>
          </blockquote>
        )}

        {!needsDecision && <p className={cn("mt-2 text-sm leading-snug", closed ? "text-ink-muted" : "text-ink")}>{step}</p>}
        {loan.phase === "overdue" && loan.lastReminderAt && (
          <p className="mt-1 inline-flex items-center gap-1.5 text-[0.8rem] text-ink-muted">
            <BellRing aria-hidden className="size-3.5" />
            Last reminder sent {formatRelative(loan.lastReminderAt)}
          </p>
        )}
        {loan.overlappingRequests ? (
          <p className="mt-1 text-[0.8rem] font-semibold text-amber-ink">
            {loan.overlappingRequests} other {loan.overlappingRequests === 1 ? "request overlaps" : "requests overlap"} these dates.
          </p>
        ) : null}
      </div>
      {loan.actions.length > 0 && (
        <div className="sm:col-start-2 lg:col-start-3 lg:row-start-1 lg:self-center">
          <LoanActions
            loan={{
              _id: loan._id,
              toolName,
              otherPartyName: loan.otherPartyName,
              startDate: loan.startDate,
              endDate: loan.endDate,
              actions: loan.actions,
              overlappingRequests: loan.overlappingRequests,
            }}
          />
        </div>
      )}
    </li>
  );
}
