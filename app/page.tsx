import Link from "next/link";
import { Wordmark } from "@/components/brand/logo";
import { HeaderAuthAction } from "@/components/landing/auth-actions";
import { LandingExplorer } from "@/components/landing/landing-explorer";

export default function LandingPage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-30 bg-navy-900 text-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4 sm:px-6">
          <Link href="/" aria-label="LendLoop home" className="on-dark">
            <Wordmark tone="light" />
          </Link>
          <nav aria-label="On this page" className="hidden flex-1 md:block">
            <ul className="flex gap-6 text-[0.93rem] font-semibold text-white/80">
              <li>
                <a href="#categories" className="on-dark hover:text-white">
                  Categories
                </a>
              </li>
              <li>
                <a href="#how-it-works" className="on-dark hover:text-white">
                  How it works
                </a>
              </li>
              <li>
                <a href="#available" className="on-dark hover:text-white">
                  Available now
                </a>
              </li>
            </ul>
          </nav>
          <div className="ml-auto">
            <HeaderAuthAction />
          </div>
        </div>
      </header>

      <main className="flex-1">
        <LandingExplorer />
      </main>

      <footer className="border-t border-line bg-canvas">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 text-sm text-ink-muted sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <Wordmark className="origin-left scale-90" />
          <p>An independent demo project · Built with Next.js, Clerk, Convex and n8n</p>
        </div>
      </footer>
    </div>
  );
}
