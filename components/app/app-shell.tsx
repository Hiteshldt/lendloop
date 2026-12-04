"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useQuery } from "convex/react";
import { UserButton } from "@clerk/nextjs";
import { Suspense, type ReactNode } from "react";
import { Handshake, Inbox, Package, Search, ShieldCheck, type LucideIcon } from "lucide-react";
import { api } from "@/convex/_generated/api";
import { Wordmark } from "@/components/brand/logo";
import { cn } from "@/lib/cn";
import { AccountProvider, useAccountReady } from "./account-gate";

type Variant = "top" | "bottom";

/** Reads the current URL, so it renders inside Suspense; the fallback is the same nav without a highlight. */
function ActiveNavLinks({ variant }: { variant: Variant }) {
  return <NavLinks pathname={usePathname()} variant={variant} />;
}

/** Top navigation on larger screens; a bottom tab bar on phones, so every section is one tap away. */
function NavLinks({ pathname, variant }: { pathname: string | null; variant: Variant }) {
  const ready = useAccountReady();
  const me = useQuery(api.users.me, ready ? {} : "skip");
  const counts = useQuery(api.loans.navCounts, ready ? {} : "skip");

  const links: {
    href: string;
    label: string;
    short: string;
    icon: LucideIcon;
    match?: string[];
    badge?: number;
    badgeTone?: "red" | "amber";
    badgeLabel?: string;
  }[] = [
    { href: "/browse", label: "Browse tools", short: "Browse", icon: Search, match: ["/browse", "/tools"] },
    { href: "/listings", label: "My listings", short: "Listings", icon: Package, match: ["/listings"] },
    {
      href: "/requests",
      label: "My requests",
      short: "Requests",
      icon: Handshake,
      badge: counts?.overdueBorrowed,
      badgeTone: "red",
      badgeLabel: "overdue",
    },
    {
      href: "/incoming",
      label: "Incoming",
      short: "Incoming",
      icon: Inbox,
      badge: counts?.incomingPending,
      badgeTone: "amber",
      badgeLabel: "waiting for you",
    },
    ...(me?.role === "admin" ? [{ href: "/admin", label: "Admin", short: "Admin", icon: ShieldCheck }] : []),
  ];

  const isActive = (link: (typeof links)[number]) =>
    pathname !== null && (link.match ?? [link.href]).some((prefix) => pathname.startsWith(prefix));

  const badge = (link: (typeof links)[number], className?: string) =>
    link.badge ? (
      <span
        className={cn(
          "min-w-5 rounded-full px-1.5 text-center text-xs leading-5 font-bold",
          link.badgeTone === "red" ? "bg-red-pill text-white" : "bg-amber-pill text-ink",
          className,
        )}
      >
        {link.badge}
        <span className="sr-only"> {link.badgeLabel}</span>
      </span>
    ) : null;

  if (variant === "bottom") {
    return (
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-navy-900 pb-[env(safe-area-inset-bottom)] sm:hidden"
      >
        <ul className="flex">
          {links.map((link) => {
            const active = isActive(link);
            const Icon = link.icon;
            return (
              <li key={link.href} className="flex-1">
                <Link
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "on-dark relative flex h-16 flex-col items-center justify-center gap-1 text-[0.72rem] font-semibold",
                    active ? "text-white" : "text-white/65",
                  )}
                >
                  {active && <span aria-hidden className="absolute inset-x-4 top-0 h-[3px] bg-brand-300" />}
                  <Icon aria-hidden className="size-5" strokeWidth={1.8} />
                  {link.short}
                  {badge(link, "absolute top-1.5 left-1/2 ml-2.5 min-w-[1.1rem] text-[0.65rem] leading-[1.1rem]")}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    );
  }

  return (
    <nav aria-label="Main" className="hidden sm:block">
      <ul className="flex gap-2">
        {links.map((link) => {
          const active = isActive(link);
          return (
            <li key={link.href}>
              <Link
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "on-dark relative inline-flex h-16 items-center gap-2 px-2.5 text-[0.93rem] font-semibold whitespace-nowrap transition-colors",
                  "after:absolute after:inset-x-2.5 after:bottom-0 after:h-[3px] after:bg-brand-300 after:transition-opacity",
                  active ? "text-white after:opacity-100" : "text-white/75 after:opacity-0 hover:text-white",
                )}
              >
                {link.label}
                {badge(link)}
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
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:bg-surface focus:px-4 focus:py-2 focus:font-semibold"
        >
          Skip to content
        </a>
        <header className="sticky top-0 z-30 bg-navy-900 text-white shadow-[0_1px_0_rgb(255_255_255/0.06)]">
          <div className="mx-auto flex h-14 max-w-6xl items-center gap-8 px-4 sm:h-16 sm:px-6">
            <Link href="/browse" aria-label="LendLoop home" className="on-dark">
              <Wordmark tone="light" />
            </Link>
            <div className="min-w-0 flex-1">
              <Suspense fallback={<NavLinks pathname={null} variant="top" />}>
                <ActiveNavLinks variant="top" />
              </Suspense>
            </div>
            <UserButton />
          </div>
        </header>
        <Suspense fallback={<NavLinks pathname={null} variant="bottom" />}>
          <ActiveNavLinks variant="bottom" />
        </Suspense>
        <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 pt-7 pb-12 sm:px-6 sm:pt-12 sm:pb-16">
          {children}
        </main>
        <footer className="bg-navy-900 pb-16 text-white/75 sm:pb-0">
          <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-8 text-sm sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <Wordmark tone="light" className="scale-90 origin-left" />
            <p>Be kind, return things on time, and report anything unsafe.</p>
          </div>
        </footer>
      </div>
    </AccountProvider>
  );
}
