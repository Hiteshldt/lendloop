import { ShieldCheck } from "lucide-react";
import { addDaysIso, formatShortDate } from "@/lib/format";
import { cn } from "@/lib/cn";

export type Availability =
  | { state: "available" }
  | { state: "booked_soon"; from: string }
  | { state: "on_loan"; until: string | null };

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
    <span className={cn("inline-flex items-center gap-2 text-sm font-medium whitespace-nowrap text-ink", className)}>
      <span aria-hidden className={cn("size-2 rounded-full", dot)} />
      {text}
    </span>
  );
}

export function TrustedLenderBadge({ className }: { className?: string }) {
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
