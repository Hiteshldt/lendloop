import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Search } from "lucide-react";
import { heroArt } from "@/components/brand/hero-art";
import { Wordmark } from "@/components/brand/logo";
import { HeaderAuthAction } from "@/components/landing/auth-actions";
import { CategoryTiles, NewestTools } from "@/components/landing/landing-explorer";
import { SeasonSnow } from "@/components/landing/season-snow";
import { SiteFooter } from "@/components/landing/site-footer";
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

const NAV = [
  { href: "/browse", label: "Browse tools" },
  { href: "#how-it-works", label: "How it works" },
  { href: "/listings/new", label: "Lend a tool" },
];

function SearchField({ id, className }: { id: string; className?: string }) {
  return (
    // A plain GET form: it works before JavaScript loads and lands on Browse (sign-in first).
    <form action="/browse" role="search" className={className}>
      <label htmlFor={id} className="sr-only">
        Search tools
      </label>
      <div className="flex h-13 items-center rounded-full bg-white pr-1.5 pl-5 text-ink shadow-[0_10px_30px_-12px_rgb(23_23_56/0.45)] ring-1 ring-navy-900/10">
        <Search aria-hidden className="size-5 shrink-0 text-ink-muted" />
        <input
          id={id}
          name="q"
          type="search"
          placeholder="Search drills, ladders…"
          className="min-w-0 flex-1 bg-transparent px-3 text-base outline-none placeholder:text-ink-muted/80"
        />
        <button type="submit" className="h-10 rounded-full bg-brand-700 px-5 text-sm font-semibold text-white hover:bg-brand-800">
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

export default async function LandingPage() {
  const { image, sky, winter } = await heroArt();

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-30 border-b border-line bg-surface/95 backdrop-blur">
        <div className="page flex h-16 items-center gap-6">
          <Link href="/" aria-label="LendLoop home" className="shrink-0">
            <Wordmark className="h-7 sm:h-8" />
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
          Hero: on wide screens the street scene fills the band and the tagline
          sits in its sky; the band's height follows the window so the categories
          below still show on a laptop screen. Smaller screens stack the text
          above the picture.
        */}
        <section aria-labelledby="hero-heading" className="relative overflow-hidden" style={{ backgroundColor: sky }}>
          <div className="relative lg:h-[clamp(30rem,calc(100svh-17rem),44rem)]">
            <div className="page relative z-10 pt-8 pb-5 text-center sm:pt-10 lg:pt-[clamp(2rem,5.5vh,3.5rem)]">
              <h1 id="hero-heading" className="text-[1.75rem] leading-[1.1] sm:text-[2.25rem] xl:text-[2.75rem]">
                Your street&apos;s shared toolshed
              </h1>
              <p className="mx-auto mt-2.5 max-w-xl text-[0.95rem] text-navy-800 sm:text-[1.05rem]">
                Borrow tools from neighbors for free. Lend yours while they gather dust.
              </p>
              <SearchField id="hero-search" className="mx-auto mt-5 max-w-xl" />
              <p className="mt-3 text-sm text-navy-800">
                Got something to share?{" "}
                <Link href="/listings/new" className="font-semibold underline underline-offset-2 hover:text-brand-800">
                  List a tool
                </Link>
              </p>
            </div>
            <Image
              src={image}
              alt="Neighbors on a street passing each other a drill, a ladder, a stand mixer and a plate of cookies"
              preload
              sizes="100vw"
              className="w-full lg:absolute lg:inset-0 lg:h-full lg:object-cover lg:object-[50%_30%]"
            />
            {winter && <SeasonSnow />}
          </div>
        </section>

        <div className="page space-y-10 pt-6 sm:space-y-12">
          <section aria-labelledby="categories-heading">
            <SectionTitle id="categories-heading" title="Browse by category" link={{ href: "/browse", label: "See all tools" }} />
            <CategoryTiles />
          </section>

          <section aria-labelledby="newest-heading">
            <SectionTitle id="newest-heading" title="Recently listed" link={{ href: "/browse", label: "See all tools" }} />
            <NewestTools />
          </section>

          <section id="how-it-works" aria-labelledby="how-heading" className="scroll-mt-20">
            <SectionTitle id="how-heading" title="How it works" />
            <ol className="grid gap-4 sm:grid-cols-3 sm:gap-5">
              {STEPS.map((step, i) => (
                <li key={step.title}>
                  <Reveal delay={i * 0.08} className="h-full overflow-hidden rounded-2xl border border-line bg-surface">
                    <Image
                      src={step.art}
                      alt=""
                      sizes="(min-width: 640px) 33vw, 100vw"
                      className="aspect-[16/9] w-full bg-peach object-cover object-top"
                    />
                    <div className="flex gap-3 p-4">
                      <span className="grid size-7 shrink-0 place-items-center rounded-full bg-navy-900 text-sm font-bold text-white">
                        {i + 1}
                      </span>
                      <div>
                        <h3 className="text-base">{step.title}</h3>
                        <p className="mt-0.5 text-sm text-ink-muted">{step.body}</p>
                      </div>
                    </div>
                  </Reveal>
                </li>
              ))}
            </ol>
            <Reveal className="mt-4 rounded-2xl border border-line bg-surface p-4 sm:mt-5 sm:p-5">
              <h3 className="sr-only">Safe by design</h3>
              <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {SAFEGUARDS.map((item) => (
                  <li key={item.title} className="flex items-center gap-3">
                    <Image src={item.art} alt="" sizes="56px" className="size-14 shrink-0 rounded-xl bg-peach" />
                    <div>
                      <p className="font-semibold">{item.title}</p>
                      <p className="text-sm text-ink-muted">{item.body}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </Reveal>
          </section>

          <Reveal>
            <section
              aria-labelledby="lend-heading"
              className="grid items-center overflow-hidden rounded-3xl bg-peach md:grid-cols-[1fr_auto]"
            >
              <div className="p-6 sm:p-10">
                <h2 id="lend-heading" className="text-[1.5rem] leading-tight sm:text-[1.75rem]">
                  Got a ladder gathering dust?
                </h2>
                <p className="mt-2 max-w-md text-ink-muted">
                  List it in a minute. Neighbors ask for dates, and you say yes or no to each request.
                </p>
                <div className="mt-5 flex flex-wrap items-center gap-4">
                  <ButtonLink href="/listings/new">List a tool</ButtonLink>
                  <Link href="/sign-up" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:underline">
                    Create a free account <ArrowRight aria-hidden className="size-4" />
                  </Link>
                </div>
              </div>
              <Image
                src={neighborhoodMap}
                alt="A clay map of a few streets, with pins on the houses that lend a drill, a ladder, a tent and a mixer"
                sizes="(min-width: 768px) 32rem, 100vw"
                className="w-full md:h-[19rem] md:w-auto lg:h-[21rem]"
              />
            </section>
          </Reveal>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
