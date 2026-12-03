import Link from "next/link";
import { BellRing, CalendarRange, EyeOff, Handshake, PackageCheck } from "lucide-react";
import { Wordmark } from "@/components/brand/logo";
import { HeaderAuthAction, PrimaryAuthAction } from "@/components/landing/auth-actions";
import { PublicToolList } from "@/components/landing/public-tool-list";
import { buttonClasses } from "@/components/ui/button";

const steps = [
  {
    icon: CalendarRange,
    title: "Ask for the days you need",
    body: "Pick a pickup and return date. You'll see straight away if someone already has it booked.",
  },
  {
    icon: Handshake,
    title: "The owner says yes or no",
    body: "Lenders decide who borrows their things. Both of you get an email either way.",
  },
  {
    icon: PackageCheck,
    title: "Collect it, use it, bring it back",
    body: "The owner marks it returned. If it's late, LendLoop sends one friendly reminder a day.",
  },
];

export default function LandingPage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-5 sm:px-6">
        <Link href="/" aria-label="LendLoop home">
          <Wordmark />
        </Link>
        <HeaderAuthAction />
      </header>

      <main className="flex-1">
        <section className="mx-auto grid max-w-6xl gap-12 px-4 pt-10 pb-16 sm:px-6 lg:grid-cols-[1.15fr_1fr] lg:items-center lg:pt-16">
          <div>
            <p className="text-sm font-semibold tracking-wide text-forest-700">A tool library for your street</p>
            <h1 className="mt-3 text-[2.4rem] leading-[1.08] font-semibold sm:text-5xl">
              Borrow what you need. Lend what you don&apos;t.
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-ink-muted">
              Most drills are used for a few minutes a year. LendLoop helps neighbours share the drills, ladders and
              tents that spend the rest of it in a cupboard, with clear dates and fair reminders.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <PrimaryAuthAction />
              <a href="#available" className={buttonClasses("secondary")}>
                See what&apos;s available
              </a>
            </div>
          </div>

          <ol aria-label="How borrowing works" className="rounded-2xl border border-line bg-surface p-6 sm:p-8">
            {steps.map(({ icon: Icon, title, body }, index) => (
              <li key={title} className="relative flex gap-4 pb-7 last:pb-0">
                {index < steps.length - 1 && (
                  <span aria-hidden className="absolute top-11 bottom-1 left-[1.15rem] w-px bg-line" />
                )}
                <span className="grid size-[2.3rem] shrink-0 place-items-center rounded-full bg-forest-50 text-forest-700">
                  <Icon aria-hidden className="size-[1.15rem]" />
                </span>
                <div>
                  <p className="font-semibold">
                    <span className="sr-only">Step {index + 1}: </span>
                    {title}
                  </p>
                  <p className="mt-1 text-[0.95rem] leading-relaxed text-ink-muted">{body}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section id="available" aria-labelledby="available-heading" className="border-y border-line bg-sunken/50">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
            <div className="mb-6 max-w-2xl">
              <h2 id="available-heading" className="text-3xl font-semibold">
                On the shelf right now
              </h2>
              <p className="mt-2 text-ink-muted">A live list of what members are lending. Sign in to see details and book dates.</p>
            </div>
            <PublicToolList />
          </div>
        </section>

        <section className="mx-auto grid max-w-6xl gap-8 px-4 py-14 sm:px-6 md:grid-cols-2">
          <div className="flex gap-4">
            <EyeOff aria-hidden className="mt-1 size-5 shrink-0 text-forest-700" />
            <div>
              <h2 className="text-xl font-semibold">Only what&apos;s needed is shared</h2>
              <p className="mt-1.5 leading-relaxed text-ink-muted">
                Other members see your first name and last initial. Your email address is only used to send you updates
                about your own loans and is never shown to anyone.
              </p>
            </div>
          </div>
          <div className="flex gap-4">
            <BellRing aria-hidden className="mt-1 size-5 shrink-0 text-forest-700" />
            <div>
              <h2 className="text-xl font-semibold">Reminders, not nagging</h2>
              <p className="mt-1.5 leading-relaxed text-ink-muted">
                If something is late, the borrower gets one reminder a day until it&apos;s back. Lenders don&apos;t have
                to chase anyone.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 text-sm text-ink-muted sm:flex-row sm:justify-between sm:px-6">
          <span>LendLoop is an independent demonstration project.</span>
          <span>Built with Next.js, Clerk, Convex and n8n.</span>
        </div>
      </footer>
    </div>
  );
}
