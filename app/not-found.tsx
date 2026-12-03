import Link from "next/link";
import { Wordmark } from "@/components/brand/logo";
import { ButtonLink } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 px-4 text-center">
      <Link href="/" aria-label="LendLoop home">
        <Wordmark />
      </Link>
      <div>
        <h1 className="text-3xl font-semibold">We couldn&apos;t find that page</h1>
        <p className="mt-2 text-ink-muted">The link may be old, or the page may have moved.</p>
      </div>
      <ButtonLink href="/">Back to LendLoop</ButtonLink>
    </main>
  );
}
