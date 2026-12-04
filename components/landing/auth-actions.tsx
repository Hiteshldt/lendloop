"use client";

import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import { ArrowRight } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";

/** The hero's soft shadow, so its button and note sit on the sky like the search bar. */
const HERO_SHADOW = "shadow-[0_6px_16px_-8px_rgb(23_23_56/0.35)]";

/**
 * Top-right of the landing page. The signed-out buttons are the default, so
 * they're in the static HTML and visitors never see an empty corner while
 * Clerk loads; signed-in members get their shortcut once it has.
 */
export function HeaderAuthAction({ compact = false }: { compact?: boolean }) {
  const { isSignedIn } = useAuth();
  return (
    <div className="flex items-center gap-2">
      {isSignedIn ? (
        <ButtonLink href="/browse" size="sm">
          Open LendLoop
        </ButtonLink>
      ) : (
        <>
          {/* `compact`: the header's search button needs the room on small phones, and the sign-up page links to sign-in. */}
          <ButtonLink href="/sign-in" variant="ghost" size="sm" className={compact ? "max-[399px]:hidden" : undefined}>
            Sign in
          </ButtonLink>
          <ButtonLink href="/sign-up" size="sm">
            Join free
          </ButtonLink>
        </>
      )}
    </div>
  );
}

/**
 * Under the hero's search: visitors get the button to sign in (Clerk's sign-in
 * page), members a nudge to list a tool. Both are the same height, so nothing
 * moves when Clerk loads and swaps one for the other.
 */
export function HeroAuthAction() {
  const { isSignedIn } = useAuth();
  if (!isSignedIn) {
    return (
      <ButtonLink href="/sign-in" variant="secondary" size="sm" shape="pill" className={`mt-4 ${HERO_SHADOW}`}>
        Sign in to lend or borrow <ArrowRight aria-hidden className="size-4" />
      </ButtonLink>
    );
  }
  return (
    <p className={`mt-4 inline-flex h-9 items-center gap-1.5 rounded-full bg-white px-4 text-sm text-navy-800 ${HERO_SHADOW}`}>
      Got something to share?
      <Link
        href="/listings/new"
        className="inline-flex items-center gap-0.5 font-semibold text-brand-700 hover:text-brand-800 hover:underline"
      >
        List a tool <ArrowRight aria-hidden className="size-3.5" />
      </Link>
    </p>
  );
}
