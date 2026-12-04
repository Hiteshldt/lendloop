"use client";

import Link from "next/link";
import { useMutation } from "convex/react";
import { useState } from "react";
import { toast } from "sonner";
import { Check, ListChecks, ScrollText, ShieldCheck, ShieldOff, Star, Trash2, X } from "lucide-react";
import { api } from "@/convex/_generated/api";
import { useMemberPaginatedQuery, useMemberQuery } from "@/lib/hooks";
import type { Id } from "@/convex/_generated/dataModel";
import { CATEGORY_LABELS, CONDITION_LABELS, LIMITS } from "@/convex/lib/domain";
import type { AdminLoanFilter } from "@/convex/admin";
import { cn } from "@/lib/cn";
import { errorMessage } from "@/lib/errors";
import { formatRange, formatRelative, formatTimestamp } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { SelectField, TextArea } from "@/components/ui/field";
import { Badge, PhaseBadge } from "@/components/ui/status-badge";
import { EmptyState, ListSkeleton, Skeleton } from "@/components/ui/states";
import { TrustedLenderBadge } from "@/components/tools/availability";
import { ToolVisual } from "@/components/tools/tool-visual";
import { Table, Td } from "./table";

export function LoansPanel({ initialStatus }: { initialStatus?: AdminLoanFilter }) {
  const [status, setStatus] = useState<AdminLoanFilter | "">(initialStatus ?? "");
  const {
    results,
    status: pageStatus,
    loadMore,
  } = useMemberPaginatedQuery(api.admin.listLoans, { status: status || undefined }, { initialNumItems: 25 });

  return (
    <div className="space-y-4">
      <SelectField label="Show" className="max-w-xs" value={status} onChange={(e) => setStatus(e.target.value as AdminLoanFilter | "")}>
        <option value="">All loans</option>
        <option value="awaiting_decision">Waiting for reply</option>
        <option value="pending">All pending (including expired)</option>
        <option value="approved">Approved (upcoming, active, overdue)</option>
        <option value="active">On loan now</option>
        <option value="overdue">Overdue</option>
        <option value="returned">Returned</option>
        <option value="declined">Declined</option>
        <option value="cancelled">Cancelled</option>
      </SelectField>
      {pageStatus === "LoadingFirstPage" ? (
        <ListSkeleton label="Loading loans…" />
      ) : results.length === 0 ? (
        <EmptyState icon={ScrollText} title="No loans to show" />
      ) : (
        <>
          <Table caption="All loans" head={["Tool", "Lender", "Borrower", "Dates", "Status"]}>
            {results.map((loan) => (
              <tr key={loan._id}>
                <Td>
                  <Link href={`/loans/${loan._id}`} className="font-semibold text-brand-700 hover:underline">
                    {loan.toolName}
                  </Link>
                </Td>
                <Td>{loan.lenderName}</Td>
                <Td>{loan.borrowerName}</Td>
                <Td className="whitespace-nowrap">{formatRange(loan.startDate, loan.endDate)}</Td>
                <Td>
                  <PhaseBadge phase={loan.phase} />
                </Td>
              </tr>
            ))}
          </Table>
          {pageStatus === "CanLoadMore" && (
            <Button variant="secondary" onClick={() => loadMore(25)}>
              Load more
            </Button>
          )}
        </>
      )}
    </div>
  );
}

type ListingView = "in_review" | "listed" | "removed";

