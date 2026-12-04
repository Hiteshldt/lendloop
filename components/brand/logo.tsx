import { cn } from "@/lib/cn";

/** The LendLoop mark: an unbroken loop, for things that go out and come back. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={cn("size-8 shrink-0", className)}>
      <circle cx="16" cy="16" r="16" fill="var(--color-brand-700)" />
      <path
        d="M16 16c-1.7-2.4-3.2-4.1-5.3-4.1a4.1 4.1 0 0 0 0 8.2c2.1 0 3.6-1.7 5.3-4.1s3.2-4.1 5.3-4.1a4.1 4.1 0 0 1 0 8.2c-2.1 0-3.6-1.7-5.3-4.1Z"
        fill="none"
        stroke="var(--color-brand-300)"
        strokeWidth="2.3"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Use tone="light" on navy backgrounds. */
export function Wordmark({ className, tone = "dark" }: { className?: string; tone?: "dark" | "light" }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark />
      <span
        className={cn(
          "font-display text-[1.5rem] leading-none font-medium tracking-[-0.02em]",
          tone === "light" ? "text-white" : "text-ink",
        )}
      >
        LendLoop
      </span>
    </span>
  );
}
