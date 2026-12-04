"use client";

import Link from "next/link";
import { useMutation } from "convex/react";
import { useState } from "react";
import { toast } from "sonner";
import { AlarmClock, CalendarClock, Hourglass, Info, PackagePlus, Pencil, Plus, Trash2 } from "lucide-react";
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
          icon={PackagePlus}
          title="You haven't listed anything yet"
          action={<ButtonLink href="/listings/new">List your first tool</ButtonLink>}
        >
          A ladder, a tent, a stand mixer: anything you don&apos;t use every week can help a neighbor.
        </EmptyState>
      ) : (
        <ul className="grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          {data.listed.map((tool) => {
            const lentOut = Boolean(tool.currentLoan);
            const blocked = lentOut || tool.upcomingLoans > 0;
            return (
              <li key={tool._id} className="flex flex-col overflow-hidden rounded-xl border border-line bg-surface">
                <Link href={`/tools/${tool._id}`} className="group block">
                  <ToolVisual category={tool.category} photoUrl={tool.photoUrl} className="aspect-[4/3] w-full" />
                  <div className="px-4 pt-4">
                    <p className="text-[1.05rem] font-semibold group-hover:underline">{tool.name}</p>
                    <p className="mt-0.5 text-sm text-ink-muted">
                      {CATEGORY_LABELS[tool.category]} · {CONDITION_LABELS[tool.condition]}
                    </p>
                  </div>
                </Link>
                <div className="flex flex-1 flex-col px-4 pt-3 pb-4">
                  <div className="flex flex-wrap gap-2">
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
                    {!tool.currentLoan && tool.upcomingLoans === 0 && tool.pendingRequests === 0 && (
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
        <section className="mt-12" aria-labelledby="removed-heading">
          <SectionHeading title="Removed listings" count={data.removed.length} />
          <h2 id="removed-heading" className="sr-only">
            Removed listings
          </h2>
          <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface/70">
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
