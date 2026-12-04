import Image, { type StaticImageData } from "next/image";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import emptyShed from "@/public/art/scenes/empty-shed.webp";
import signpost from "@/public/art/scenes/signpost.webp";
import calendar from "@/public/art/spots/calendar.webp";
import handoff from "@/public/art/spots/handoff.webp";
import shield from "@/public/art/spots/shield.webp";

/**
 * Clay scenes for the empty states members meet most: an empty shed (nothing
 * yet) and a signpost (not found). Both are cut out, so they sit straight on
 * the card.
 */
const EMPTY_ART = { shed: emptyShed, signpost, handoff, calendar, shield };

export function EmptyState({
  icon: Icon,
  art,
  title,
  children,
  action,
  className,
}: {
  title: string;
  children?: ReactNode;
  action?: ReactNode;
  className?: string;
} & ({ icon: LucideIcon; art?: never } | { art: keyof typeof EMPTY_ART; icon?: never })) {
  return (
    <div className={cn("card flex flex-col items-center px-6 text-center", art ? "py-10" : "py-12", className)}>
      {art ? (
        <Image
          src={EMPTY_ART[art]}
          alt=""
          sizes="160px"
          className="mb-4 h-32 w-auto drop-shadow-[0_10px_12px_rgb(23_23_56/0.12)] motion-safe:animate-float sm:h-36"
        />
      ) : (
        Icon && (
          <span className="mb-4 grid size-12 place-items-center rounded-full bg-clay text-brand-700 shadow-[0_3px_0_rgb(52_35_166/0.12)]">
            <Icon aria-hidden className="size-5" />
          </span>
        )
      )}
      <h3 className="text-[1.125rem] leading-tight">{title}</h3>
      {children && <div className="mt-2 max-w-md text-[0.95rem] leading-relaxed text-ink-muted">{children}</div>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

/** Give it the corners of what it stands in for (rounded-2xl for a card); text lines get rounded-md. */
export function Skeleton({ className }: { className?: string }) {
  // A default radius would beat most passed ones (see lib/cn.ts), so it's only added when none is given.
  const rounded = className?.includes("rounded-") ? undefined : "rounded-md";
  return <div aria-hidden className={cn("animate-pulse bg-line/60", rounded, className)} />;
}

export function ListSkeleton({ rows = 4, label }: { rows?: number; label: string }) {
  return (
    <div role="status" aria-live="polite" className="card overflow-hidden">
      <span className="sr-only">{label}</span>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-4 border-b border-line px-5 py-5 last:border-0">
          <div className="flex-1 space-y-2.5">
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-3.5 w-1/2" />
          </div>
          <Skeleton className="h-6 w-24 rounded-full" />
        </div>
      ))}
    </div>
  );
}

export function Notice({
  tone = "info",
  icon: Icon,
  title,
  children,
  className,
}: {
  tone?: "info" | "warning" | "danger" | "success";
  icon?: LucideIcon;
  title?: string;
  children: ReactNode;
  className?: string;
}) {
  const tones = {
    info: "border-blue-line border-l-blue-ink bg-blue-tint text-ink",
    warning: "border-amber-line border-l-amber-ink bg-amber-tint text-amber-ink",
    danger: "border-red-line border-l-red-ink bg-red-tint text-red-ink",
    success: "border-green-line border-l-green-ink bg-green-tint text-green-ink",
  };
  const iconTones = { info: "text-blue-ink", warning: "", danger: "", success: "" };
  return (
    <div className={cn("flex gap-3 rounded-xl border px-4 py-3 text-[0.92rem] leading-relaxed", tones[tone], className)}>
      {Icon && <Icon aria-hidden className={cn("mt-0.5 size-4.5 shrink-0", iconTones[tone])} />}
      <div>
        {title && <p className="font-semibold">{title}</p>}
        <div>{children}</div>
      </div>
    </div>
  );
}

/** Compact page title row: the content starts right below it. */
export function PageHeader({
  title,
  count,
  description,
  actions,
  art,
}: {
  title: string;
  count?: number;
  description?: ReactNode;
  actions?: ReactNode;
  /** A small clay picture before the title. */
  art?: StaticImageData;
}) {
  return (
    <div className="mb-5 flex flex-col gap-4 border-b border-line pb-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex items-center gap-4">
        {art && (
          <Image
            src={art}
            alt=""
            sizes="64px"
            className="size-12 shrink-0 object-contain drop-shadow-[0_6px_6px_rgb(23_23_56/0.14)] sm:size-14"
          />
        )}
        <div>
          <h1 className="text-[1.5rem] leading-tight sm:text-[1.625rem]">
            {title}
            {typeof count === "number" && <span className="ml-3 font-sans text-base font-semibold text-ink-muted">{count}</span>}
          </h1>
          {description && <p className="mt-1 max-w-2xl text-[0.95rem] text-ink-muted">{description}</p>}
        </div>
      </div>
      {actions && <div className="flex shrink-0 gap-2">{actions}</div>}
    </div>
  );
}

/** Same as the home page's section titles. */
export function SectionHeading({ title, count, children }: { title: string; count?: number; children?: ReactNode }) {
  return (
    <div className="mb-3 flex items-baseline justify-between gap-4">
      <h2 className="text-[1.125rem]">
        {title}
        {typeof count === "number" && (
          <span className="ml-2 inline-grid min-w-6 place-items-center rounded-full bg-brand-100 px-1.5 py-0.5 align-[0.1em] text-[0.75rem] font-semibold tracking-normal text-brand-700">
            {count}
          </span>
        )}
      </h2>
      {children}
    </div>
  );
}
