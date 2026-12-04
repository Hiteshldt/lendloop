import Link from "next/link";
import { Wordmark } from "@/components/brand/logo";
import { CATEGORIES, CATEGORY_LABELS } from "@/convex/lib/domain";
import { cn } from "@/lib/cn";

const category = (c: (typeof CATEGORIES)[number]) => ({ href: `/browse?category=${c}`, label: CATEGORY_LABELS[c] });

function columns(members: boolean) {
  return [
    { title: "Borrow", links: [{ href: "/browse", label: "All tools" }, ...CATEGORIES.slice(0, 4).map(category)] },
    { title: "More categories", links: CATEGORIES.slice(4).map(category) },
    {
      title: "Lend",
      links: [
        { href: "/listings/new", label: "List a tool" },
        { href: "/listings", label: "My listings" },
        { href: "/incoming", label: "Requests for my tools" },
      ],
    },
    {
      title: members ? "Your account" : "Account",
      links: members
        ? [
            { href: "/requests", label: "My requests" },
            { href: "/#how-it-works", label: "How it works" },
          ]
        : [
            { href: "/sign-in", label: "Sign in" },
            { href: "/sign-up", label: "Create an account" },
            { href: "/#how-it-works", label: "How it works" },
          ],
    },
  ];
}

/** Marketplace-style footer on every page: every link goes somewhere real. */
export function SiteFooter({ members = false, className }: { members?: boolean; className?: string }) {
  return (
    <footer className={cn("mt-auto bg-navy-900 text-white", className)}>
      <div className="page grid gap-8 py-10 sm:grid-cols-2 lg:grid-cols-[1.5fr_repeat(4,1fr)]">
        <div className="sm:col-span-2 lg:col-span-1">
          <Link href="/" aria-label="LendLoop home" className="on-dark inline-block">
            <Wordmark tone="light" />
          </Link>
          <p className="mt-3 max-w-xs text-sm text-white/70">
            Borrow tools from neighbors and lend the ones you rarely use. Free, and the owner approves every loan.
          </p>
        </div>
        {columns(members).map((column) => (
          <nav key={column.title} aria-label={column.title}>
            <p className="text-sm font-semibold">{column.title}</p>
            <ul className="mt-3 space-y-2 text-sm text-white/70">
              {column.links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="on-dark hover:text-white hover:underline">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-white/10">
        {/* Room on the right (and below on phones) for the floating Help button. */}
        <div className="page pt-4 pb-20 text-xs text-white/60 sm:pb-4">
          <div className="flex flex-col gap-1 sm:mr-36 sm:flex-row sm:justify-between sm:gap-4">
            <p>© 2026 LendLoop · An independent demo project · Built with Next.js, Clerk, Convex and n8n</p>
            <p>Be kind, return things on time, and report anything unsafe.</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
