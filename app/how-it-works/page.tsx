import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BellRing, CalendarCheck, ShieldCheck } from "lucide-react";
import { CATEGORY_ART } from "@/components/brand/art";
import { HelpAssistant } from "@/components/help/help-assistant";
import { SiteFooter } from "@/components/landing/site-footer";
import { SiteHeader } from "@/components/landing/site-header";
import { ButtonLink } from "@/components/ui/button";
import { Reveal } from "@/components/ui/reveal";
import neighborhoodMap from "@/public/art/scenes/neighborhood-map.webp";
import stepAsk from "@/public/art/steps/ask.webp";
import stepFind from "@/public/art/steps/find.webp";
import stepReturn from "@/public/art/steps/return.webp";
import trustOwners from "@/public/art/trust/owners.webp";
import trustPrivate from "@/public/art/trust/private.webp";
import trustReminders from "@/public/art/trust/reminders.webp";
import trustTrusted from "@/public/art/trust/trusted.webp";

export const metadata = { title: "How it works" };

const STEPS = [
  { art: stepFind, title: "Find it nearby", body: "Search or pick a category, then check which dates are free." },
  { art: stepAsk, title: "Ask the owner", body: "Send your dates and a short note. Nothing is booked until they say yes." },
  { art: stepReturn, title: "Use it, bring it back", body: "You both get an email at each step, and a reminder if it runs late." },
];

const SAFEGUARDS = [
  { art: trustOwners, title: "Owners decide", body: "Every loan needs the owner's yes." },
  { art: trustPrivate, title: "Private by default", body: "Members see “Maya C.”, never your email." },
  { art: trustTrusted, title: "Trusted Lenders", body: "A badge for lenders our team vouches for." },
  { art: trustReminders, title: "Reminders on time", body: "An email at each step, one a day if late." },
];

const LENDER_POINTS = [
  { icon: CalendarCheck, text: "You approve every request and its dates." },
  { icon: ShieldCheck, text: "Neighbors see your first name, never your email." },
  { icon: BellRing, text: "We send the reminders, so you never chase." },
];

