import Link from "next/link";
import { ArrowDown } from "lucide-react";
import { Wordmark } from "@/components/brand/logo";
import { HeaderAuthAction, PrimaryAuthAction } from "@/components/landing/auth-actions";
import { PublicToolList, ShelfCount } from "@/components/landing/public-tool-list";
import { WaveLines } from "@/components/landing/wave-lines";
import { buttonClasses } from "@/components/ui/button";

const steps = [
  {
    title: "Ask for the days you need",
    body: "Pick a pickup and return date. You'll see straight away if someone already has it booked.",
  },
  {
    title: "The owner says yes or no",
    body: "Lenders decide who borrows their things. Nothing is booked until they approve, and you're emailed either way.",
  },
  {
    title: "Collect it, use it, bring it back",
    body: "The owner marks it returned. If it's late, LendLoop sends the borrower one friendly reminder a day.",
  },
];

const principles = [
  {
    title: "Only what's needed is shared",
    body: "Other members see your first name and last initial. Your email address is only used for updates about your own loans.",
  },
  {
    title: "Lenders stay in control",
    body: "Every loan needs the owner's approval, and two bookings for the same dates can never both be approved.",
  },
  {
    title: "Reminders, not nagging",
    body: "If something is late, the borrower gets one reminder a day until it's back. Lenders don't have to chase anyone.",
  },
  {
    title: "Every change is on the record",
    body: "Each loan keeps a timeline of requests, decisions, returns and every message LendLoop sent about it.",
  },
];

export default function LandingPage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <section className="relative isolate overflow-hidden bg-navy-900 text-white">
        <WaveLines className="-z-10" />
        <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <Link href="/" aria-label="LendLoop home" className="on-dark">
            <Wordmark tone="light" />
          </Link>
          <HeaderAuthAction />
        </header>

        <div className="mx-auto grid max-w-6xl gap-14 px-4 pt-14 pb-20 sm:px-6 lg:grid-cols-[1.7fr_1fr] lg:items-center lg:pt-20 lg:pb-28">
          <div>
            <p className="eyebrow text-brand-300">A tool library for your street</p>
            <h1 className="mt-5 text-[2.8rem] leading-[1.04] font-light sm:text-[3.8rem]">
              Borrow what you need. Lend what you don&apos;t.
            </h1>
            <p className="mt-6 max-w-xl text-[1.15rem] leading-relaxed text-white/80">
              Most drills are used for a few minutes a year. LendLoop helps neighbors share the drills, ladders and tents
              that spend the rest of it in a cupboard, with clear dates and fair reminders.
            </p>
            <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-4">
              <PrimaryAuthAction />
              <a
                href="#available"
                className="on-dark inline-flex items-center gap-2 font-semibold text-white underline-offset-4 hover:underline"
              >
                See what&apos;s available
                <ArrowDown aria-hidden className="size-4" />
              </a>
            </div>
          </div>

          {/* The live shelf count, from the same public query as the list below. */}
          <div className="mx-auto flex h-[25rem] w-[19rem] flex-col items-center justify-center rounded-full bg-brand-300 px-8 text-center text-ink sm:h-[27rem] sm:w-[21rem]">
            <p className="eyebrow rounded-full bg-navy-900 px-4 py-2 text-white">On the shelf now</p>
            <div className="mt-6 font-display text-[4.5rem] leading-none font-light">
              <ShelfCount />
            </div>
            <p className="mt-2 font-display text-[1.6rem] leading-tight">tools ready to borrow</p>
            <p className="mt-3 text-[0.95rem] font-medium text-brand-700">Drills, ladders, tents and more, lent by members nearby.</p>
            <a href="#available" className={buttonClasses("primary", "md", "mt-6")}>
              Browse the shelf
            </a>
          </div>
        </div>
      </section>

      <main className="flex-1">
        <section aria-labelledby="how-heading" className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-24">
          <p className="eyebrow text-brand-700">How it works</p>
          <h2 id="how-heading" className="mt-3 text-[2.3rem] leading-tight font-light sm:text-[2.8rem]">
            Borrowing takes three steps
          </h2>
          <ol className="mt-10 grid gap-5 md:grid-cols-3">
            {steps.map((step, index) => (
              <li key={step.title} className="border border-line bg-sunken p-7 sm:p-8">
                <p className="font-display text-[1.1rem] text-brand-700">
                  <span className="sr-only">Step </span>0{index + 1}
                </p>
                <h3 className="mt-4 text-[1.6rem] leading-tight">{step.title}</h3>
                <p className="mt-3 leading-relaxed text-ink-muted">{step.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="available" aria-labelledby="available-heading" className="scroll-mt-4 border-y border-line bg-surface">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-24">
            <div className="mb-8 max-w-2xl">
              <p className="eyebrow text-brand-700">Live from the community</p>
              <h2 id="available-heading" className="mt-3 text-[2.3rem] leading-tight font-light sm:text-[2.8rem]">
                On the shelf right now
              </h2>
              <p className="mt-3 text-[1.05rem] text-ink-muted">
                A live list of what members are lending. Sign in to see details and book dates.
              </p>
            </div>
            <PublicToolList />
          </div>
        </section>

        <section aria-labelledby="lend-heading" className="bg-brand-300">
          <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-16 sm:px-6 md:flex-row md:items-center md:justify-between">
            <div className="max-w-xl">
              <h2 id="lend-heading" className="text-[2.1rem] leading-tight font-light">
                Got a ladder gathering dust?
              </h2>
              <p className="mt-2 text-[1.05rem] leading-relaxed">
                List it in a minute. You decide who borrows it and for which dates, and LendLoop keeps track of the rest.
              </p>
            </div>
            <PrimaryAuthAction variant="primary" />
          </div>
        </section>

        <section aria-labelledby="trust-heading" className="relative isolate overflow-hidden bg-navy-900 text-white">
          <WaveLines className="-z-10 opacity-60" />
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-24">
            <h2 id="trust-heading" className="max-w-3xl text-[2.3rem] leading-tight font-light sm:text-[2.8rem]">
              Built for trust between neighbors.
            </h2>
            <ul className="mt-12 grid gap-x-14 gap-y-12 md:grid-cols-2">
              {principles.map((item) => (
                <li key={item.title}>
                  <span aria-hidden className="block h-[3px] w-10 bg-brand-300" />
                  <h3 className="mt-5 text-[1.6rem] leading-tight">{item.title}</h3>
                  <p className="mt-2 max-w-md leading-relaxed text-white/80">{item.body}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>

      <footer className="bg-navy-950 text-white/75">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-10 text-sm sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <Wordmark tone="light" />
          <div className="sm:text-right">
            <p>LendLoop is an independent demonstration project.</p>
            <p>Built with Next.js, Clerk, Convex and n8n.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
