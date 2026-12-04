"use client";

import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  BellRing,
  CircleAlert,
  CircleCheck,
  CircleDot,
  Mail,
  MapPin,
  MessageSquareText,
  ShieldAlert,
  type LucideIcon,
} from "lucide-react";
import { api } from "@/convex/_generated/api";
import { useMemberQuery } from "@/lib/hooks";
import type { ActivityKind } from "@/convex/lib/validators";
import { dayCount, formatRange, formatRelative, formatTimestamp } from "@/lib/format";
import { nextStep, timelineSentence } from "@/lib/loan-copy";
import { cn } from "@/lib/cn";
import { ButtonLink } from "@/components/ui/button";
import { PhaseBadge } from "@/components/ui/status-badge";
import { EmptyState, Notice, Skeleton } from "@/components/ui/states";
import { TrustedLenderBadge } from "@/components/tools/availability";
import { ToolVisual } from "@/components/tools/tool-visual";
import { LoanActions } from "./loan-actions";
import type { LoanPhase } from "@/convex/lib/lifecycle";
import calendarArt from "@/public/art/spots/calendar.webp";
import handoffArt from "@/public/art/spots/handoff.webp";
import reminderArt from "@/public/art/spots/reminder.webp";

/** A clay picture for the stages where something is still to happen. */
const PHASE_ART: Partial<Record<LoanPhase, StaticImageData>> = {
  awaiting_decision: calendarArt,
  upcoming: handoffArt,
  active: handoffArt,
  overdue: reminderArt,
};

const timelineIcons: Partial<Record<ActivityKind, LucideIcon>> = {
  "notification.sent": Mail,
  "reminder.sent": BellRing,
  "notification.failed": CircleAlert,
  "reminder.failed": CircleAlert,
  "loan.approved": CircleCheck,
  "loan.returned": CircleCheck,
};

/** Used both while the page's code loads and while its data does, so there's one placeholder, not two. */
export function LoanDetailSkeleton() {
  return (
    <div role="status" aria-live="polite" className="space-y-4">
      <span className="sr-only">Loading loan…</span>
      <Skeleton className="h-28 w-full rounded-2xl" />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Skeleton className="h-44 rounded-2xl" />
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    </div>
  );
}

