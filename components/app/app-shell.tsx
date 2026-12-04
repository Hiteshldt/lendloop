"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useQuery } from "convex/react";
import { UserButton } from "@clerk/nextjs";
import { Suspense, type ReactNode } from "react";
import { Handshake, Inbox, Package, Search, ShieldCheck, type LucideIcon } from "lucide-react";
import { api } from "@/convex/_generated/api";
import { Wordmark } from "@/components/brand/logo";
import { HelpAssistant } from "@/components/help/help-assistant";
import { SiteFooter } from "@/components/landing/site-footer";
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
        className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] shadow-[0_-6px_20px_-12px_rgb(23_23_56/0.25)] sm:hidden"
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
                    "relative flex h-16 flex-col items-center justify-center gap-1 text-[0.72rem] font-semibold",
                    active ? "text-brand-700" : "text-ink-muted",
                  )}
                >
                  {active && <span aria-hidden className="absolute inset-x-4 top-0 h-[3px] rounded-b bg-brand-700" />}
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
      <ul className="flex gap-1">
        {links.map((link) => {
          const active = isActive(link);
          return (
            <li key={link.href}>
              <Link
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative inline-flex h-16 items-center gap-2 px-3 text-[0.95rem] font-semibold whitespace-nowrap transition-colors",
                  "after:absolute after:inset-x-3 after:bottom-0 after:h-[3px] after:rounded-t after:bg-brand-700 after:transition-opacity",
                  active ? "text-ink after:opacity-100" : "text-ink-muted after:opacity-0 hover:text-ink",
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
        <header className="sticky top-0 z-30 border-b border-line bg-surface/95 backdrop-blur">
          <div className="page flex h-14 items-center gap-6 sm:h-16">
            <Link href="/" aria-label="LendLoop home" className="shrink-0">
              <Wordmark className="text-[1.45rem] sm:text-[1.6rem]" />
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
        <main id="main" className="page flex-1 pt-6 pb-12 sm:pt-8 sm:pb-16">
          {children}
        </main>
        <div className="page pb-6 sm:pb-0">
          <HelpAssistant aboveTabBar />
        </div>
        <SiteFooter members className="pb-[calc(4rem+env(safe-area-inset-bottom))] sm:pb-0" />
      </div>
    </AccountProvider>
  );
}
