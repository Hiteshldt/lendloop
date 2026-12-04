import Image from "next/image";
import { cn } from "@/lib/cn";
import mark from "@/public/art/brand/mark.webp";
import wordmark from "@/public/art/brand/wordmark.webp";

/** The clay loop on a light tile, so it stands out on navy as well as on white. */
export function LogoMark({ className }: { className?: string }) {
  return <Image src={mark} alt="" className={cn("size-8 shrink-0 rounded-lg", className)} />;
}

/**
 * The clay "LendLoop" lettering for light surfaces. Its letters are navy, so
 * on navy (tone="light") the mark sits next to plain white text instead.
 */
export function Wordmark({ className, tone = "dark" }: { className?: string; tone?: "dark" | "light" }) {
  if (tone === "dark") {
    return <Image src={wordmark} alt="LendLoop" className={cn("h-8 w-auto", className)} />;
  }
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark />
      <span className="text-[1.3rem] leading-none font-bold tracking-[-0.03em] text-white">LendLoop</span>
    </span>
  );
}
