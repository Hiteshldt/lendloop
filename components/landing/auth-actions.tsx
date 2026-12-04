"use client";

import { useAuth } from "@clerk/nextjs";
import { ButtonLink } from "@/components/ui/button";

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
