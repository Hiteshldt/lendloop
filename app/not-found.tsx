import Image from "next/image";
import Link from "next/link";
import { Wordmark } from "@/components/brand/logo";
import { ButtonLink } from "@/components/ui/button";
import signpost from "@/public/art/scenes/signpost.webp";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-5 px-4 py-10 text-center">
      <Link href="/" aria-label="LendLoop home">
        <Wordmark />
      </Link>
      <Image
        src={signpost}
        alt=""
        sizes="240px"
        className="h-48 w-auto drop-shadow-[0_14px_16px_rgb(23_23_56/0.14)] motion-safe:animate-float sm:h-60"
      />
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
