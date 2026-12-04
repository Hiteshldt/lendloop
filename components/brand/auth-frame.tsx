import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { Check } from "lucide-react";
import { Wordmark } from "@/components/brand/logo";
import tent from "@/public/demo/tent.jpg";

const POINTS = ["Borrow tools from people nearby", "Owners approve every loan", "Your email stays private"];

/** Split layout shared by sign-in and sign-up: a photo panel on wide screens, the form on the right. */
export function AuthFrame({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1.1fr]">
      <aside className="relative hidden overflow-hidden bg-navy-900 text-white lg:block">
        <Image src={tent} alt="" fill sizes="45vw" placeholder="blur" priority className="object-cover opacity-55" />
        <div className="absolute inset-0 bg-gradient-to-t from-navy-950/95 via-navy-900/40 to-navy-900/20" />
        <div className="relative flex h-full flex-col justify-between p-10">
          <Link href="/" aria-label="LendLoop home" className="on-dark self-start">
            <Wordmark tone="light" />
          </Link>
          <div>
            <p className="max-w-sm text-[2rem] leading-tight font-bold">Borrow what you need. Lend what you don&apos;t.</p>
            <ul className="mt-5 space-y-2 text-white/90">
              {POINTS.map((point) => (
                <li key={point} className="flex items-center gap-2">
                  <Check aria-hidden className="size-4 text-brand-300" />
                  {point}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </aside>
      <main className="flex flex-col items-center justify-center gap-6 bg-canvas px-4 py-10">
        <Link href="/" aria-label="LendLoop home" className="lg:hidden">
          <Wordmark />
        </Link>
        <h1 className="text-center text-[1.6rem] leading-tight">{title}</h1>
        {children}
      </main>
    </div>
  );
}