/** The short explanation that used to sit on the home page, so the home page can be about the tools. */
export default function HowItWorksPage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />

      <main className="page flex-1 space-y-10 pt-8 pb-14 sm:space-y-12 sm:pt-12">
        <section aria-labelledby="how-heading">
          <div className="mb-6 max-w-2xl">
            <h1 id="how-heading" className="text-[1.75rem] leading-tight sm:text-[2.25rem]">
              How LendLoop works
            </h1>
            <p className="mt-2 text-ink-muted sm:text-[1.05rem]">
              Borrow tools from neighbors for free, and lend yours while they gather dust. Three steps, and the owner says yes to every
              loan.
            </p>
          </div>
          <ol className="grid gap-4 sm:grid-cols-3 sm:gap-5">
            {STEPS.map((step, i) => (
              <li key={step.title}>
                <Reveal delay={i * 0.08} className="h-full overflow-hidden rounded-2xl bg-surface shadow-[0_1px_2px_rgb(23_23_56/0.05)] ring-1 ring-line">
                  <Image src={step.art} alt="" sizes="(min-width: 640px) 33vw, 100vw" className="aspect-[3/2] w-full bg-peach object-cover" />
                  <div className="flex gap-3 p-4">
                    <span className="grid size-7 shrink-0 place-items-center rounded-full bg-navy-900 text-sm font-bold text-white">{i + 1}</span>
                    <div>
                      <h2 className="text-base">{step.title}</h2>
                      <p className="mt-0.5 text-sm text-ink-muted">{step.body}</p>
                    </div>
                  </div>
                </Reveal>
              </li>
            ))}
          </ol>
        </section>

        {/* The safety icons sit straight on the peach their pictures were drawn on. */}
        <section aria-labelledby="safety-heading">
          <h2 id="safety-heading" className="mb-3 text-[1.25rem] sm:text-[1.375rem]">
            Safe by design
          </h2>
          <Reveal className="rounded-3xl bg-peach">
            <ul className="grid divide-y divide-peach-line sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
              {SAFEGUARDS.map((item) => (
                <li key={item.title} className="flex items-center gap-4 px-5 py-4 sm:py-5 lg:px-6">
                  <Image
                    src={item.art}
                    alt=""
                    sizes="64px"
                    className="size-14 shrink-0 object-contain drop-shadow-[0_6px_6px_rgb(120_60_20/0.12)] sm:size-16"
                  />
                  <div>
                    <p className="font-semibold">{item.title}</p>
                    <p className="text-sm text-navy-800/75">{item.body}</p>
                  </div>
                </li>
              ))}
            </ul>
          </Reveal>
        </section>

        <Reveal>
          <section aria-labelledby="lend-heading" className="relative isolate overflow-hidden rounded-3xl bg-clay">
            {/* A soft light behind the map, so the clay board looks lit from above. */}
            <div aria-hidden className="absolute top-1/2 -right-32 -z-10 size-[38rem] -translate-y-1/2 rounded-full bg-white/55 blur-3xl" />
            <div className="grid items-center md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
              <div className="p-6 sm:p-10 lg:py-12 lg:pl-12">
                <p className="text-sm font-semibold text-brand-700">For lenders</p>
                <h2 id="lend-heading" className="mt-1 text-[1.5rem] leading-tight sm:text-[1.875rem]">
                  Got a ladder gathering dust?
                </h2>
                <p className="mt-2 max-w-md text-ink-muted">List it in a minute. Neighbors ask for dates, and you say yes or no.</p>
                <ul className="mt-5 space-y-2.5">
                  {LENDER_POINTS.map(({ icon: Icon, text }) => (
                    <li key={text} className="flex items-center gap-3 text-[0.95rem]">
                      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-white text-brand-700 shadow-[0_2px_0_rgb(52_35_166/0.12)]">
                        <Icon aria-hidden className="size-4" />
                      </span>
                      {text}
                    </li>
                  ))}
                </ul>
                <div className="mt-6 flex flex-wrap items-center gap-4">
                  <ButtonLink href="/listings/new">List a tool</ButtonLink>
                  <Link href="/browse" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:underline">
                    Or browse what neighbors lend <ArrowRight aria-hidden className="size-4" />
                  </Link>
                </div>
              </div>
              {/* The map is cut out of its background, so it sits straight on the banner, with a drill and a tent beside it. */}
              <div className="relative px-6 pb-8 sm:px-10 md:py-8 md:pr-8 md:pl-0">
                <Image
                  src={neighborhoodMap}
                  alt="A clay map of a few streets, with pins on the houses that lend a drill, a ladder, a tent and a mixer"
                  sizes="(min-width: 768px) 45vw, 100vw"
                  className="relative mx-auto w-full max-w-[36rem] drop-shadow-[0_22px_24px_rgb(23_23_56/0.2)] motion-safe:animate-float"
                />
                <Image
                  src={CATEGORY_ART.power_tools}
                  alt=""
                  sizes="96px"
                  className="absolute top-4 left-2 hidden w-20 -rotate-12 drop-shadow-[0_12px_10px_rgb(23_23_56/0.18)] motion-safe:animate-float motion-safe:[animation-delay:-2.5s] md:block lg:-left-4 lg:w-24"
                />
                <Image
                  src={CATEGORY_ART.camping}
                  alt=""
                  sizes="96px"
                  className="absolute bottom-6 left-0 hidden w-20 rotate-6 drop-shadow-[0_12px_10px_rgb(23_23_56/0.18)] motion-safe:animate-float motion-safe:[animation-delay:-5s] lg:block lg:-left-10 lg:w-24"
                />
              </div>
            </div>
          </section>
        </Reveal>
      </main>

      <div className="page py-6 sm:py-0">
        <HelpAssistant />
      </div>
      <SiteFooter />
    </div>
  );
}
