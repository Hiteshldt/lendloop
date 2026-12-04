import Link from "next/link";
import { Wordmark } from "@/components/brand/logo";
import { HeaderAuthAction } from "./auth-actions";

const NAV = [
  { href: "/browse", label: "Browse tools" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/listings/new", label: "Lend a tool" },
];

/** The header of the public pages (home and How it works). */
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-surface/95 backdrop-blur">
      <div className="page flex h-16 items-center gap-6">
        <Link href="/" aria-label="LendLoop home" className="shrink-0">
          <Wordmark className="text-[1.45rem] sm:text-[1.6rem]" />
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {NAV.map((item) => (
            <Link key={item.href} href={item.href} className="rounded-lg px-3 py-2 text-[0.95rem] font-semibold text-ink hover:bg-sunken">
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto shrink-0">
          <HeaderAuthAction />
        </div>
      </div>
    </header>
  );
}
