import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { LoaderCircle } from "lucide-react";
import { cn } from "@/lib/cn";

/** `onDark` and `outlineOnDark` are for the navy header and other dark surfaces. */
type Variant = "primary" | "secondary" | "picked" | "ghost" | "danger" | "onDark" | "outlineOnDark";
type Size = "xs" | "sm" | "md" | "lg";
/** `pill` for buttons inside a round bar, such as the search bars. */
type Shape = "rounded" | "pill";

// Shape and size are options, not classes to pass in `className`: `cn` only joins classes, and when two set the
// same property (say rounded-lg and rounded-full), the stylesheet's order decides, not the order written here.
const base =
  "inline-flex items-center justify-center gap-2 font-semibold whitespace-nowrap transition-colors " +
  "disabled:cursor-not-allowed disabled:opacity-55 aria-disabled:cursor-not-allowed aria-disabled:opacity-55";

const variants: Record<Variant, string> = {
  // A slightly darker bottom edge that flattens when pressed, like soft clay.
  primary: "bg-brand-700 text-white shadow-[inset_0_-2px_0_rgb(0_0_0/0.22)] hover:bg-brand-800 active:translate-y-px active:shadow-none",
  secondary: "border border-line-strong bg-surface text-ink hover:border-brand-700 hover:bg-brand-50",
  /** A secondary button that's switched on (with aria-pressed), such as a hand-pick. */
  picked: "border border-amber-line bg-amber-tint text-amber-ink hover:border-amber-ink",
  ghost: "text-brand-700 hover:bg-brand-50",
  danger: "border border-red-line bg-surface text-red-ink hover:border-red-ink hover:bg-red-tint",
  onDark: "on-dark bg-white text-ink hover:bg-brand-50",
  outlineOnDark: "on-dark border border-white/60 text-white hover:border-white hover:bg-white/10",
};

const sizes: Record<Size, string> = {
  xs: "h-8 px-2.5 text-sm",
  sm: "h-9 px-3.5 text-sm",
  md: "h-11 px-5 text-base",
  lg: "h-14 px-7 text-lg",
};

const shapes: Record<Shape, string> = { rounded: "rounded-lg", pill: "rounded-full" };

type Look = { variant?: Variant; size?: Size; shape?: Shape; className?: string };

/** For a native element that should look like a button. `className` is for layout (margins, width, flex), not looks. */
export function buttonClasses({ variant = "primary", size = "md", shape = "rounded", className }: Look = {}) {
  return cn(base, variants[variant], sizes[size], shapes[shape], className);
}

export function Button({
  variant,
  size,
  shape,
  pending,
  className,
  children,
  disabled,
  ...props
}: ComponentProps<"button"> & Omit<Look, "className"> & { pending?: boolean }) {
  return (
    <button
      type="button"
      className={buttonClasses({ variant, size, shape, className })}
      disabled={disabled || pending}
      aria-busy={pending || undefined}
      {...props}
    >
      {pending && <LoaderCircle aria-hidden className="size-4 animate-spin" />}
      {children}
    </button>
  );
}

export function ButtonLink({ href, variant, size, shape, className, children }: Look & { href: string; children: ReactNode }) {
  return (
    <Link href={href} className={buttonClasses({ variant, size, shape, className })}>
      {children}
    </Link>
  );
}
