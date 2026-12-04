"use client";

import Link from "next/link";
import { useMutation } from "convex/react";
import { useState } from "react";
import { toast } from "sonner";
import { ScrollText, ShieldCheck, ShieldOff, Trash2 } from "lucide-react";
import { api } from "@/convex/_generated/api";
import { useMemberPaginatedQuery, useMemberQuery } from "@/lib/hooks";
import type { Id } from "@/convex/_generated/dataModel";
import { CATEGORY_LABELS, LIMITS } from "@/convex/lib/domain";
import type { LoanStatus } from "@/convex/lib/validators";
import { errorMessage } from "@/lib/errors";
import { formatRange, formatRelative, formatTimestamp } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { SelectField, TextArea } from "@/components/ui/field";
import { Badge, PhaseBadge } from "@/components/ui/status-badge";
import { EmptyState, ListSkeleton } from "@/components/ui/states";
import { TrustedLenderBadge } from "@/components/tools/availability";
import { Table, Td } from "./table";

export function LoansPanel() {
  const [status, setStatus] = useState<LoanStatus | "">("");
  const { results, status: pageStatus, loadMore } = useMemberPaginatedQuery(
    api.admin.listLoans,
    { status: status || undefined },
    { initialNumItems: 25 },
  );

  return (
    <div className="space-y-4">
      <SelectField
        label="Show"
        className="max-w-xs"
        value={status}
        onChange={(e) => setStatus(e.target.value as LoanStatus | "")}
      >
        <option value="">All loans</option>
        <option value="pending">Waiting for reply</option>
        <option value="approved">Approved (upcoming, active, overdue)</option>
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

export function ListingsPanel() {
  const [view, setView] = useState<"listed" | "removed">("listed");
  const listings = useMemberQuery(api.admin.listListings, { status: view });
  const removeListing = useMutation(api.admin.removeListing);
  const [target, setTarget] = useState<{ _id: Id<"tools">; name: string; ownerName: string } | null>(null);
  const [reason, setReason] = useState("");
  const reasonValid = reason.trim().length >= 3 && reason.trim().length <= LIMITS.removalReason.max;

  return (
    <div className="space-y-4">
      <SelectField label="Show" className="max-w-xs" value={view} onChange={(e) => setView(e.target.value as "listed" | "removed")}>
        <option value="listed">Active listings</option>
        <option value="removed">Removed listings</option>
      </SelectField>
      {listings === undefined ? (
        <ListSkeleton label="Loading listings…" />
      ) : listings.length === 0 ? (
        <EmptyState icon={ScrollText} title={view === "listed" ? "No active listings" : "Nothing has been removed"} />
      ) : (
        <Table caption="Listings" head={view === "listed" ? ["Tool", "Category", "Owner", "Listed", ""] : ["Tool", "Owner", "Removed by", "Reason"]}>
          {listings.map((tool) => (
            <tr key={tool._id}>
              <Td>
                <Link href={`/tools/${tool._id}`} className="font-semibold text-brand-700 hover:underline">
                  {tool.name}
                </Link>
              </Td>
              {view === "listed" ? (
                <>
                  <Td>{CATEGORY_LABELS[tool.category]}</Td>
                  <Td>
                    {tool.ownerName}
                    {tool.ownerIsTrusted && <TrustedLenderBadge className="ml-2" />}
                  </Td>
                  <Td className="whitespace-nowrap text-ink-muted">{formatRelative(tool._creationTime)}</Td>
                  <Td className="text-right">
                    <Button variant="danger" size="sm" onClick={() => setTarget(tool)}>
                      <Trash2 aria-hidden className="size-3.5" />
                      Remove
                    </Button>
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
        title={`Remove “${target?.name}”?`}
        tone="danger"
        confirmLabel="Remove listing"
        confirmDisabled={!reasonValid}
        description={
          <p>
            Pending requests and bookings that haven&apos;t started are cancelled and the people involved are emailed. A loan
            already in progress stays open so its return can still be recorded.
          </p>
        }
        onClose={() => {
          setTarget(null);
          setReason("");
        }}
        onConfirm={async () => {
          if (!target) return;
          try {
            await removeListing({ toolId: target._id, reason });
            toast.success(`${target.name} was removed`);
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
          hint="Be specific and kind, e.g. “Power cable is damaged; please repair before relisting.”"
        />
      </ConfirmDialog>
    </div>
  );
}

export function LendersPanel() {
  const lenders = useMemberQuery(api.admin.listLenders);
  const setTrusted = useMutation(api.admin.setTrustedLender);
  const [target, setTarget] = useState<{ _id: Id<"users">; name: string; isTrustedLender: boolean } | null>(null);

  if (lenders === undefined) return <ListSkeleton label="Loading lenders…" />;
  if (lenders.length === 0) return <EmptyState icon={ShieldCheck} title="No lenders yet">Members appear here once they list a tool.</EmptyState>;

  return (
    <>
      <p className="mb-4 max-w-2xl text-[0.95rem] text-ink-muted">
        A Trusted Lender badge tells borrowers the LendLoop team vouches for this person. Give it to lenders with a track
        record of accurate listings and completed loans.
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
                  {lender.isTrustedLender ? <ShieldOff aria-hidden className="size-3.5" /> : <ShieldCheck aria-hidden className="size-3.5" />}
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
            await setTrusted({ userId: target._id, trusted: !target.isTrustedLender });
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
    <ol className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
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
