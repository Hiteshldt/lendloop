"use client";

import { ErrorScreen } from "@/components/app/error-screen";

/** The public pages (home, sign-in, sign-up). */
export default function PublicError({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <main className="flex min-h-dvh items-center justify-center">
      <ErrorScreen error={error} retry={retry} />
    </main>
  );
}
