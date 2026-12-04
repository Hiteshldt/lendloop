import {
  AlarmClock,
  CalendarClock,
  CircleCheck,
  CircleDashed,
  CircleSlash,
  Hourglass,
  PackageCheck,
  TimerOff,
  type LucideIcon,
} from "lucide-react";
import type { LoanPhase } from "@/convex/lib/lifecycle";
import { cn } from "@/lib/cn";

type Tone = "amber" | "green" | "blue" | "red" | "gray";

const tones: Record<Tone, string> = {
  amber: "bg-amber-tint text-amber-ink border-amber-line",
  green: "bg-green-tint text-green-ink border-green-line",
  blue: "bg-blue-tint text-blue-ink border-blue-line",
  red: "bg-red-tint text-red-ink border-red-line",
  gray: "bg-gray-tint text-gray-ink border-gray-line",
};

const phases: Record<LoanPhase, { label: string; tone: Tone; icon: LucideIcon }> = {
  awaiting_decision: { label: "Awaiting reply", tone: "amber", icon: Hourglass },
  expired: { label: "Dates passed", tone: "gray", icon: TimerOff },
  upcoming: { label: "Approved · upcoming", tone: "blue", icon: CalendarClock },
  active: { label: "On loan", tone: "green", icon: CircleCheck },
  overdue: { label: "Overdue", tone: "red", icon: AlarmClock },
  declined: { label: "Declined", tone: "gray", icon: CircleSlash },
  cancelled: { label: "Cancelled", tone: "gray", icon: CircleDashed },
  returned: { label: "Returned", tone: "gray", icon: PackageCheck },
};

export function Badge({
  tone,
  icon: Icon,
  children,
  className,
}: {
  tone: Tone;
  icon?: LucideIcon;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[0.78rem] font-semibold whitespace-nowrap",
        tones[tone],
        className,
      )}
    >
      {Icon && <Icon aria-hidden className="size-3.5" />}
      {children}
    </span>
  );
}

export function PhaseBadge({ phase }: { phase: LoanPhase }) {
  const { label, tone, icon } = phases[phase];
  return (
    <Badge tone={tone} icon={icon}>
      {label}
    </Badge>
  );
}
