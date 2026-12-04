"use client";

import { ErrorScreen } from "@/components/app/error-screen";

/** Member pages: the header and footer stay, only the page area shows the error. */
export default function MemberError({ error, retry }: { error: unknown; retry: () => void }) {
  return <ErrorScreen error={error} retry={retry} />;
}
