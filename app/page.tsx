import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, ChevronDown, Search } from "lucide-react";
import { heroArt } from "@/components/brand/hero-art";
import { AccountProvider } from "@/components/app/account-gate";
import { HelpAssistant } from "@/components/help/help-assistant";
import { HomeListings } from "@/components/landing/home-listings";
import { CategoryTiles } from "@/components/landing/landing-explorer";
import { SeasonSnow } from "@/components/landing/season-snow";
import { SiteFooter } from "@/components/landing/site-footer";
import { SiteHeader } from "@/components/landing/site-header";
import { buttonClasses } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/states";
import { CATEGORIES, CATEGORY_LABELS } from "@/convex/lib/domain";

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
      <h2 id={id} className="text-[1.125rem]">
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
 * The home page: the street scene with search, the category tiles, then the
 * tools themselves in rows that scroll sideways. How it works has its own
 * page (/how-it-works), so this one stays about what you can borrow.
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

        <div className="page space-y-10 pt-6 sm:space-y-12">
          <section aria-labelledby="categories-heading">
            <SectionTitle id="categories-heading" title="Browse by category" link={{ href: "/browse", label: "See all tools" }} />
            <CategoryTiles />
          </section>

          <div id="tool-results" className="scroll-mt-20">
            <Suspense fallback={<Skeleton className="h-72 w-full rounded-2xl" />}>
              <AccountProvider requireSignIn={false}>
                <HomeListings />
              </AccountProvider>
            </Suspense>
          </div>
        </div>
      </main>

      <div className="page py-6 sm:py-0">
        <HelpAssistant />
      </div>
      <SiteFooter />
    </div>
  );
}
