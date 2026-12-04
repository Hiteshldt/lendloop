import Image from "next/image";
import { cn } from "@/lib/cn";
import loop from "@/public/art/brand/loop.webp";
import mark from "@/public/art/brand/mark.webp";

/** The clay loop on a light tile: a square icon for small spaces. */
export function LogoMark({ className }: { className?: string }) {
  return <Image src={mark} alt="" className={cn("size-8 shrink-0 rounded-lg", className)} />;
}

/**
 * "LendLoop" set in type, with the clay loop standing in for the "oo". The
 * letters stay sharp at any size; size it with a text-* class. Screen readers
 * hear the name once.
 */
export function Wordmark({ className, tone = "dark" }: { className?: string; tone?: "dark" | "light" }) {
  return (
    <span
      role="img"
      aria-label="LendLoop"
      className={cn(
        "inline-flex items-baseline text-[1.6rem] leading-none font-extrabold tracking-[-0.045em] select-none",
        tone === "dark" ? "text-navy-900" : "text-white",
        className,
      )}
    >
      <span aria-hidden>LendL</span>
      <Image
        src={loop}
        alt=""
        aria-hidden
        sizes="64px"
        className="mx-[0.03em] h-[0.6em] w-auto translate-y-[0.035em] self-baseline"
      />
      <span aria-hidden>p</span>
    </span>
  );
}
