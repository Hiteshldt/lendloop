"use client";

import Link from "next/link";
import { Search, X } from "lucide-react";
import { Suspense, useEffect, useRef, useState } from "react";
import { Wordmark } from "@/components/brand/logo";
import { cn } from "@/lib/cn";
import { HeaderAuthAction } from "./auth-actions";
import { HeaderSearch } from "./header-search";

const NAV = [
  { href: "/browse", label: "Browse tools" },
  { href: "/#how-it-works", label: "How it works" },
  { href: "/listings/new", label: "Lend a tool" },
];

/** The hero's search form, which the header watches (see `SearchField` in app/page.tsx). */
const HERO_SEARCH_ID = "hero-search";
/** The header's height: the hero's search counts as gone once it slides under it. */
const HEADER_PX = 64;

/** Fades and lifts away, or settles in; instant for people who ask for less motion. */
const SWAP = "transition-[opacity,translate,scale,visibility] duration-300 ease-out motion-reduce:transition-none";

/**
 * The home page's header. Once the hero's big search bar scrolls under it, a
 * small search bar takes the links' place in the middle, like Airbnb's, so
 * search stays one click away. Phones have no room for a bar, so they get a
 * search button that opens one under the header.
 */
export function SiteHeader() {
  const [passed, setPassed] = useState(false);
  const [phoneOpen, setPhoneOpen] = useState(false);
  const phoneButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const hero = document.getElementById(HERO_SEARCH_ID)?.closest("form");
    if (!hero) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        const gone = !entry.isIntersecting && entry.boundingClientRect.top < HEADER_PX;
        setPassed(gone);
        // Back at the hero, its own bar is in view again.
        if (!gone) setPhoneOpen(false);
      },
      { rootMargin: `-${HEADER_PX}px 0px 0px 0px` },
    );
    observer.observe(hero);
    return () => observer.disconnect();
  }, []);

  // Opening the phone bar puts the cursor in it.
  useEffect(() => {
    if (phoneOpen) document.getElementById("header-search-phone")?.focus();
  }, [phoneOpen]);

  function closePhone() {
    setPhoneOpen(false);
    phoneButton.current?.focus();
  }

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-surface/95 backdrop-blur">
      <div className="page relative flex h-16 items-center gap-6">
        <Link href="/" aria-label="LendLoop home" className="shrink-0">
          <Wordmark className="text-[1.45rem] sm:text-[1.6rem]" />
        </Link>
        <nav
          aria-label="Main"
          className={cn("hidden items-center gap-1 md:flex", SWAP, passed && "invisible -translate-y-2 opacity-0")}
        >
          {NAV.map((item) => (
            <Link key={item.href} href={item.href} className="rounded-lg px-3 py-2 text-[0.95rem] font-semibold text-ink hover:bg-sunken">
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Centred in the header, clear of the wordmark and the buttons. Hidden (not just see-through) until needed, so keyboards skip it. */}
        <div className="pointer-events-none absolute inset-y-0 left-1/2 hidden w-[min(30rem,calc(100%-26rem))] -translate-x-1/2 items-center md:flex">
          <div className={cn("pointer-events-auto w-full", SWAP, passed ? "visible" : "invisible translate-y-3 scale-95 opacity-0")}>
            <Suspense fallback={null}>
              <HeaderSearch id="header-search" />
            </Suspense>
          </div>
        </div>

        <div className="ml-auto flex shrink-0 items-center gap-2">
          {passed && (
            <button
              ref={phoneButton}
              type="button"
              aria-expanded={phoneOpen}
              aria-controls={phoneOpen ? "header-search-row" : undefined}
              onClick={() => (phoneOpen ? closePhone() : setPhoneOpen(true))}
              className="animate-fade-in grid size-10 place-items-center rounded-full border border-line bg-white text-ink shadow-[0_1px_2px_rgb(23_23_56/0.08)] md:hidden"
            >
              {phoneOpen ? <X aria-hidden className="size-4.5" /> : <Search aria-hidden className="size-4.5" />}
              <span className="sr-only">{phoneOpen ? "Close search" : "Search tools"}</span>
            </button>
          )}
          <HeaderAuthAction compact={passed} />
        </div>
      </div>

      {passed && phoneOpen && (
        <div
          id="header-search-row"
          onKeyDown={(event) => event.key === "Escape" && closePhone()}
          className="page animate-fade-in pb-3 md:hidden"
        >
          <Suspense fallback={null}>
            <HeaderSearch id="header-search-phone" phone />
          </Suspense>
        </div>
      )}
    </header>
  );
}
