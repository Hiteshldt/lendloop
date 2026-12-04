import Image from "next/image";
import Link from "next/link";
import { Search } from "lucide-react";
import { Wordmark } from "@/components/brand/logo";
import { HeaderAuthAction, PrimaryAuthAction } from "@/components/landing/auth-actions";
import { CategoryTiles, ShelfChips, ShelfCount } from "@/components/landing/landing-explorer";
import { SiteFooter } from "@/components/landing/site-footer";
import { CATEGORIES, CATEGORY_LABELS } from "@/convex/lib/domain";
import drill from "@/public/demo/drill.jpg";
import ladder from "@/public/demo/ladder.jpg";
import tent from "@/public/demo/tent.jpg";
import wheelbarrow from "@/public/demo/wheelbarrow.jpg";

const STEPS = [
  { title: "Find a tool", body: "Search or pick a category, then check the free dates." },
  { title: "Ask the owner", body: "Send your dates. Nothing is booked until they approve." },
  { title: "Pick up, use, return", body: "You both get emails. Late? One reminder a day." },
];

const SAFEGUARDS = [
  { title: "Owners decide", body: "Every loan needs the owner's yes." },
  { title: "Private by default", body: "Members see “Maya C.”, never your email." },
  { title: "Trusted Lenders", body: "Badges for lenders our team vouches for." },
  { title: "On the record", body: "Each loan keeps a full activity history." },
];

export default function LandingPage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-30 bg-navy-900 text-white">
        <div className="page flex h-16 items-center gap-4 sm:gap-8">
          <Link href="/" aria-label="LendLoop home" className="on-dark shrink-0">
            <Wordmark tone="light" />
          </Link>
          {/* A plain GET form: it works before JavaScript loads and lands on Browse (sign-in first). */}
          <form action="/browse" role="search" className="mx-auto hidden w-full max-w-2xl md:block">
            <label htmlFor="header-search" className="sr-only">
              Search tools
            </label>
            <div className="flex h-11 items-center rounded-full bg-white pr-1 pl-4 text-ink">
              <Search aria-hidden className="size-[1.1rem] shrink-0 text-ink-muted" />
              <input
                id="header-search"
                name="q"
                type="search"
                placeholder="Search drills, ladders, tents…"
                className="min-w-0 flex-1 bg-transparent px-3 text-[0.95rem] outline-none placeholder:text-ink-muted/80"
              />
              <button type="submit" className="h-9 rounded-full bg-brand-700 px-4 text-sm font-semibold text-white hover:bg-brand-800">
                Search
              </button>
            </div>
          </form>
          <div className="ml-auto shrink-0 md:ml-0">
            <HeaderAuthAction />
          </div>
        </div>
      </header>

      <nav aria-label="Categories" className="border-b border-line bg-surface">
        <ul className="page flex h-11 items-center gap-6 overflow-x-auto text-sm whitespace-nowrap text-ink-muted">
          <li>
            <Link href="/browse" className="font-semibold text-ink hover:underline">
              All tools
            </Link>
          </li>
          {CATEGORIES.map((c) => (
            <li key={c}>
              <Link href={`/browse?category=${c}`} className="hover:text-ink hover:underline">
                {CATEGORY_LABELS[c]}
              </Link>
            </li>
          ))}
          <li className="ml-auto pl-6">
            <Link href="/listings/new" className="font-semibold text-brand-700 hover:underline">
              List a tool
            </Link>
          </li>
        </ul>
      </nav>

      <main className="page flex-1 space-y-10 py-6 sm:py-8">
        {/* Hero banner */}
        <section className="grid overflow-hidden rounded-3xl bg-brand-100 lg:grid-cols-[1fr_1.15fr]">
          <div className="flex flex-col justify-center p-6 sm:p-10 lg:py-12">
            <h1 className="text-[2rem] leading-[1.1] sm:text-[2.5rem]">
              Borrow what you need. <br className="hidden sm:block" />
              Lend what you don&apos;t.
            </h1>
            <p className="mt-3 text-[1.05rem] text-ink-muted">Free tool sharing between neighbors.</p>
            {/* Mobile search; the header search is shown from md up. */}
            <form action="/browse" role="search" className="mt-5 flex h-12 items-center rounded-full border border-line-strong bg-white pr-1 pl-4 md:hidden">
              <label htmlFor="hero-search" className="sr-only">
                Search tools
              </label>
              <Search aria-hidden className="size-[1.1rem] shrink-0 text-ink-muted" />
              <input
                id="hero-search"
                name="q"
                type="search"
                placeholder="Search tools"
                className="min-w-0 flex-1 bg-transparent px-3 outline-none placeholder:text-ink-muted/80"
              />
              <button type="submit" className="h-10 rounded-full bg-brand-700 px-4 text-sm font-semibold text-white">
                Search
              </button>
            </form>
            <div className="mt-6 flex flex-wrap gap-3">
              <PrimaryAuthAction />
              <Link
                href="/listings/new"
                className="inline-flex h-12 items-center rounded-lg border border-line-strong bg-white px-5 font-semibold hover:border-brand-700"
              >
                List a tool
              </Link>
            </div>
          </div>
          {/* Hero art. Swap for an illustration by replacing these images. */}
          <div aria-hidden className="hidden grid-cols-2 grid-rows-2 gap-2 p-2 sm:grid lg:h-[22rem]">
            {[tent, drill, wheelbarrow, ladder].map((src, i) => (
              <div key={i} className="relative min-h-36 overflow-hidden rounded-2xl">
                <Image src={src} alt="" fill sizes="(min-width: 1024px) 26vw, 45vw" placeholder="blur" priority={i < 2} className="object-cover" />
              </div>
            ))}
          </div>
        </section>

        <section aria-labelledby="categories-heading">
          <h2 id="categories-heading" className="mb-5 text-[1.25rem]">
            Browse by category
          </h2>
          <CategoryTiles />
        </section>

        <section aria-labelledby="shelf-heading">
          <div className="mb-4 flex items-baseline justify-between gap-4">
            <h2 id="shelf-heading" className="text-[1.25rem]">
              On the shelf now
              <ShelfCount />
            </h2>
            <Link href="/browse" className="text-sm font-semibold text-brand-700 hover:underline">
              See all
            </Link>
          </div>
          <ShelfChips />
        </section>

        <section aria-labelledby="how-heading" className="grid gap-8 rounded-3xl border border-line bg-surface p-6 sm:p-8 lg:grid-cols-[1.3fr_1fr]">
          <div>
            <h2 id="how-heading" className="text-[1.25rem]">
              How it works
            </h2>
            <ol className="mt-5 grid gap-5 sm:grid-cols-3">
              {STEPS.map((step, i) => (
                <li key={step.title}>
                  <span className="grid size-8 place-items-center rounded-full bg-navy-900 text-sm font-bold text-white">
                    {i + 1}
                  </span>
                  <p className="mt-3 font-bold">{step.title}</p>
                  <p className="mt-1 text-sm text-ink-muted">{step.body}</p>
                </li>
              ))}
            </ol>
          </div>
          <div className="lg:border-l lg:border-line lg:pl-8">
            <h2 className="text-[1.25rem]">Safe by design</h2>
            <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-4">
              {SAFEGUARDS.map((item) => (
                <div key={item.title}>
                  <dt className="font-bold">{item.title}</dt>
                  <dd className="mt-0.5 text-sm text-ink-muted">{item.body}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
