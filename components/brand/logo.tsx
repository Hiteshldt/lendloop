import Image from "next/image";
import { cn } from "@/lib/cn";
import loop from "@/public/art/brand/loop.webp";

/**
 * "LendLoop" set in type, with the clay loop standing in for the "oo". The
 * letters stay sharp at any size. Screen readers hear the name once.
 * `header` is a touch smaller on phones. Its size is an option, not a class,
 * so it can't clash with the default (see lib/cn.ts).
 */
export function Wordmark({
  className,
  tone = "dark",
  size = "default",
}: {
  className?: string;
  tone?: "dark" | "light";
  size?: "default" | "header";
}) {
  return (
    <span
      role="img"
      aria-label="LendLoop"
      className={cn(
        "inline-flex items-baseline leading-none font-extrabold tracking-[-0.045em] select-none",
        size === "header" ? "text-[1.45rem] sm:text-[1.6rem]" : "text-[1.6rem]",
        tone === "dark" ? "text-navy-900" : "text-white",
        className,
      )}
    >
      <span aria-hidden>LendL</span>
      <Image src={loop} alt="" aria-hidden sizes="64px" className="mx-[0.03em] h-[0.6em] w-auto translate-y-[0.035em] self-baseline" />
      <span aria-hidden>p</span>
    </span>
  );
}
