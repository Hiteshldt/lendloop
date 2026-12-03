"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, CalendarCheck2, Info, PackageX, Pencil } from "lucide-react";
import { api } from "@/convex/_generated/api";
import { useMemberQuery } from "@/lib/hooks";
import { CATEGORY_LABELS, CONDITION_LABELS, LOAN_STATUS_LABELS } from "@/convex/lib/domain";
import { formatRange } from "@/lib/format";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState, Notice, Skeleton } from "@/components/ui/states";
import { AvailabilityLabel, TrustedLenderBadge } from "./availability";
import { RequestForm } from "./request-form";

export function ToolDetailView() {
  const { toolId } = useParams<{ toolId: string }>();
  const tool = useMemberQuery(api.tools.get, { toolId });

  if (tool === undefined) {
    return (
      <div role="status" className="space-y-4">
        <span className="sr-only">Loading tool…</span>
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-9 w-72" />
        <Skeleton className="h-32 w-full max-w-2xl" />
      </div>
    );
  }

  if (tool === null) {
    return (
      <EmptyState
        icon={PackageX}
        title="This tool isn't available"
        action={<ButtonLink href="/browse">Browse other tools</ButtonLink>}
      >
        It may have been removed by its owner, or the link is wrong.
      </EmptyState>
    );
  }

  return (
    <div className="animate-fade-in">
      <Link href="/browse" className="inline-flex items-center gap-1.5 text-sm font-medium text-forest-700 hover:underline">
        <ArrowLeft aria-hidden className="size-4" />
        All tools
      </Link>

      <div className="mt-4 grid gap-10 lg:grid-cols-[1fr_24rem]">
        <div>
          <p className="text-sm font-medium text-ink-muted">{CATEGORY_LABELS[tool.category]}</p>
          <h1 className="mt-1 text-[2.1rem] leading-tight font-semibold">{tool.name}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
            <span>
              Lent by <span className="font-medium">{tool.isOwner ? "you" : tool.owner.name}</span>
            </span>
            {tool.owner.isTrustedLender && <TrustedLenderBadge />}
            <span className="text-ink-muted">Condition: {CONDITION_LABELS[tool.condition]}</span>
            {tool.status === "listed" && <AvailabilityLabel availability={tool.availability} />}
          </div>

          {tool.status === "removed" && (
            <Notice tone="warning" icon={Info} className="mt-6">
              This listing has been removed, so it can&apos;t be borrowed.
            </Notice>
          )}

          <section aria-labelledby="about-heading" className="mt-8">
            <h2 id="about-heading" className="text-lg font-semibold">
              About this tool
            </h2>
            <p className="mt-2 leading-relaxed whitespace-pre-line text-ink">{tool.description}</p>
          </section>

          <section aria-labelledby="booked-heading" className="mt-8">
            <h2 id="booked-heading" className="text-lg font-semibold">
              Booked dates
            </h2>
            {tool.booked.length === 0 ? (
              <p className="mt-2 text-ink-muted">No bookings yet. Any dates in the next 90 days are open.</p>
            ) : (
              <ul className="mt-3 flex flex-wrap gap-2">
                {tool.booked.map((range) => (
                  <li
                    key={`${range.startDate}-${range.endDate}`}
                    className="inline-flex items-center gap-2 rounded-lg border border-line bg-surface px-3 py-1.5 text-sm"
                  >
                    <CalendarCheck2 aria-hidden className="size-4 text-ink-muted" />
                    {formatRange(range.startDate, range.endDate)}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="lg:sticky lg:top-28 lg:self-start">
          <div className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
            {tool.isOwner ? (
              <div className="space-y-4">
                <h2 className="text-lg font-semibold">This is your listing</h2>
                <p className="text-[0.95rem] text-ink-muted">
                  Requests for it appear under Incoming, where you can approve or decline them.
                </p>
                <div className="flex flex-wrap gap-2">
                  {tool.status === "listed" && (
                    <ButtonLink href={`/listings/${tool._id}/edit`} variant="secondary">
                      <Pencil aria-hidden className="size-4" />
                      Edit listing
                    </ButtonLink>
                  )}
                  <ButtonLink href="/incoming" variant="ghost">
                    View requests
                  </ButtonLink>
                </div>
              </div>
            ) : tool.status !== "listed" ? (
              <p className="text-ink-muted">This tool can&apos;t be requested any more.</p>
            ) : (
              <>
                <h2 className="mb-4 text-lg font-semibold">Ask to borrow it</h2>
                {tool.myRequests.length > 0 && (
                  <Notice tone="info" icon={Info} className="mb-4">
                    <p>You already have:</p>
                    <ul className="mt-1 space-y-0.5">
                      {tool.myRequests.map((r) => (
                        <li key={r._id}>
                          <Link href={`/loans/${r._id}`} className="font-medium underline underline-offset-2">
                            {formatRange(r.startDate, r.endDate)}
                          </Link>{" "}
                          ({LOAN_STATUS_LABELS[r.status].toLowerCase()})
                        </li>
                      ))}
                    </ul>
                  </Notice>
                )}
                <RequestForm toolId={tool._id} toolName={tool.name} ownerName={tool.owner.name} booked={tool.booked} />
              </>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
