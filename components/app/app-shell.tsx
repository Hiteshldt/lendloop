"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useQuery } from "convex/react";
import { UserButton } from "@clerk/nextjs";
import { Suspense, type ReactNode } from "react";
import { api } from "@/convex/_generated/api";
import { Wordmark } from "@/components/brand/logo";
import { cn } from "@/lib/cn";
import { AccountProvider, useAccountReady } from "./account-gate";

/** Reads the current URL, so it renders inside Suspense; the fallback is the same nav without a highlight. */
function ActiveNavLinks() {
  return <NavLinks pathname={usePathname()} />;
}

function NavLinks({ pathname }: { pathname: string | null }) {
  const ready = useAccountReady();
  const me = useQuery(api.users.me, ready ? {} : "skip");
  const counts = useQuery(api.loans.navCounts, ready ? {} : "skip");

  const links = [
    { href: "/browse", label: "Browse tools", match: ["/browse", "/tools"] },
    { href: "/listings", label: "My listings", match: ["/listings"] },
    {
      href: "/requests",
      label: "My requests",
      badge: counts?.overdueBorrowed,
      badgeTone: "red" as const,
      badgeLabel: "overdue",
    },
    {
      href: "/incoming",
      label: "Incoming",
      badge: counts?.incomingPending,
      badgeTone: "amber" as const,
      badgeLabel: "waiting for you",
    },
    ...(me?.role === "admin" ? [{ href: "/admin", label: "Admin" }] : []),
  ];

  return (
    <nav aria-label="Main">
      {/* Wraps onto two rows on phones so every section stays visible. */}
      <ul className="flex flex-wrap gap-1">
        {links.map((link) => {
          const active =
            pathname !== null &&
            (link.match ?? [link.href]).some((prefix) =>
              pathname.startsWith(prefix),
            );
          return (
            <li key={link.href}>
              <Link
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex h-10 items-center gap-2 rounded-lg px-3 text-[0.93rem] font-medium whitespace-nowrap transition-colors",
                  active
                    ? "bg-forest-50 text-forest-800"
                    : "text-ink-muted hover:bg-sunken hover:text-ink",
                )}
              >
                {link.label}
                {"badge" in link && link.badge ? (
                  <span
                    className={cn(
                      "min-w-5 rounded-full px-1.5 text-center text-xs leading-5 font-semibold",
                      link.badgeTone === "red"
                        ? "bg-red-ink text-white"
                        : "bg-amber-ink text-white",
                    )}
                  >
                    {link.badge}
                    <span className="sr-only"> {link.badgeLabel}</span>
                  </span>
                ) : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <AccountProvider>
      <div className="flex min-h-dvh flex-col">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-surface focus:px-4 focus:py-2"
        >
          Skip to content
        </a>
        <header className="sticky top-0 z-30 border-b border-line bg-canvas/95 backdrop-blur supports-[backdrop-filter]:bg-canvas/85">
          <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 pt-3 pb-2 sm:flex-row sm:items-center sm:gap-6 sm:px-6 sm:py-3">
            <div className="flex items-center justify-between">
              <Link href="/browse" aria-label="LendLoop home">
                <Wordmark />
              </Link>
              <div className="sm:hidden">
                <UserButton />
              </div>
            </div>
            <div className="flex-1">
              <Suspense fallback={<NavLinks pathname={null} />}>
                <ActiveNavLinks />
              </Suspense>
            </div>
            <div className="hidden sm:block">
              <UserButton />
            </div>
          </div>
        </header>
        <main
          id="main"
          className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10"
        >
          {children}
        </main>
        <footer className="border-t border-line">
          <div className="mx-auto max-w-6xl px-4 py-6 text-sm text-ink-muted sm:px-6">
            LendLoop is a demonstration project. Be kind, return things on time,
            and report anything unsafe.
          </div>
        </footer>
      </div>
    </AccountProvider>
  );
}