export function LoanDetailView() {
  const { loanId } = useParams<{ loanId: string }>();
  const loan = useMemberQuery(api.loans.get, { loanId });

  if (loan === undefined) return <LoanDetailSkeleton />;
  if (loan === null) {
    return (
      <EmptyState
        art="signpost"
        title="We couldn't find that loan"
        action={<ButtonLink href="/requests">Go to my requests</ButtonLink>}
      >
        It may not exist, or it belongs to other members. You can only see loans you&apos;re part of.
      </EmptyState>
    );
  }

  const toolName = loan.tool?.name ?? "Removed tool";
  const otherName = loan.perspective === "lender" ? loan.borrowerName : loan.lenderName;
  const days = dayCount(loan.startDate, loan.endDate);
  const backHref =
    loan.perspective === "lender" ? "/incoming" : loan.perspective === "borrower" ? "/requests" : "/admin";
  const backLabel =
    loan.perspective === "lender" ? "Incoming requests" : loan.perspective === "borrower" ? "My requests" : "Admin";

  return (
    <div className="animate-fade-in space-y-4">
      <Link href={backHref} className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:underline">
        <ArrowLeft aria-hidden className="size-4" />
        {backLabel}
      </Link>

      {!loan.perspective && (
        <Notice tone="info" icon={ShieldAlert}>
          You&apos;re viewing this loan as an administrator. Only the lender and borrower can act on it.
        </Notice>
      )}

      {/* The loan at a glance: the tool and its state on the left, the facts on the right. */}
      <header className="card flex flex-col gap-4 p-4 sm:p-5 md:flex-row md:items-center md:justify-between">
        <div className="flex min-w-0 items-center gap-4">
          <ToolVisual
            category={loan.tool?.category ?? "household"}
            photoUrl={loan.tool?.photoUrl}
            sizes="128px"
            className="h-20 w-28 shrink-0 rounded-xl ring-1 ring-line sm:h-[5.5rem] sm:w-32"
          />
          <div className="min-w-0">
            <h1 className="text-[1.35rem] leading-tight">
              {loan.tool && !loan.tool.isRemoved ? (
                <Link href={`/tools/${loan.tool._id}`} className="hover:underline">
                  {toolName}
                </Link>
              ) : (
                toolName
              )}
            </h1>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
              <PhaseBadge phase={loan.phase} />
              {loan.tool?.area && (
                <span className="inline-flex items-center gap-1 text-[0.85rem] text-ink-muted">
                  <MapPin aria-hidden className="size-3.5" />
                  Pickup around {loan.tool.area}
                </span>
              )}
            </div>
          </div>
        </div>
        <dl className="grid shrink-0 grid-cols-3 gap-x-6 gap-y-1 border-t border-line pt-4 md:border-t-0 md:border-l md:pt-0 md:pl-6">
          <div>
            <dt className="eyebrow text-ink-muted">Dates</dt>
            <dd className="mt-0.5 text-[0.92rem] font-semibold">
              {formatRange(loan.startDate, loan.endDate)}
              <span className="block text-[0.8rem] font-normal text-ink-muted">
                {days} {days === 1 ? "day" : "days"}
              </span>
            </dd>
          </div>
          <div>
            <dt className="eyebrow text-ink-muted">Lender</dt>
            <dd className="mt-0.5 text-[0.92rem] font-semibold">
              {loan.perspective === "lender" ? "You" : loan.lenderName}
              {loan.lenderIsTrusted && (
                <span className="mt-0.5 block">
                  <TrustedLenderBadge />
                </span>
              )}
            </dd>
          </div>
          <div>
            <dt className="eyebrow text-ink-muted">Borrower</dt>
            <dd className="mt-0.5 text-[0.92rem] font-semibold">{loan.perspective === "borrower" ? "You" : loan.borrowerName}</dd>
          </div>
        </dl>
      </header>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-4">
          {loan.perspective && (
            <section aria-labelledby="next-heading" className="card flex gap-4 p-5">
              <div className="min-w-0 flex-1">
                <h2 id="next-heading" className="text-[1.05rem]">
                  What happens next
                </h2>
                <p className="mt-1 leading-relaxed">
                  {nextStep({
                    phase: loan.phase,
                    perspective: loan.perspective,
                    otherName,
                    startDate: loan.startDate,
                    endDate: loan.endDate,
                    closeReason: loan.closeReason,
                  })}
                </p>
                {loan.actions.length > 0 && (
                  <div className="mt-4">
                    <LoanActions
                      size="md"
                      loan={{
                        _id: loan._id,
                        toolName,
                        otherPartyName: otherName,
                        startDate: loan.startDate,
                        endDate: loan.endDate,
                        actions: loan.actions,
                      }}
                    />
                  </div>
                )}
              </div>
              {PHASE_ART[loan.phase] && (
                <Image
                  src={PHASE_ART[loan.phase]!}
                  alt=""
                  sizes="96px"
                  className="hidden h-20 w-auto shrink-0 self-center drop-shadow-[0_6px_6px_rgb(23_23_56/0.14)] sm:block"
                />
              )}
            </section>
          )}

          {loan.pickupNote && (
            <section aria-label="Pickup instructions" className="card flex gap-3 px-5 py-4">
              <MapPin aria-hidden className="mt-0.5 size-5 shrink-0 text-brand-700" />
              <div className="min-w-0">
                <h2 className="text-base">Pickup instructions</h2>
                <p className="mt-1 whitespace-pre-line wrap-anywhere">{loan.pickupNote}</p>
              </div>
            </section>
          )}

          {loan.note && (
            <section aria-label="Message from the borrower" className="card flex gap-3 px-5 py-4">
              <MessageSquareText aria-hidden className="mt-0.5 size-4.5 shrink-0 text-brand-700" />
              <div>
                <p className="text-[0.85rem] text-ink-muted">
                  {loan.perspective === "borrower" ? "Your message" : `Message from ${loan.borrowerName}`}
                </p>
                <p className="mt-0.5 whitespace-pre-line">{loan.note}</p>
              </div>
            </section>
          )}
        </div>

        <section aria-labelledby="activity-heading" className="card p-5">
          <h2 id="activity-heading" className="text-[1.05rem]">
            Activity
          </h2>
          <ol className="mt-4">
            {loan.timeline.map((entry, index) => {
              const Icon = timelineIcons[entry.kind] ?? CircleDot;
              const failed = entry.kind.endsWith(".failed");
              return (
                <li key={entry._id} className="relative flex gap-3 pb-4 last:pb-0">
                  {index < loan.timeline.length - 1 && (
                    <span aria-hidden className="absolute top-7 bottom-0 left-[0.8rem] w-px bg-line" />
                  )}
                  <span
                    className={cn(
                      "grid size-[1.65rem] shrink-0 place-items-center rounded-full",
                      failed ? "bg-red-tint text-red-ink" : "bg-brand-50 text-brand-700",
                    )}
                  >
                    <Icon aria-hidden className="size-3.5" />
                  </span>
                  <div className="min-w-0 pt-0.5">
                    <p className="text-[0.9rem] leading-snug">
                      {timelineSentence(entry, { lender: loan.lenderName, borrower: loan.borrowerName }, loan.perspective)}
                    </p>
                    <p className="text-[0.8rem] text-ink-muted">
                      <time dateTime={new Date(entry.at).toISOString()} title={formatTimestamp(entry.at)}>
                        {formatRelative(entry.at)}
                      </time>
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      </div>
    </div>
  );
}
