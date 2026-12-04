import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { Check } from "lucide-react";
import { heroArt } from "@/components/brand/hero-art";
import { Wordmark } from "@/components/brand/logo";

const POINTS = ["Borrow tools from people nearby", "Owners approve every loan", "Your email stays private"];

/** Split layout shared by sign-in and sign-up: the clay neighborhood on wide screens, the form on the right. */
export async function AuthFrame({ title, children }: { title: string; children: ReactNode }) {
  const { image, sky } = await heroArt();
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1fr]">
      <aside className="relative hidden flex-col overflow-hidden lg:flex" style={{ backgroundColor: sky }}>
        <div className="p-10 xl:p-12">
          <Link href="/" aria-label="LendLoop home" className="inline-block">
            <Wordmark />
          </Link>
          <p className="mt-12 max-w-md text-[2rem] leading-tight font-bold tracking-[-0.02em]">
            Borrow what you need.
            <br />
            Lend what you don&apos;t.
          </p>
          <ul className="mt-5 space-y-2">
            {POINTS.map((point) => (
              <li key={point} className="flex items-center gap-2">
                <Check aria-hidden className="size-4 text-brand-800" />
                {point}
              </li>
            ))}
          </ul>
        </div>
        <Image
          src={image}
          alt=""
          preload
          sizes="50vw"
          className="mt-auto w-full [mask-image:linear-gradient(to_bottom,transparent,#000_15%)]"
        />
      </aside>
      <main className="flex flex-col items-center justify-center gap-6 bg-canvas px-4 py-10">
        <Link href="/" aria-label="LendLoop home" className="lg:hidden">
          <Wordmark />
        </Link>
        <h1 className="text-center text-[1.5rem] leading-tight">{title}</h1>
        {children}
      </main>
    </div>
  );
}
