"use client";

import { ErrorScreen } from "@/components/app/error-screen";
import "./globals.css";

/**
 * Last resort, for an error in the root layout itself (for example a provider
 * failing to start). It replaces the root layout, so it brings its own
 * <html>, <body> and styles.
 */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en">
      <body className="flex min-h-dvh items-center justify-center bg-canvas font-sans text-ink">
        <ErrorScreen error={error} retry={retry} />
      </body>
    </html>
  );
}
