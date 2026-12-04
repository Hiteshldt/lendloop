import { ShieldCheck } from "lucide-react";
import { addDaysIso, formatShortDate } from "@/lib/format";
import { cn } from "@/lib/cn";

export type Availability =
  | { state: "available" }
  | { state: "booked_soon"; from: string }
  | { state: "on_loan"; until: string | null };

/** Size it with a text class from the caller. */
export function AvailabilityLabel({ availability, className }: { availability: Availability; className?: string }) {
  const { dot, text } =
    availability.state === "available"
      ? { dot: "bg-green-ink", text: "Available now" }
      : availability.state === "booked_soon"
        ? { dot: "bg-blue-ink", text: `Available until ${formatShortDate(addDaysIso(availability.from, -1))}` }
        : {
            dot: "bg-amber-ink",
            text: availability.until ? `On loan until ${formatShortDate(availability.until)}` : "On loan",
          };
  return (
    <span className={cn("inline-flex min-w-0 items-center gap-1.5 font-medium whitespace-nowrap text-ink", className)} title={text}>
      <span aria-hidden className={cn("size-2 shrink-0 rounded-full", dot)} />
      <span className="truncate">{text}</span>
    </span>
  );
}

/** `compact` shows only the shield, for tight spots such as cards; the label stays for screen readers. */
export function TrustedLenderBadge({ className, compact }: { className?: string; compact?: boolean }) {
  if (compact) {
    return (
      <span className={cn("inline-flex shrink-0 text-brand-700", className)} title="Trusted Lender">
        <ShieldCheck aria-hidden className="size-4" />
        <span className="sr-only">Trusted Lender</span>
      </span>
    );
  }
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full bg-brand-100 px-2 py-0.5 text-[0.75rem] font-semibold whitespace-nowrap text-brand-700",
        className,
      )}
      title="Marked as a Trusted Lender by the LendLoop team"
    >
      <ShieldCheck aria-hidden className="size-3.5" />
      Trusted Lender
    </span>
  );
}