/** Auto-approve or manual review, as a two-way switch. Changing it is recorded in the audit log. */
function ReviewModeSwitch() {
  const review = useMemberQuery(api.admin.listingReview);
  const setMode = useMutation(api.admin.setListingReview);
  const [saving, setSaving] = useState(false);
  if (review === undefined) return <Skeleton className="h-10 w-72 rounded-xl" />;

  const change = async (mode: "auto" | "manual") => {
    if (mode === review.mode) return;
    setSaving(true);
    try {
      await setMode({ mode });
      toast.success(mode === "manual" ? "Manual review is on" : "Listings are approved automatically");
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const options = [
    {
      mode: "auto" as const,
      label: "Auto-approve",
      hint: "New and edited listings go live straight away. You can still remove any listing.",
    },
    {
      mode: "manual" as const,
      label: "Manual review",
      hint: "New listings, and edits to their words or photos, wait here until you approve them.",
    },
  ];

  return (
    <div
      role="radiogroup"
      aria-labelledby="listing-review-label"
      aria-describedby="listing-review-hint"
      aria-busy={saving}
      className="flex flex-wrap items-center gap-x-3 gap-y-1"
    >
      <p id="listing-review-label" className="text-[0.88rem] font-semibold">
        Listing review
      </p>
      <p id="listing-review-hint" className="sr-only">
        {options.find((o) => o.mode === review.mode)?.hint}
      </p>
      <div
        title={options.find((o) => o.mode === review.mode)?.hint}
        className="inline-flex shrink-0 rounded-lg border border-line bg-sunken p-0.5"
      >
        {options.map((option) => (
          <label
            key={option.mode}
            className={cn(
              "cursor-pointer rounded-md px-3 py-1 text-[0.85rem] font-semibold transition-colors",
              "has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-brand-700",
              review.mode === option.mode ? "bg-surface text-ink shadow-sm ring-1 ring-line" : "text-ink-muted hover:text-ink",
            )}
          >
            <input
              type="radio"
              name="listing-review"
              value={option.mode}
              checked={review.mode === option.mode}
              onChange={() => change(option.mode)}
              disabled={saving}
              className="sr-only"
            />
            {option.label}
          </label>
        ))}
      </div>
    </div>
  );
}

export function ListingsPanel({ initialView }: { initialView?: ListingView }) {
  const review = useMemberQuery(api.admin.listingReview);
  const [view, setView] = useState<ListingView>(initialView ?? "listed");
  const listings = useMemberQuery(api.admin.listListings, { status: view });
  const removeListing = useMutation(api.admin.removeListing);
  const approveListing = useMutation(api.admin.approveListing);
  const setHandPicked = useMutation(api.admin.setHandPicked);
  const [target, setTarget] = useState<{
    _id: Id<"tools">;
    name: string;
    ownerName: string;
    rejecting: boolean;
  } | null>(null);
  const [reason, setReason] = useState("");
  const [approving, setApproving] = useState<Id<"tools"> | null>(null);
  const reasonValid = reason.trim().length >= 3 && reason.trim().length <= LIMITS.removalReason.max;

  const approve = async (tool: { _id: Id<"tools">; name: string }) => {
    setApproving(tool._id);
    try {
      await approveListing({ toolId: tool._id });
      toast.success(`${tool.name} is live in Browse`);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setApproving(null);
    }
  };

  /** The home page's "Hand-picked" row: on or off for one live listing. */
  const togglePick = async (tool: { _id: Id<"tools">; name: string; handPicked: boolean }) => {
    try {
      await setHandPicked({ toolId: tool._id, picked: !tool.handPicked });
      toast.success(tool.handPicked ? `${tool.name} is off the Hand-picked row` : `${tool.name} is on the home page's Hand-picked row`);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };
  const pickedCount = view === "listed" ? listings?.filter((tool) => tool.handPicked).length : undefined;

  const views: { id: ListingView; label: string; count?: number }[] = [
    { id: "in_review", label: "Waiting for review", count: review?.waiting },
    { id: "listed", label: "Active" },
    { id: "removed", label: "Removed" },
  ];

  return (
    <div className="space-y-3">
      {/* One toolbar: which listings to show on the left, how new ones are handled on the right. */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="Show listings" className="flex flex-wrap gap-1.5">
          {views.map((v) => (
            <button
              key={v.id}
              type="button"
              aria-pressed={view === v.id}
              onClick={() => setView(v.id)}
              className={cn(
                "inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-[0.88rem] font-semibold transition-colors",
                view === v.id ? "border-ink bg-ink text-white" : "border-line bg-surface text-ink hover:border-line-strong",
              )}
            >
              {v.label}
              {v.count !== undefined && v.count > 0 && (
                <span
                  className={cn(
                    "grid min-w-5 place-items-center rounded-full px-1.5 text-[0.72rem]",
                    view === v.id ? "bg-white text-ink" : "bg-amber-pill text-amber-ink",
                  )}
                >
                  {v.count}
                </span>
              )}
            </button>
          ))}
        </div>
        <ReviewModeSwitch />
      </div>
      {view === "listed" && pickedCount !== undefined && (
        <p className="text-[0.85rem] text-ink-muted">
          Star up to {LIMITS.maxHandPicked} tools for the home page&apos;s Hand-picked row ({pickedCount} picked).
        </p>
      )}
      {view === "in_review" && review && (
        <p className="text-[0.85rem] text-ink-muted">
          {review.mode === "manual"
            ? "Manual review is on: new listings, and edits to their words or photos, wait here until you approve them."
            : "Auto-approve is on: new and edited listings go live straight away. You can still remove any listing."}
        </p>
      )}

      {listings === undefined ? (
        <ListSkeleton label="Loading listings…" />
      ) : listings.length === 0 ? (
        <EmptyState
          icon={view === "in_review" ? ListChecks : ScrollText}
          title={
            view === "in_review" ? "Nothing waiting for review" : view === "listed" ? "No active listings" : "Nothing has been removed"
          }
        >
          {view === "in_review" &&
            (review?.mode === "manual"
              ? "New listings, and edits to their words or photos, show up here for you to approve."
              : "Auto-approve is on, so listings go live straight away. Switch to manual review to check them first.")}
        </EmptyState>
      ) : view === "in_review" ? (
        <ul className="grid gap-3 lg:grid-cols-2 2xl:grid-cols-3">
          {listings.map((tool) => (
            <li key={tool._id} className="card flex flex-col gap-3 p-3 sm:flex-row">
              <ToolVisual
                category={tool.category}
                photoUrl={tool.photoUrl}
                className="h-28 w-full shrink-0 rounded-lg ring-1 ring-line sm:w-36"
              />
              <div className="flex min-w-0 flex-1 flex-col">
                <Link href={`/tools/${tool._id}`} className="font-semibold text-brand-700 hover:underline">
                  {tool.name}
                </Link>
                <p className="text-[0.82rem] text-ink-muted">
                  {CATEGORY_LABELS[tool.category]} · {CONDITION_LABELS[tool.condition]}
                  {tool.area && ` · ${tool.area}`} · by {tool.ownerName} · {formatRelative(tool.updatedAt)}
                </p>
                <p className="mt-1.5 line-clamp-3 text-[0.88rem] leading-snug">{tool.description}</p>
                <div className="mt-auto flex gap-2 pt-3">
                  <Button size="sm" pending={approving === tool._id} onClick={() => approve(tool)}>
                    <Check aria-hidden className="size-3.5" />
                    Approve
                  </Button>
                  <Button variant="danger" size="sm" onClick={() => setTarget({ ...tool, rejecting: true })}>
                    <X aria-hidden className="size-3.5" />
                    Reject
                  </Button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <Table
          caption="Listings"
          head={view === "listed" ? ["Tool", "Category", "Owner", "Listed", "Hand-picked", ""] : ["Tool", "Owner", "Removed by", "Reason"]}
        >
          {listings.map((tool) => (
            <tr key={tool._id}>
              <Td>
                <span className="flex items-center gap-3">
                  <ToolVisual category={tool.category} photoUrl={tool.photoUrl} className="h-9 w-12 shrink-0 rounded-md ring-1 ring-line" />
                  <Link href={`/tools/${tool._id}`} className="font-semibold text-brand-700 hover:underline">
                    {tool.name}
                  </Link>
                </span>
              </Td>
              {view === "listed" ? (
                <>
                  <Td>{CATEGORY_LABELS[tool.category]}</Td>
                  <Td>
                    {tool.ownerName}
                    {tool.ownerIsTrusted && <TrustedLenderBadge className="ml-2" />}
                  </Td>
                  <Td className="whitespace-nowrap text-ink-muted">{formatRelative(tool._creationTime)}</Td>
                  <Td>
                    <button
                      type="button"
                      aria-pressed={tool.handPicked}
                      aria-label={`Hand-pick ${tool.name}`}
                      onClick={() => togglePick(tool)}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[0.8rem] font-semibold transition-colors",
                        tool.handPicked
                          ? "border-amber-line bg-amber-tint text-amber-ink"
                          : "border-line text-ink-muted hover:border-line-strong hover:text-ink",
                      )}
                    >
                      <Star aria-hidden className={cn("size-3.5", tool.handPicked && "fill-current")} />
                      {tool.handPicked ? "Picked" : "Pick"}
                    </button>
                  </Td>
                  <Td className="text-right">
                    <button
                      type="button"
                      onClick={() => setTarget({ ...tool, rejecting: false })}
                      className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[0.85rem] font-semibold text-red-ink hover:bg-red-tint"
                    >
                      <Trash2 aria-hidden className="size-3.5" />
                      Remove<span className="sr-only"> {tool.name}</span>
                    </button>
                  </Td>
                </>
              ) : (
                <>
                  <Td>{tool.ownerName}</Td>
                  <Td>{tool.removedBy === "admin" ? "Administrator" : "Owner"}</Td>
                  <Td className="text-ink-muted">{tool.removalReason ?? "—"}</Td>
                </>
              )}
            </tr>
          ))}
        </Table>
      )}

      <ConfirmDialog
        open={target !== null}
        title={target?.rejecting ? `Reject “${target?.name}”?` : `Remove “${target?.name}”?`}
        tone="danger"
        confirmLabel={target?.rejecting ? "Reject listing" : "Remove listing"}
        confirmDisabled={!reasonValid}
        description={
          target?.rejecting ? (
            <p>It never appears in Browse. {target.ownerName} sees your reason under their removed listings.</p>
          ) : (
            <p>
              Pending requests and bookings that haven&apos;t started are cancelled and the people involved are emailed. A loan already in
              progress stays open so its return can still be recorded.
            </p>
          )
        }
        onClose={() => {
          setTarget(null);
          setReason("");
        }}
        onConfirm={async () => {
          if (!target) return;
          try {
            await removeListing({ toolId: target._id, reason });
            toast.success(target.rejecting ? `${target.name} was rejected` : `${target.name} was removed`);
          } catch (error) {
            toast.error(errorMessage(error));
            return false;
          }
        }}
      >
        <TextArea
          label={`Reason (shown to ${target?.ownerName ?? "the owner"})`}
          rows={3}
          maxLength={LIMITS.removalReason.max}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          hint={
            target?.rejecting
              ? "Be specific and kind, e.g. “Weapons can't be listed on LendLoop.”"
              : "Be specific and kind, e.g. “Power cable is damaged; please repair before relisting.”"
          }
        />
      </ConfirmDialog>
    </div>
  );
}

export function LendersPanel() {
  const lenders = useMemberQuery(api.admin.listLenders);
  const setTrusted = useMutation(api.admin.setTrustedLender);
  const [target, setTarget] = useState<{
    _id: Id<"users">;
    name: string;
    isTrustedLender: boolean;
  } | null>(null);

  if (lenders === undefined) return <ListSkeleton label="Loading lenders…" />;
  if (lenders.length === 0)
    return (
      <EmptyState icon={ShieldCheck} title="No lenders yet">
        Members appear here once they list a tool.
      </EmptyState>
    );

  return (
    <>
      <p className="mb-4 max-w-2xl text-[0.95rem] text-ink-muted">
        A Trusted Lender badge tells borrowers the LendLoop team vouches for this person. Give it to lenders with a track record of accurate
        listings and completed loans.
      </p>
      <Table caption="Lenders" head={["Member", "Active listings", "Completed loans", "Status", ""]}>
        {lenders.map((lender) => (
          <tr key={lender._id}>
            <Td>
              <span className="font-medium">{lender.name}</span>
              {lender.role === "admin" && <span className="ml-2 text-sm text-ink-muted">(admin)</span>}
            </Td>
            <Td>{lender.activeListings}</Td>
            <Td>{lender.completedLoans}</Td>
            <Td>{lender.isTrustedLender ? <TrustedLenderBadge /> : <span className="text-ink-muted">Standard</span>}</Td>
            <Td className="text-right">
              {lender.isSelf ? (
                <span className="text-sm text-ink-muted">You can&apos;t change your own status</span>
              ) : (
                <Button variant={lender.isTrustedLender ? "secondary" : "primary"} size="sm" onClick={() => setTarget(lender)}>
                  {lender.isTrustedLender ? (
                    <ShieldOff aria-hidden className="size-3.5" />
                  ) : (
                    <ShieldCheck aria-hidden className="size-3.5" />
                  )}
                  {lender.isTrustedLender ? "Remove trust" : "Mark as trusted"}
                </Button>
              )}
            </Td>
          </tr>
        ))}
      </Table>
      <ConfirmDialog
        open={target !== null}
        title={target?.isTrustedLender ? `Remove ${target?.name}'s Trusted Lender badge?` : `Mark ${target?.name} as a Trusted Lender?`}
        confirmLabel={target?.isTrustedLender ? "Remove badge" : "Mark as trusted"}
        tone={target?.isTrustedLender ? "danger" : "primary"}
        description={
          target?.isTrustedLender
            ? "The badge disappears from their listings straight away."
            : "Borrowers will see a Trusted Lender badge next to their name on every listing."
        }
        onClose={() => setTarget(null)}
        onConfirm={async () => {
          if (!target) return;
          try {
            await setTrusted({
              userId: target._id,
              trusted: !target.isTrustedLender,
            });
            toast.success(target.isTrustedLender ? "Badge removed" : `${target.name} is now a Trusted Lender`);
          } catch (error) {
            toast.error(errorMessage(error));
            return false;
          }
        }}
      />
    </>
  );
}

export function AuditPanel() {
  const entries = useMemberQuery(api.admin.auditLog);
  if (entries === undefined) return <ListSkeleton label="Loading audit log…" />;
  if (entries.length === 0) return <EmptyState icon={ScrollText} title="Nothing recorded yet" />;

  const describe = (entry: (typeof entries)[number]) => {
    const actor = entry.actorName ?? "System (CLI)";
    switch (entry.kind) {
      case "listing.removed":
        return `${actor} removed “${entry.toolName}” (owner: ${entry.subjectName}). Reason: ${entry.detail}`;
      case "listing.approved":
        return `${actor} approved “${entry.toolName}” (owner: ${entry.subjectName})`;
      case "listing.hand_picked":
        return `${actor} hand-picked “${entry.toolName}” for the home page (owner: ${entry.subjectName})`;
      case "listing.hand_pick_removed":
        return `${actor} took “${entry.toolName}” off the Hand-picked row (owner: ${entry.subjectName})`;
      case "settings.listing_review":
        return `${actor} changed listing review. ${entry.detail}`;
      case "user.trusted":
        return `${actor} marked ${entry.subjectName} as a Trusted Lender`;
      case "user.untrusted":
        return `${actor} removed ${entry.subjectName}'s Trusted Lender badge`;
      case "user.role_changed":
        return `${entry.subjectName}'s role changed: ${entry.detail}`;
      case "automation.retried":
        return `${actor} retried a failed ${entry.detail} notification`;
      case "automation.reminders_triggered":
        return `${actor} ran overdue reminders manually (${entry.detail})`;
      case "notification.failed":
        return `A notification failed: ${entry.detail}`;
      case "reminder.failed":
        return `An overdue reminder failed: ${entry.detail}`;
      default:
        return entry.kind;
    }
  };

  return (
    <ol className="card divide-y divide-line overflow-hidden">
      {entries.map((entry) => (
        <li key={entry._id} className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
          <span className="text-[0.95rem]">
            {describe(entry)}
            {entry.loanId && (
              <Link href={`/loans/${entry.loanId}`} className="ml-2 text-sm font-semibold text-brand-700 hover:underline">
                View loan
              </Link>
            )}
          </span>
          <time className="shrink-0 text-sm text-ink-muted" dateTime={new Date(entry.at).toISOString()}>
            {formatTimestamp(entry.at)}
          </time>
        </li>
      ))}
      <li className="px-4 py-3">
        <Badge tone="gray">Showing the 50 most recent entries</Badge>
      </li>
    </ol>
  );
}
