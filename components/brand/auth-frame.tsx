import Link from "next/link";
import type { ReactNode } from "react";
import { Wordmark } from "@/components/brand/logo";
import { WaveLines } from "@/components/landing/wave-lines";

/** Navy frame shared by the sign-in and sign-up pages. */
export function AuthFrame({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="relative isolate flex min-h-dvh flex-col overflow-hidden bg-navy-900 text-white">
      <WaveLines className="-z-10" />
      <header className="mx-auto w-full max-w-6xl px-4 py-4 sm:px-6">
        <Link href="/" aria-label="LendLoop home" className="on-dark inline-block">
          <Wordmark tone="light" />
        </Link>
      </header>
      <main className="flex flex-1 flex-col items-center justify-center gap-6 px-4 pt-4 pb-16">
        <h1 className="text-center text-[2.2rem] leading-tight font-light">{title}</h1>
        {children}
      </main>
    </div>
  );
}
