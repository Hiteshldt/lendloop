"use client";

import { RedirectToSignIn, useAuth } from "@clerk/nextjs";
import { useConvexAuth, useMutation } from "convex/react";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { CircleAlert } from "lucide-react";
import { api } from "@/convex/_generated/api";
import { errorMessage } from "@/lib/errors";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/states";

const AccountReady = createContext(false);

/** True once Convex has accepted the session and the member's profile exists. */
export function useAccountReady(): boolean {
  return useContext(AccountReady);
}

/**
 * Makes sure the member's LendLoop profile exists before any member query
 * runs. Pages always render, so their headings are part of the static shell
 * and appear instantly; data views wait on `useAccountReady` (via
 * useMemberQuery) and show their own skeletons meanwhile.
 */
export function AccountProvider({
  children,
  requireSignIn = true,
}: {
  children: ReactNode;
  /** The home page shows members' data when someone is signed in, and stays open to visitors. */
  requireSignIn?: boolean;
}) {
  const { isLoaded, isSignedIn } = useAuth();
  const { isAuthenticated } = useConvexAuth();
  const ensureCurrent = useMutation(api.users.ensureCurrent);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!isAuthenticated) return;
    let cancelled = false;
    ensureCurrent({})
      .then(() => !cancelled && setReady(true))
      .catch((err) => !cancelled && setError(errorMessage(err, "We couldn't load your account.")));
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, ensureCurrent, attempt]);

  // A convenience, not a security boundary: Convex refuses member data to signed-out callers anyway.
  if (requireSignIn && isLoaded && !isSignedIn) return <RedirectToSignIn />;

  return (
    <AccountReady value={ready && isAuthenticated}>
      {error && (
        <Notice tone="danger" icon={CircleAlert} title="We couldn't load your account" className="mb-8">
          <p>{error}</p>
          <Button
            size="sm"
            variant="secondary"
            className="mt-3"
            onClick={() => {
              setError(null);
              setAttempt((n) => n + 1);
            }}
          >
            Try again
          </Button>
        </Notice>
      )}
      {children}
    </AccountReady>
  );
}
