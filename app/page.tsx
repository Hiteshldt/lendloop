import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  BellRing,
  CalendarCheck,
  ChevronDown,
  Lock,
  MessageSquareText,
  Repeat,
  Search,
  ShieldCheck,
  UserCheck,
  type LucideIcon,
} from "lucide-react";
import { heroArt } from "@/components/brand/hero-art";
import { Wordmark } from "@/components/brand/logo";
import { HelpAssistant } from "@/components/help/help-assistant";
import { HeaderAuthAction } from "@/components/landing/auth-actions";
import { CategoryTiles, NewestTools } from "@/components/landing/landing-explorer";
import { SeasonSnow } from "@/components/landing/season-snow";
import { SiteFooter } from "@/components/landing/site-footer";
import { ButtonLink, buttonClasses } from "@/components/ui/button";
import { CATEGORIES, CATEGORY_LABELS } from "@/convex/lib/domain";

const STEPS: { icon: LucideIcon; title: string; body: string }[] = [
  { icon: Search, title: "Find it nearby", body: "Search or pick a category, then check which dates are free." },
  { icon: MessageSquareText, title: "Ask the owner", body: "Send your dates and a short note. Nothing is booked until they say yes." },
  { icon: Repeat, title: "Use it, bring it back", body: "You both get an email at each step, and a reminder if it runs late." },
];

const SAFEGUARDS: { icon: LucideIcon; title: string; body: string }[] = [
  { icon: UserCheck, title: "Owners decide", body: "Every loan needs the owner's yes." },
  { icon: Lock, title: "Private by default", body: "Members see “Maya C.”, never your email." },
  { icon: BadgeCheck, title: "Trusted Lenders", body: "A badge for lenders our team vouches for." },
  { icon: BellRing, title: "Reminders on time", body: "An email at each step, one a day if late." },
];

const LENDER_POINTS = [
  { icon: CalendarCheck, text: "You approve every request and its dates." },
  { icon: ShieldCheck, text: "Neighbors see your first name, never your email." },
  { icon: BellRing, text: "We send the reminders, so you never chase." },
];

const NAV = [
  { href: "/browse", label: "Browse tools" },
  { href: "#how-it-works", label: "How it works" },
  { href: "/listings/new", label: "Lend a tool" },
];

