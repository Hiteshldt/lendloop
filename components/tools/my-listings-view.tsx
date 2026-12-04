"use client";

import Link from "next/link";
import { useMutation } from "convex/react";
import { useState } from "react";
import { toast } from "sonner";
import { AlarmClock, CalendarClock, Hourglass, Info, MapPin, Pencil, Plus, Trash2 } from "lucide-react";
import { api } from "@/convex/_generated/api";
import { useMemberQuery } from "@/lib/hooks";
import type { Id } from "@/convex/_generated/dataModel";
import { CATEGORY_LABELS, CONDITION_LABELS } from "@/convex/lib/domain";
import { errorMessage } from "@/lib/errors";
import { formatShortDate } from "@/lib/format";
import { Button, ButtonLink } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Badge } from "@/components/ui/status-badge";
import { EmptyState, ListSkeleton, PageHeader, SectionHeading } from "@/components/ui/states";
import helperArt from "@/public/art/spots/helper.webp";
import { ToolVisual } from "./tool-visual";

export function MyListingsView() {
  const data = useMemberQuery(api.tools.mine);
  const remove = useMutation(api.tools.remove);
  const [removing, setRemoving] = useState<{
    _id: Id<"tools">;
    name: string;
    pendingRequests: number;
  } | null>(null);

  return (
    <>
      <PageHeader
        title="My listings"
        count={data?.listed.length}
        art={helperArt}
        actions={
          <ButtonLink href="/listings/new">
            <Plus aria-hidden className="size-4" />
            List a tool
          </ButtonLink>
        }
      />

      {data === undefined ? (
        <ListSkeleton rows={3} label="Loading your listings…" />
      ) : data.listed.length === 0 ? (
        <EmptyState
          art="shed"
          title="You haven't listed anything yet"
          action={<ButtonLink href="/listings/new">List your first tool</ButtonLink>}
        >
          A ladder, a tent, a stand mixer: anything you don&apos;t use every week can help a neighbor.
        </EmptyState>
      ) : (
        <ul className="grid max-w-5xl gap-3">
          {data.listed.map((tool) => {
            const lentOut = Boolean(tool.currentLoan);
            const blocked = lentOut || tool.upcomingLoans > 0;
            return (
              <li key={tool._id} className="card grid gap-3 p-4 sm:grid-cols-[minmax(0,1fr)_minmax(12rem,0.75fr)] sm:items-start sm:gap-6">
                <Link href={`/tools/${tool._id}`} className="group flex min-w-0 items-center gap-3 rounded-lg">
                  <ToolVisual category={tool.category} photoUrl={tool.photoUrl} className="size-16 shrink-0 rounded-lg border border-line sm:size-20" />
                  <div className="min-w-0">
                    <p className="font-semibold group-hover:underline">{tool.name}</p>
                    <p className="mt-0.5 text-sm text-ink-muted">
                      {CATEGORY_LABELS[tool.category]} · {CONDITION_LABELS[tool.condition]}
                    </p>
                    {tool.area && (
                      <p className="mt-0.5 flex items-center gap-1 text-sm text-ink-muted">
                        <MapPin aria-hidden className="size-3.5" />
                        {tool.area}
                      </p>
                    )}
                  </div>
                </Link>
                {!tool.area && (
                  <Link
                    href={`/listings/${tool._id}/edit`}
                    className="row-start-2 flex items-center gap-1.5 rounded-lg bg-amber-tint px-2.5 py-1.5 text-[0.82rem] font-semibold text-amber-ink hover:underline"
                  >
                    <MapPin aria-hidden className="size-3.5" />
                    Add a pickup area so neighbors know where it is
                  </Link>
                )}
                <div className="flex min-w-0 flex-col sm:col-start-2 sm:row-start-1 sm:row-span-2">
                  <div className="flex flex-wrap gap-2">
                    {tool.status === "in_review" && (
                      <Badge tone="amber" icon={Hourglass}>
                        Waiting for an admin&apos;s review
                      </Badge>
                    )}
                    {tool.currentLoan &&
                      (tool.currentLoan.isOverdue ? (
                        <Badge tone="red" icon={AlarmClock}>
                          Overdue with {tool.currentLoan.borrowerName} since {formatShortDate(tool.currentLoan.endDate)}
                        </Badge>
                      ) : (
                        <Badge tone="green" icon={CalendarClock}>
                          With {tool.currentLoan.borrowerName} until {formatShortDate(tool.currentLoan.endDate)}
                        </Badge>
                      ))}
                    {tool.upcomingLoans > 0 && (
                      <Badge tone="blue" icon={CalendarClock}>
                        {tool.upcomingLoans} upcoming {tool.upcomingLoans === 1 ? "loan" : "loans"}
                      </Badge>
                    )}
                    {tool.pendingRequests > 0 && (
                      <Link href="/incoming" className="rounded-full">
                        <Badge tone="amber" icon={Hourglass}>
                          {tool.pendingRequests} {tool.pendingRequests === 1 ? "request" : "requests"} waiting
                        </Badge>
                      </Link>
                    )}
                    {tool.status === "listed" && !tool.currentLoan && tool.upcomingLoans === 0 && tool.pendingRequests === 0 && (
                      <span className="text-sm text-ink-muted">Available · no requests yet</span>
                    )}
                  </div>
                  {blocked && (
                    <p
                      id={`blocked-${tool._id}`}
                      className="mt-3 flex items-start gap-1.5 text-[0.82rem] text-ink-muted"
                    >
                      <Info aria-hidden className="mt-0.5 size-3.5 shrink-0" />
                      {lentOut
                        ? "You can remove it once it's marked as returned."
                        : "Cancel the upcoming loan before removing it."}
                    </p>
                  )}
                  <div className="mt-auto flex gap-2 pt-4">
                    <ButtonLink href={`/listings/${tool._id}/edit`} variant="secondary" size="sm" className="flex-1">
                      <Pencil aria-hidden className="size-3.5" />
                      Edit
                    </ButtonLink>
                    <Button
                      variant="danger"
                      size="sm"
                      className="flex-1"
                      aria-label={`Remove ${tool.name}`}
                      aria-disabled={blocked || undefined}
                      aria-describedby={blocked ? `blocked-${tool._id}` : undefined}
                      onClick={() => {
                        if (!blocked) setRemoving(tool);
                      }}
                    >
                      <Trash2 aria-hidden className="size-3.5" />
                      Remove
                    </Button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {data && data.removed.length > 0 && (
        <section className="mt-8" aria-labelledby="removed-heading">
          <SectionHeading title="Removed listings" count={data.removed.length} />
          <h2 id="removed-heading" className="sr-only">
            Removed listings
          </h2>
          <ul className="card divide-y divide-line overflow-hidden">
            {data.removed.map((tool) => (
              <li key={tool._id} className="px-4 py-3 sm:px-5">
                <span className="font-medium">{tool.name}</span>
                <span className="ml-2 text-sm text-ink-muted">
                  {tool.removedBy === "admin"
                    ? `Removed by a LendLoop moderator${tool.removalReason ? `: “${tool.removalReason}”` : ""}`
                    : "Removed by you"}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <ConfirmDialog
        open={removing !== null}
        title={`Remove “${removing?.name}”?`}
        tone="danger"
        confirmLabel="Remove listing"
        description={
          <>
            <p>It will disappear from Browse. Past loans stay in everyone&apos;s history.</p>
            {removing && removing.pendingRequests > 0 && (
              <p className="mt-2">
                {removing.pendingRequests} pending {removing.pendingRequests === 1 ? "request" : "requests"} will be
                cancelled and the {removing.pendingRequests === 1 ? "borrower" : "borrowers"} told by email.
              </p>
            )}
          </>
        }
        onClose={() => setRemoving(null)}
        onConfirm={async () => {
          if (!removing) return;
          try {
            await remove({ toolId: removing._id });
            toast.success(`${removing.name} was removed`);
          } catch (error) {
            toast.error(errorMessage(error));
            return false;
          }
        }}
      />
    </>
  );
}
