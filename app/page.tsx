import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, BellRing, CalendarCheck, ChevronDown, Search, ShieldCheck } from "lucide-react";
import { CATEGORY_ART } from "@/components/brand/art";
import { heroArt } from "@/components/brand/hero-art";
import { AccountProvider } from "@/components/app/account-gate";
import { HelpAssistant } from "@/components/help/help-assistant";
import { HandPickedRow, HomeListings } from "@/components/landing/home-listings";
import { CategoryTiles } from "@/components/landing/landing-explorer";
import { SeasonSnow } from "@/components/landing/season-snow";
import { SiteFooter } from "@/components/landing/site-footer";
import { SiteHeader } from "@/components/landing/site-header";
import { ButtonLink, buttonClasses } from "@/components/ui/button";
import { Reveal } from "@/components/ui/reveal";
import { Skeleton } from "@/components/ui/states";
import { CATEGORIES, CATEGORY_LABELS } from "@/convex/lib/domain";
import neighborhoodMap from "@/public/art/scenes/neighborhood-map.webp";
import stepAsk from "@/public/art/steps/ask.webp";
import stepFind from "@/public/art/steps/find.webp";
import stepReturn from "@/public/art/steps/return.webp";
import trustOwners from "@/public/art/trust/owners.webp";
import trustPrivate from "@/public/art/trust/private.webp";
import trustReminders from "@/public/art/trust/reminders.webp";
import trustTrusted from "@/public/art/trust/trusted.webp";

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

function SearchField({ id, className }: { id: string; className?: string }) {
  return (
    // A plain GET form opens the public results on this page.
    <form action="/#tool-results" role="search" className={className}>
      <div
        className={
          "flex h-14 items-center gap-1 rounded-full bg-white p-1.5 pl-5 text-ink ring-1 ring-navy-900/10 " +
          // A soft clay "base" under the bar, like the objects in the pictures.
          "shadow-[0_4px_0_rgb(52_35_166/0.14),0_22px_40px_-18px_rgb(23_23_56/0.55)] " +
          "focus-within:ring-2 focus-within:ring-brand-500"
        }
      >
        <Search aria-hidden className="size-5 shrink-0 text-brand-700" />
        <label htmlFor={id} className="sr-only">
          Search tools
        </label>
        <input
          id={id}
          name="q"
          maxLength={60}
          type="search"
          placeholder="Search drills, ladders…"
          className="min-w-0 flex-1 bg-transparent px-2 text-base outline-none placeholder:text-ink-muted/80"
        />
        <label htmlFor={`${id}-category`} className="sr-only">
          Category
        </label>
        <span className="relative hidden h-full items-center border-l border-line sm:flex">
          <select
            id={`${id}-category`}
            name="category"
            defaultValue=""
            className="h-full cursor-pointer appearance-none rounded-full bg-transparent pr-8 pl-4 text-[0.95rem] font-semibold text-navy-800 outline-none hover:bg-sunken focus-visible:bg-sunken"
          >
            <option value="">All categories</option>
            {CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {CATEGORY_LABELS[category]}
              </option>
            ))}
          </select>
          <ChevronDown aria-hidden className="pointer-events-none absolute right-2.5 size-4 text-ink-muted" />
        </span>
        <button type="submit" className={buttonClasses("primary", "md", "h-full rounded-full px-6")}>
          Search
        </button>
      </div>
    </form>
  );
}

function SectionTitle({ id, title, link }: { id: string; title: string; link?: { href: string; label: string } }) {
  return (
    <div className="mb-3 flex items-baseline justify-between gap-4">
      <h2 id={id} className="text-[1.25rem] leading-tight sm:text-[1.375rem]">
        {title}
      </h2>
      {link && (
        <Link href={link.href} className="text-sm font-semibold text-brand-700 hover:underline">
          {link.label}
        </Link>
      )}
    </div>
  );
}

/**
 * The home page: the street scene with search, the category tiles, one row
 * of the newest tools that scrolls sideways, how it works, a row the team
 * hand-picked, the safety points and the banner for lenders.
 */