function SearchField({ id, className }: { id: string; className?: string }) {
  return (
    // A plain GET form: it works before JavaScript loads and lands on Browse (sign-in first).
    <form action="/browse" role="search" className={className}>
      <div
        className={
          "flex h-14 items-center gap-1 rounded-full bg-white p-1.5 pl-5 text-ink ring-1 ring-navy-900/10 " +
          "shadow-[0_12px_32px_-14px_rgb(23_23_56/0.45)] focus-within:ring-2 focus-within:ring-brand-500"
        }
      >
        <Search aria-hidden className="size-5 shrink-0 text-brand-700" />
        <label htmlFor={id} className="sr-only">
          Search tools
        </label>
        <input
          id={id}
          name="q"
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

function SectionTitle({
  id,
  title,
  subtitle,
  link,
}: {
  id: string;
  title: string;
  subtitle?: string;
  link?: { href: string; label: string };
}) {
  return (
    <div className="mb-3 flex items-end justify-between gap-4">
      <div>
        <h2 id={id} className="text-[1.125rem] sm:text-[1.25rem]">
          {title}
        </h2>
        {subtitle && <p className="text-[0.85rem] text-ink-muted">{subtitle}</p>}
      </div>
      {link && (
        <Link href={link.href} className="shrink-0 text-sm font-semibold text-brand-700 underline-offset-2 hover:underline">
          {link.label}
        </Link>
      )}
    </div>
  );
}

export default async function LandingPage() {
  const { image, sky, winter } = await heroArt();

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-30 border-b border-line bg-surface/95 backdrop-blur">
        <div className="page flex h-16 items-center gap-6">
          <Link href="/" aria-label="LendLoop home" className="shrink-0">
            <Wordmark className="text-[1.45rem] sm:text-[1.6rem]" />
          </Link>
          <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-lg px-3 py-2 text-[0.95rem] font-semibold text-ink hover:bg-sunken"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto shrink-0">
            <HeaderAuthAction />
          </div>
        </div>
      </header>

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

        <div className="page space-y-10 pt-6 sm:space-y-12">
          <section aria-labelledby="categories-heading">
            <SectionTitle id="categories-heading" title="Browse by category" link={{ href: "/browse", label: "See all tools" }} />
            <CategoryTiles />
          </section>

          <section aria-labelledby="newest-heading">
            <SectionTitle
              id="newest-heading"
              title="Recently listed"
              subtitle="Members also see each tool's photos, free dates and pickup area."
              link={{ href: "/browse", label: "See all tools" }}
            />
            <NewestTools />
          </section>

          {/* Three steps joined by a line, then the safeguards in one row: icons only, no pictures to wade through. */}
          <section id="how-it-works" aria-labelledby="how-heading" className="scroll-mt-20">
            <SectionTitle id="how-heading" title="How it works" />
            <div className="card overflow-hidden">
              <ol className="relative grid gap-6 px-5 py-6 sm:grid-cols-3 sm:gap-4 sm:px-6">
                <span aria-hidden className="absolute top-[2.75rem] right-[16.6%] left-[16.6%] hidden h-px bg-line sm:block" />
                {STEPS.map(({ icon: Icon, title, body }, i) => (
                  <li key={title} className="relative flex gap-4 sm:flex-col sm:items-center sm:gap-3 sm:text-center">
                    <span className="grid size-11 shrink-0 place-items-center rounded-full bg-brand-700 text-white ring-4 ring-surface">
                      <Icon aria-hidden className="size-5" />
                    </span>
                    <div>
                      <h3 className="text-base">
                        <span className="sr-only">Step {i + 1}: </span>
                        {title}
                      </h3>
                      <p className="mt-0.5 max-w-xs text-sm text-ink-muted">{body}</p>
                    </div>
                  </li>
                ))}
              </ol>
              <div className="border-t border-line bg-sunken/60">
                <h3 className="sr-only">Safe by design</h3>
                <ul className="grid gap-px sm:grid-cols-2 lg:grid-cols-4">
                  {SAFEGUARDS.map(({ icon: Icon, title, body }) => (
                    <li key={title} className="flex items-start gap-3 px-5 py-4">
                      <Icon aria-hidden className="mt-0.5 size-5 shrink-0 text-brand-700" />
                      <div>
                        <p className="text-[0.92rem] font-semibold">{title}</p>
                        <p className="text-[0.85rem] text-ink-muted">{body}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>

          <section
            aria-labelledby="lend-heading"
            className="card flex flex-col gap-6 border-brand-200 bg-brand-50 p-6 sm:p-8 lg:flex-row lg:items-center lg:justify-between lg:gap-10"
          >
            <div className="max-w-xl">
              <p className="text-sm font-semibold text-brand-700">For lenders</p>
              <h2 id="lend-heading" className="mt-1 text-[1.375rem] leading-tight sm:text-[1.625rem]">
                Got a ladder gathering dust?
              </h2>
              <p className="mt-1.5 text-ink-muted">List it in a minute. Neighbors ask for dates, and you say yes or no.</p>
            </div>
            <ul className="space-y-2 lg:flex-1">
              {LENDER_POINTS.map(({ icon: Icon, text }) => (
                <li key={text} className="flex items-center gap-2.5 text-[0.92rem]">
                  <Icon aria-hidden className="size-4.5 shrink-0 text-brand-700" />
                  {text}
                </li>
              ))}
            </ul>
            <div className="flex shrink-0 flex-wrap items-center gap-4">
              <ButtonLink href="/listings/new">List a tool</ButtonLink>
              <Link href="/sign-up" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:underline">
                Create a free account <ArrowRight aria-hidden className="size-4" />
              </Link>
            </div>
          </section>
        </div>
      </main>

      <SiteFooter />
      <HelpAssistant />
    </div>
  );
}
