import Link from "next/link";
import { Wordmark } from "@/components/brand/logo";
import { CATEGORIES, CATEGORY_LABELS } from "@/convex/lib/domain";

const COLUMNS = [
  {
    title: "Borrow",
    links: [
      { href: "/browse", label: "All tools" },
      ...CATEGORIES.slice(0, 4).map((c) => ({ href: `/browse?category=${c}`, label: CATEGORY_LABELS[c] })),
    ],
  },
  {
    title: "More categories",
    links: CATEGORIES.slice(4).map((c) => ({ href: `/browse?category=${c}`, label: CATEGORY_LABELS[c] })),
  },
  {
    title: "Lend",
    links: [
      { href: "/listings/new", label: "List a tool" },
      { href: "/listings", label: "My listings" },
      { href: "/incoming", label: "Requests for my tools" },
    ],
  },
  {
    title: "Account",
    links: [
      { href: "/sign-in", label: "Sign in" },
      { href: "/sign-up", label: "Create an account" },
      { href: "/requests", label: "My requests" },
    ],
  },
];

/** Marketplace-style footer: every link goes somewhere real. */
export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-line bg-surface">
      <div className="page grid gap-10 py-10 md:grid-cols-[1.4fr_repeat(4,1fr)]">
        <div>
          <Wordmark />
          <p className="mt-3 max-w-xs text-sm text-ink-muted">
            Borrow tools from neighbors and lend the ones you rarely use. Free, and every loan is approved by the owner.
          </p>
        </div>
        {COLUMNS.map((column) => (
          <nav key={column.title} aria-label={column.title}>
            <p className="text-sm font-bold">{column.title}</p>
            <ul className="mt-3 space-y-2 text-sm text-ink-muted">
              {column.links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="hover:text-ink hover:underline">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-line">
        <p className="page py-4 text-xs text-ink-muted">
          © 2026 LendLoop · An independent demo project · Built with Next.js, Clerk, Convex and n8n
        </p>
      </div>
    </footer>
  );
}
