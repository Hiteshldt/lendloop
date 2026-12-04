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
        "flex gap-4 rounded-2xl border bg-surface p-3 shadow-[0_1px_2px_rgb(23_23_56/0.05)] sm:gap-5 sm:p-4",
        loan.phase === "overdue" ? "border-red-line border-l-[3px] border-l-red-ink" : "border-line",
        closed && "bg-surface/60",
      )}
    >
      <Link href={`/loans/${loan._id}`} tabIndex={-1} aria-hidden className="shrink-0">
        <ToolVisual
          category={loan.tool?.category ?? "household"}
          photoUrl={loan.tool?.photoUrl}
          sizes="128px"
          className={cn("size-20 rounded-xl sm:h-24 sm:w-32", closed && "opacity-70")}
        />
      </Link>
      <div className="min-w-0 flex-1">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <Link href={`/loans/${loan._id}`} className="text-[1.05rem] font-semibold hover:underline">
                {toolName}
              </Link>
              <PhaseBadge phase={loan.phase} />
            </div>
            <p className="mt-1 text-sm text-ink-muted">
              {formatRange(loan.startDate, loan.endDate)} · {days} {days === 1 ? "day" : "days"} ·{" "}
              {perspective === "lender" ? "Requested by" : "Lent by"} {loan.otherPartyName}
            </p>
          </div>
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

        {loan.note && (
          <blockquote className="mt-3 flex gap-2 rounded-xl bg-sunken px-3 py-2 text-[0.9rem]">
            <MessageSquareText aria-hidden className="mt-0.5 size-4 shrink-0 text-brand-700" />
            <span>
              <span className="sr-only">Message from {loan.otherPartyName}: </span>
              {loan.note}
            </span>
          </blockquote>
        )}

        <p className={cn("mt-2.5 text-[0.9rem] leading-relaxed", closed && "text-ink-muted")}>{step}</p>
        {loan.phase === "overdue" && loan.lastReminderAt && (
          <p className="mt-1.5 inline-flex items-center gap-1.5 text-[0.85rem] text-ink-muted">
            <BellRing aria-hidden className="size-3.5" />
            Last reminder sent {formatRelative(loan.lastReminderAt)}
          </p>
        )}
        {loan.overlappingRequests ? (
          <p className="mt-1.5 text-[0.85rem] font-semibold text-amber-ink">
            {loan.overlappingRequests} other {loan.overlappingRequests === 1 ? "request overlaps" : "requests overlap"} these
            dates.
          </p>
        ) : null}
      </div>
    </li>
  );
}
