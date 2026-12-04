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
    <li
      className={cn(
        "flex gap-3 rounded-2xl border bg-surface p-3 shadow-[0_1px_2px_rgb(23_23_56/0.05)] sm:gap-4",
        loan.phase === "overdue" ? "border-red-line border-l-[3px] border-l-red-ink" : "border-line",
      )}
    >
      <Link href={`/loans/${loan._id}`} tabIndex={-1} aria-hidden className="shrink-0">
        <ToolVisual
          category={loan.tool?.category ?? "household"}
          photoUrl={loan.tool?.photoUrl}
          sizes="112px"
          className={cn("size-20 rounded-xl ring-1 ring-line sm:h-[5.25rem] sm:w-28", closed && "opacity-70")}
        />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <Link href={`/loans/${loan._id}`} className="truncate text-[1rem] font-semibold hover:underline">
            {toolName}
          </Link>
          <PhaseBadge phase={loan.phase} />
        </div>
        <p className="mt-0.5 text-[0.85rem] text-ink-muted">
          {formatRange(loan.startDate, loan.endDate)} · {days} {days === 1 ? "day" : "days"} ·{" "}
          {perspective === "lender" ? "Requested by" : "Lent by"} {loan.otherPartyName}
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

        <p className={cn("mt-1.5 text-[0.85rem] leading-snug", closed ? "text-ink-muted" : "text-ink")}>{step}</p>
        {loan.phase === "overdue" && loan.lastReminderAt && (
          <p className="mt-1 inline-flex items-center gap-1.5 text-[0.8rem] text-ink-muted">
            <BellRing aria-hidden className="size-3.5" />
            Last reminder sent {formatRelative(loan.lastReminderAt)}
          </p>
        )}
        {loan.overlappingRequests ? (
          <p className="mt-1 text-[0.8rem] font-semibold text-amber-ink">
            {loan.overlappingRequests} other {loan.overlappingRequests === 1 ? "request overlaps" : "requests overlap"} these
            dates.
          </p>
        ) : null}
        {loan.actions.length > 0 && (
          <div className="mt-auto pt-2.5">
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
      </div>
    </li>
  );
}
