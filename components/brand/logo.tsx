import { cn } from "@/lib/cn";

/** The LendLoop mark: an unbroken loop, for things that go out and come back. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={cn("size-8 shrink-0", className)}>
      <rect width="32" height="32" rx="9" fill="var(--color-forest-700)" />
      <path
        d="M16 16c-1.8-2.6-3.4-4.4-5.6-4.4a4.4 4.4 0 0 0 0 8.8c2.2 0 3.8-1.8 5.6-4.4s3.4-4.4 5.6-4.4a4.4 4.4 0 0 1 0 8.8c-2.2 0-3.8-1.8-5.6-4.4Z"
        fill="none"
        stroke="var(--color-canvas)"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <circle cx="21.6" cy="11.6" r="1.6" fill="#e7c98a" />
    </svg>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark />
      <span className="font-display text-[1.35rem] leading-none font-semibold tracking-tight text-ink">
        Lend<span className="text-forest-700">Loop</span>
      </span>
    </span>
  );
}
