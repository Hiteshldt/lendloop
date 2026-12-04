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
import { LIST, LIST_META, LIST_ROW, LIST_THUMB, LIST_TITLE } from "@/components/ui/list";
import { cn } from "@/lib/cn";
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
        // One row per listing, the full width of the page: the tool, then where it stands, then its buttons.
        // Phones stack the three; tablets put the buttons beside the tool and the status underneath.
        <ul className={LIST}>
          {data.listed.map((tool) => {
            const lentOut = Boolean(tool.currentLoan);
            const blocked = lentOut || tool.upcomingLoans > 0;
            const quiet = tool.status === "listed" && !tool.currentLoan && tool.upcomingLoans === 0 && tool.pendingRequests === 0;
            return (
              <li
                key={tool._id}
                className={cn(
                  LIST_ROW,
                  "grid items-center gap-x-6 gap-y-3 sm:grid-cols-[minmax(0,1fr)_auto] lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_auto]",
                )}
              >
                <Link href={`/tools/${tool._id}`} className="group flex min-w-0 items-center gap-3 rounded-lg">
                  <ToolVisual category={tool.category} photoUrl={tool.photoUrl} sizes="48px" className={LIST_THUMB} />
                  <div className="min-w-0">
                    <p className={cn(LIST_TITLE, "truncate group-hover:underline")}>{tool.name}</p>
                    <p className={cn(LIST_META, "truncate")}>
                      {CATEGORY_LABELS[tool.category]} · {CONDITION_LABELS[tool.condition]}
                      {tool.area && ` · ${tool.area}`}
                    </p>
                  </div>
                </Link>

                <div className="flex min-w-0 flex-col items-start gap-2 sm:col-span-2 sm:row-start-2 lg:col-span-1 lg:col-start-2 lg:row-start-1">
                  {!quiet && (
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
                    </div>
                  )}
                  {quiet && <p className="text-sm text-ink-muted">Available · no requests yet</p>}
                  {!tool.area && (
                    <Link
                      href={`/listings/${tool._id}/edit`}
                      className="flex items-center gap-1.5 rounded-lg bg-amber-tint px-2.5 py-1.5 text-sm font-semibold text-amber-ink hover:underline"
                    >
                      <MapPin aria-hidden className="size-3.5" />
                      Add a pickup area so neighbors know where it is
                    </Link>
                  )}
                  {blocked && (
                    <p id={`blocked-${tool._id}`} className="flex items-start gap-1.5 text-sm text-ink-muted">
                      <Info aria-hidden className="mt-0.5 size-3.5 shrink-0" />
                      {lentOut ? "You can remove it once it's marked as returned." : "Cancel the upcoming loan before removing it."}
                    </p>
                  )}
                </div>

                <div className="flex gap-2 sm:col-start-2 sm:row-start-1 lg:col-start-3">
                  <ButtonLink href={`/listings/${tool._id}/edit`} variant="secondary" size="sm" className="flex-1 sm:flex-none">
                    <Pencil aria-hidden className="size-3.5" />
                    Edit
                  </ButtonLink>
                  <Button
                    variant="danger"
                    size="sm"
                    className="flex-1 sm:flex-none"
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
          <ul className={LIST}>
            {data.removed.map((tool) => (
              <li key={tool._id} className={LIST_ROW}>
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
                {removing.pendingRequests} pending {removing.pendingRequests === 1 ? "request" : "requests"} will be cancelled and the{" "}
                {removing.pendingRequests === 1 ? "borrower" : "borrowers"} told by email.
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
