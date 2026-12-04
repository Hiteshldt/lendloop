import Link from "next/link";
import { SearchX } from "lucide-react";
import { Wordmark } from "@/components/brand/logo";
import { ButtonLink } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-5 px-4 py-10 text-center">
      <Link href="/" aria-label="LendLoop home">
        <Wordmark />
      </Link>
      <span aria-hidden className="grid size-16 place-items-center rounded-full bg-brand-50 text-brand-700">
        <SearchX strokeWidth={1.75} className="size-7" />
      </span>
      <div>
        <h1 className="text-[1.5rem]">This path doesn&apos;t lead anywhere</h1>
        <p className="mt-2 text-ink-muted">The link may be old, or the page may have moved.</p>
      </div>
      <div className="flex flex-wrap justify-center gap-3">
        <ButtonLink href="/">Back to LendLoop</ButtonLink>
        <ButtonLink href="/browse" variant="secondary">
          Browse tools
        </ButtonLink>
      </div>
    </main>
  );
}
