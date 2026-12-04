"use client";

import { useMutation } from "convex/react";
import { useState } from "react";
import { toast } from "sonner";
import { Check, PackageCheck, Undo2, X } from "lucide-react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import type { LoanAction } from "@/convex/lib/lifecycle";
import { errorMessage } from "@/lib/errors";
import { formatRange } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { TextArea } from "@/components/ui/field";
import { LIMITS } from "@/convex/lib/domain";

type LoanSummary = {
  _id: Id<"loans">;
  toolName: string;
  otherPartyName: string;
  startDate: string;
  endDate: string;
  actions: LoanAction[];
  overlappingRequests?: number;
};

/**
 * Buttons for the actions the server says this person may take now. Every one
 * is confirmed first, because each sends an email and can't be undone.
 */
export function LoanActions({ loan, size = "sm" }: { loan: LoanSummary; size?: "sm" | "md" }) {
  const approve = useMutation(api.loans.approve);
  const decline = useMutation(api.loans.decline);
  const cancel = useMutation(api.loans.cancel);
  const markReturned = useMutation(api.loans.markReturned);
  const [action, setAction] = useState<LoanAction | null>(null);
  const [pickupNote, setPickupNote] = useState("");

  if (loan.actions.length === 0) return null;
  const dates = formatRange(loan.startDate, loan.endDate);

  const run = async (fn: () => Promise<unknown>, success: string) => {
    try {
      await fn();
      toast.success(success);
    } catch (error) {
      toast.error(errorMessage(error));
      return false;
    }
  };

  const dialogs: Record<
    LoanAction,
    { title: string; body: React.ReactNode; confirm: string; tone: "primary" | "danger"; onConfirm: () => Promise<boolean | void> }
  > = {
    approve: {
      title: `Lend the ${loan.toolName} to ${loan.otherPartyName}?`,
      body: (
        <>
          <p>
            This books <strong className="text-ink">{dates}</strong> and lets {loan.otherPartyName} know by email.
          </p>
          {loan.overlappingRequests ? (
            <p className="mt-2">
              {loan.overlappingRequests === 1
                ? "1 other request overlaps these dates. It will be declined automatically and that person told why."
                : `${loan.overlappingRequests} other requests overlap these dates. They will be declined automatically and told why.`}
            </p>
          ) : null}
        </>
      ),
      confirm: "Approve",
      tone: "primary",
      onConfirm: () =>
        run(async () => {
          const { autoDeclined } = await approve({ loanId: loan._id, pickupNote: pickupNote.trim() || undefined });
          if (autoDeclined > 0) toast.message(`${autoDeclined} overlapping ${autoDeclined === 1 ? "request was" : "requests were"} declined`);
        }, "Request approved"),
    },
    decline: {
      title: `Decline ${loan.otherPartyName}'s request?`,
      body: <p>{loan.otherPartyName} will be told by email that you can&apos;t lend it for {dates}.</p>,
      confirm: "Decline request",
      tone: "danger",
      onConfirm: () => run(() => decline({ loanId: loan._id }), "Request declined"),
    },
    withdraw: {
      title: "Withdraw your request?",
      body: <p>{loan.otherPartyName} will be told you no longer need the {loan.toolName}.</p>,
      confirm: "Withdraw request",
      tone: "danger",
      onConfirm: () => run(() => cancel({ loanId: loan._id }), "Request withdrawn"),
    },
    cancel: {
      title: "Cancel this booking?",
      body: <p>The booking for {dates} will be cancelled and {loan.otherPartyName} told by email. The dates become free again.</p>,
      confirm: "Cancel booking",
      tone: "danger",
      onConfirm: () => run(() => cancel({ loanId: loan._id }), "Booking cancelled"),
    },
    mark_returned: {
      title: `Is the ${loan.toolName} back with you?`,
      body: <p>Only confirm once you have it. This closes the loan and stops any reminders to {loan.otherPartyName}.</p>,
      confirm: "Yes, it's returned",
      tone: "primary",
      onConfirm: () => run(() => markReturned({ loanId: loan._id }), "Marked as returned"),
    },
  };

  const buttons: Record<LoanAction, { label: string; icon: typeof Check; variant: "primary" | "secondary" | "danger" }> = {
    approve: { label: "Approve", icon: Check, variant: "primary" },
    decline: { label: "Decline", icon: X, variant: "secondary" },
    withdraw: { label: "Withdraw", icon: Undo2, variant: "secondary" },
    cancel: { label: "Cancel booking", icon: X, variant: "secondary" },
    mark_returned: { label: "Mark as returned", icon: PackageCheck, variant: "primary" },
  };

  const current = action ? dialogs[action] : null;

  return (
    <div className="flex flex-wrap gap-2">
      {loan.actions.map((a) => {
        const { label, icon: Icon, variant } = buttons[a];
        return (
          <Button key={a} variant={variant} size={size} onClick={() => setAction(a)}>
            <Icon aria-hidden className="size-4" />
            {label}
          </Button>
        );
      })}
      <ConfirmDialog
        open={current !== null}
        title={current?.title ?? ""}
        description={current?.body}
        confirmLabel={current?.confirm ?? ""}
        tone={current?.tone}
        onClose={() => {
          setAction(null);
          setPickupNote("");
        }}
        onConfirm={async () => (current ? current.onConfirm() : undefined)}
      >
        {action === "approve" && (
          <TextArea
            label="Pickup instructions"
            optional
            value={pickupNote}
            onChange={(event) => setPickupNote(event.target.value)}
            rows={2}
            maxLength={LIMITS.pickupNote.max}
            placeholder="e.g. Meet at the library entrance at 5 pm."
            hint="Only you and the borrower can see this on the loan page."
          />
        )}
      </ConfirmDialog>
    </div>
  );
}