export default async function LandingPage() {
  const { image, sky, winter } = await heroArt();

  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />

      <main className="flex-1 pb-14">
        {/*
          Hero: the tagline and search sit on plain sky, so nothing busy runs
          behind the words, and the street scene fills the rest of the first
          screen on desktops, anchored to its bottom edge: a short window trims
          sky from the top, never the neighbors or the ground, and the next
          section starts just below the fold. It never grows taller than the
          picture at full width, so tall windows don't crop its sides. Phones
          show the picture at its natural height. Its upper edge fades into the
          band's color.
        */}
        <section
          aria-labelledby="hero-heading"
          className="relative flex flex-col overflow-hidden lg:h-[calc(100svh-4rem-1px)] lg:max-h-[calc(20rem+50vw)] lg:min-h-[34rem]"
          style={{ backgroundColor: sky }}
        >
          {winter && <SeasonSnow />}
          <div className="page relative z-10 shrink-0 pt-8 pb-2 text-center sm:pt-12 sm:pb-4">
            <h1 id="hero-heading" className="text-[1.75rem] leading-[1.1] sm:text-[2.25rem] xl:text-[2.75rem]">
              Your street&apos;s shared toolshed
            </h1>
            <p className="mx-auto mt-2.5 max-w-xl text-[0.95rem] text-navy-800 sm:text-[1.05rem]">
              Borrow tools from neighbors for free. Lend yours while they gather dust.
            </p>
            <SearchField id="hero-search" className="mx-auto mt-5 max-w-xl" />
            <p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-1.5 text-sm text-navy-800 shadow-[0_6px_16px_-8px_rgb(23_23_56/0.35)]">
              Got something to share?
              <Link
                href="/listings/new"
                className="inline-flex items-center gap-0.5 font-semibold text-brand-700 hover:text-brand-800 hover:underline"
              >
                List a tool <ArrowRight aria-hidden className="size-3.5" />
              </Link>
            </p>
          </div>
          <div className="relative lg:min-h-0 lg:flex-1">
            <Image
              src={image}
              alt="Neighbors on a street passing each other a drill, a ladder, a stand mixer and a plate of cookies"
              preload
              sizes="100vw"
              className="relative block h-auto max-h-[42rem] w-full object-cover object-bottom [mask-image:linear-gradient(to_bottom,transparent,#000_14%)] lg:absolute lg:inset-0 lg:h-full lg:max-h-none"
            />
          </div>
          {/* The snowy ground settles into the page instead of ending on a hard line. */}
          <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-b from-transparent to-canvas" />
        </section>

        {/* Lets the listing rows show members their photos; visitors are never sent to sign in. */}
        <AccountProvider requireSignIn={false}>
          <div className="page space-y-10 pt-6 sm:space-y-12">
            <section aria-labelledby="categories-heading">
              <SectionTitle id="categories-heading" title="Browse by category" link={{ href: "/browse", label: "See all tools" }} />
              <CategoryTiles />
            </section>

            <div id="tool-results" className="scroll-mt-20">
              <Suspense fallback={<Skeleton className="h-72 w-full rounded-2xl" />}>
                <HomeListings />
              </Suspense>
            </div>

            <section id="how-it-works" aria-labelledby="how-heading" className="scroll-mt-20">
              <SectionTitle id="how-heading" title="How LendLoop works" />
              {/* Short cards, a small picture beside the words: stacked on phones and tablets, three across on wide screens. */}
              <ol className="grid gap-3 lg:grid-cols-3 lg:gap-5">
                {STEPS.map((step, i) => (
                  <li key={step.title}>
                    <Reveal
                      delay={i * 0.08}
                      className="flex h-full items-center gap-4 rounded-2xl bg-surface p-3 shadow-[0_1px_2px_rgb(23_23_56/0.05)] ring-1 ring-line lg:gap-3 xl:gap-4"
                    >
                      {/* The number sits on the picture's corner, leaving the words the full width. The list itself numbers them for screen readers. */}
                      <div className="relative shrink-0">
                        <Image
                          src={step.art}
                          alt=""
                          sizes="(min-width: 1536px) 144px, (min-width: 1280px) 128px, 112px"
                          className="aspect-[4/3] w-28 rounded-xl bg-peach object-cover lg:w-24 xl:w-32 2xl:w-36"
                        />
                        <span
                          aria-hidden
                          className="absolute -top-1.5 -left-1.5 grid size-6 place-items-center rounded-full bg-navy-900 text-xs font-bold text-white ring-2 ring-surface"
                        >
                          {i + 1}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-base">{step.title}</h3>
                        <p className="mt-0.5 text-sm text-ink-muted">{step.body}</p>
                      </div>
                    </Reveal>
                  </li>
                ))}
              </ol>
            </section>

            <HandPickedRow />

            {/* The safety icons sit straight on the peach their pictures were drawn on. */}
            <section aria-labelledby="safety-heading">
              <SectionTitle id="safety-heading" title="Safe by design" />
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
                <div
                  aria-hidden
                  className="absolute top-1/2 -right-32 -z-10 size-[38rem] -translate-y-1/2 rounded-full bg-white/55 blur-3xl"
                />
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
                      <Link href="/sign-up" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:underline">
                        Create a free account <ArrowRight aria-hidden className="size-4" />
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
          </div>
        </AccountProvider>
      </main>

      <HelpAssistant />
      <SiteFooter />
    </div>
  );
}
