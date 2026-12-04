"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect } from "react";
import { RefreshCw } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/button";
import { errorCode } from "@/lib/errors";
import { cn } from "@/lib/cn";
import signpost from "@/public/art/scenes/signpost.webp";

type Kind = "signedOut" | "updated" | "unknown";

/**
 * A new deploy can replace the Convex functions or JavaScript chunks that an
 * open tab still points at. Reloading picks up the new version, so those get
 * their own message instead of "something went wrong".
 */
function kindOf(error: unknown): Kind {
  if (errorCode(error) === "UNAUTHENTICATED") return "signedOut";
  const message = error instanceof Error ? `${error.name} ${error.message}` : String(error);
  if (/Could not find public function|ChunkLoadError|Loading chunk|dynamically imported module|ArgumentValidationError/i.test(message)) {
    return "updated";
  }
  return "unknown";
}

const COPY: Record<Kind, { title: string; body: string }> = {
  signedOut: { title: "Your session ended", body: "Sign in again and you'll be right back where you were." },
  updated: { title: "LendLoop was just updated", body: "Reload the page to get the newest version." },
  unknown: { title: "Something went wrong", body: "It's not you. Try again, and if it keeps happening, head back home." },
};

/**
 * Shown by the error boundaries (app/error.tsx, app/(app)/error.tsx and
 * app/global-error.tsx) so a crash in the browser never ends on a blank page.
 */
export function ErrorScreen({ error, retry, className }: { error: unknown; retry: () => void; className?: string }) {
  const kind = kindOf(error);
  const { title, body } = COPY[kind];

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div role="alert" className={cn("flex flex-col items-center gap-5 px-4 py-12 text-center", className)}>
      <Image
        src={signpost}
        alt=""
        sizes="224px"
        className="h-44 w-auto drop-shadow-[0_10px_14px_rgb(23_23_56/0.12)] motion-safe:animate-float sm:h-56"
      />
      <div className="max-w-md">
        <h1 className="text-2xl">{title}</h1>
        <p className="mt-2 text-ink-muted">{body}</p>
        {error instanceof Error && "digest" in error && typeof error.digest === "string" && (
          <p className="mt-3 text-sm text-ink-muted">Reference: {error.digest}</p>
        )}
      </div>
      <div className="flex flex-wrap justify-center gap-3">
        {kind === "signedOut" && <ButtonLink href="/sign-in">Sign in again</ButtonLink>}
        {kind === "updated" && (
          <Button onClick={() => window.location.reload()}>
            <RefreshCw aria-hidden className="size-4" />
            Reload page
          </Button>
        )}
        {kind === "unknown" && (
          <Button onClick={() => retry()}>
            <RefreshCw aria-hidden className="size-4" />
            Try again
          </Button>
        )}
        <Link href="/" className="inline-flex h-11 items-center px-3 font-semibold text-brand-700 hover:underline">
          Back to home
        </Link>
      </div>
    </div>
  );
}
