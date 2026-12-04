"use client";

import Image, { type StaticImageData } from "next/image";
import { useQuery } from "convex/react";
import { useMemo, useState, type FormEvent } from "react";
import { BellRing, CalendarCheck2, Handshake, PackageOpen, Search, ShieldCheck, X } from "lucide-react";
import { api } from "@/convex/_generated/api";
import { CATEGORIES, CATEGORY_LABELS } from "@/convex/lib/domain";
import type { ToolCategory } from "@/convex/lib/validators";
import { cn } from "@/lib/cn";
import { Skeleton } from "@/components/ui/states";
import { ToolVisual } from "@/components/tools/tool-visual";
import { PrimaryAuthAction } from "./auth-actions";
import drill from "@/public/demo/drill.jpg";
import jack from "@/public/demo/jack.jpg";
import ladder from "@/public/demo/ladder.jpg";
import mixer from "@/public/demo/mixer.jpg";
import socket from "@/public/demo/socket.jpg";
import tent from "@/public/demo/tent.jpg";
import trimmer from "@/public/demo/trimmer.jpg";
import washer from "@/public/demo/washer.jpg";
import wheelbarrow from "@/public/demo/wheelbarrow.jpg";

/**
 * Static category pictures (public-domain photos bundled with the app). They
 * illustrate a category, not a listing: the public query still returns only
 * each tool's name and category, so listing photos stay members-only.
 */
const CATEGORY_PHOTOS: Record<ToolCategory, StaticImageData> = {
  power_tools: drill,
  hand_tools: socket,
  garden: trimmer,
  kitchen: mixer,
  camping: tent,
  automotive: jack,
  cleaning: washer,
  household: ladder,
};

const STEPS = [
  { icon: CalendarCheck2, title: "Pick your dates", body: "See what's booked and ask for the days you need." },
  { icon: Handshake, title: "The owner approves", body: "Nothing is booked until they say yes. You get an email." },
  { icon: BellRing, title: "Return it on time", body: "One friendly reminder a day if it's late. No chasing." },
];

const PREVIEW_COUNT = 8;

/**
 * The landing page's working parts: search, category tiles and the live
 * list share one state, all driven by the public `tools.listPublic` query.
 */
export function LandingExplorer() {
  const tools = useQuery(api.tools.listPublic);
  const [category, setCategory] = useState<ToolCategory | null>(null);
  const [draft, setDraft] = useState("");
  const [term, setTerm] = useState("");
  const [showAll, setShowAll] = useState(false);

  const counts = useMemo(() => {
    const map = new Map<ToolCategory, number>();
    for (const tool of tools ?? []) map.set(tool.category, (map.get(tool.category) ?? 0) + 1);
    return map;
  }, [tools]);

  const matches = (tools ?? []).filter(
    (tool) =>
      (!category || tool.category === category) && (!term || tool.name.toLowerCase().includes(term.toLowerCase())),
  );
  const visible = showAll || category || term ? matches : matches.slice(0, PREVIEW_COUNT);

  const jumpToList = () => document.getElementById("available")?.scrollIntoView({ behavior: "smooth", block: "start" });

  const search = (event: FormEvent) => {
    event.preventDefault();
    setTerm(draft.trim());
    jumpToList();
  };

  const pickCategory = (value: ToolCategory) => {
    setCategory((current) => (current === value ? null : value));
    jumpToList();
  };

  return (
    <>
      {/* Hero: what it is, search, and the main action, all above the fold. */}
      <section className="mx-auto grid max-w-6xl gap-10 px-4 pt-7 pb-9 sm:px-6 lg:grid-cols-[1.25fr_1fr] lg:items-center lg:pt-10">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full bg-green-tint px-3 py-1 text-sm font-semibold text-green-ink">
            <span aria-hidden className="size-2 rounded-full bg-green-ink" />
            {tools === undefined ? "Checking the shelf…" : `${tools.length} tools ready to borrow right now`}
          </p>
          <h1 className="mt-4 text-[2.3rem] leading-[1.05] sm:text-[2.9rem]">
            Borrow what you need. <span className="text-brand-700">Lend what you don&apos;t.</span>
          </h1>
          <p className="mt-4 max-w-lg text-[1.08rem] leading-relaxed text-ink-muted">
            Drills, ladders, tents and more from people on your street. Free to join, and every loan is approved by the
            owner.
          </p>

          <form onSubmit={search} role="search" className="mt-6 flex max-w-xl items-center rounded-full border border-line-strong bg-surface p-1.5 pl-5 shadow-sm focus-within:border-brand-700">
            <Search aria-hidden className="size-5 shrink-0 text-ink-muted" />
            <label htmlFor="landing-search" className="sr-only">
              Search tools
            </label>
            <input
              id="landing-search"
              type="search"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Search tools, e.g. drill"
              className="min-w-0 flex-1 bg-transparent px-3 py-2 text-[1rem] outline-none placeholder:text-ink-muted/75"
            />
            <button type="submit" className="h-11 shrink-0 rounded-full bg-brand-700 px-5 font-semibold text-white hover:bg-brand-800">
              Search
            </button>
          </form>

          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
            <PrimaryAuthAction />
            <span className="inline-flex items-center gap-1.5 text-sm text-ink-muted">
              <ShieldCheck aria-hidden className="size-4 text-brand-700" />
              Your email is never shown to other members
            </span>
          </div>
        </div>

        <div aria-hidden className="hidden h-[22rem] grid-cols-2 grid-rows-2 gap-3 sm:grid">
          <Photo src={tent} label="Camping" className="row-span-2" priority />
          <Photo src={drill} label="Power tools" priority />
          <Photo src={wheelbarrow} label="Garden" />
        </div>
      </section>

      {/* Categories with live counts. */}
      <section id="categories" aria-labelledby="categories-heading" className="mx-auto max-w-6xl scroll-mt-20 px-4 pb-9 sm:px-6">
        <div className="mb-4 flex items-end justify-between gap-4">
          <h2 id="categories-heading" className="text-[1.35rem]">
            Browse by category
          </h2>
          <button type="button" onClick={jumpToList} className="text-sm font-semibold text-brand-700 hover:underline">
            See all tools
          </button>
        </div>
        <ul className="-mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-4 sm:overflow-visible sm:px-0 lg:grid-cols-8">
          {CATEGORIES.map((value) => {
            const count = counts.get(value) ?? 0;
            const active = category === value;
            return (
              <li key={value} className="w-28 shrink-0 snap-start sm:w-auto">
                <button
                  type="button"
                  aria-pressed={active}
                  onClick={() => pickCategory(value)}
                  className="group block w-full text-left focus-visible:outline-offset-4"
                >
                  <span
                    className={cn(
                      "relative block aspect-square overflow-hidden rounded-xl ring-2 ring-transparent transition",
                      active ? "ring-brand-700" : "group-hover:ring-brand-300",
                    )}
                  >
                    <Image
                      src={CATEGORY_PHOTOS[value]}
                      alt=""
                      fill
                      sizes="(min-width: 1024px) 140px, 112px"
                      placeholder="blur"
                      className="object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  </span>
                  <span className="mt-2 block text-sm leading-tight font-semibold">{CATEGORY_LABELS[value]}</span>
                  <span className="block text-xs text-ink-muted">
                    {tools === undefined ? " " : count === 0 ? "None yet" : `${count} available`}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      {/* How it works, in one row. */}
      <section id="how-it-works" aria-labelledby="how-heading" className="mx-auto max-w-6xl scroll-mt-20 px-4 pb-12 sm:px-6">
        <h2 id="how-heading" className="sr-only">
          How it works
        </h2>
        <ol className="grid overflow-hidden rounded-2xl border border-line bg-surface md:grid-cols-[1fr_1fr_1fr_1.1fr]">
          {STEPS.map(({ icon: Icon, title, body }, index) => (
            <li key={title} className="flex gap-3.5 border-b border-line p-4 sm:p-5 md:border-r md:border-b-0">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-50 text-brand-700">
                <Icon aria-hidden className="size-5" />
              </span>
              <div>
                <p className="font-bold">
                  <span className="sr-only">Step {index + 1}: </span>
                  {title}
                </p>
                <p className="mt-0.5 text-sm leading-snug text-ink-muted">{body}</p>
              </div>
            </li>
          ))}
          <li className="flex flex-col justify-center gap-1.5 bg-navy-900 p-4 text-white sm:p-5">
            <p className="font-bold">Got a tool you rarely use?</p>
            <p className="text-sm text-white/80">List it in a minute. You choose who borrows it and when.</p>
          </li>
        </ol>
      </section>

      {/* The live list: names and categories only. */}
      <section id="available" aria-labelledby="available-heading" className="scroll-mt-20 border-t border-line bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <div className="mb-5 flex flex-wrap items-center gap-3">
            <h2 id="available-heading" className="text-[1.35rem]">
              Available now
            </h2>
            {tools && <span className="text-sm font-semibold text-ink-muted">{matches.length}</span>}
            {category && (
              <FilterChip label={CATEGORY_LABELS[category]} onClear={() => setCategory(null)} />
            )}
            {term && (
              <FilterChip
                label={`“${term}”`}
                onClear={() => {
                  setTerm("");
                  setDraft("");
                }}
              />
            )}
          </div>

          {tools === undefined ? (
            <div role="status" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <span className="sr-only">Loading tools…</span>
              {Array.from({ length: 8 }, (_, i) => (
                <Skeleton key={i} className="h-[4.5rem] rounded-xl" />
              ))}
            </div>
          ) : matches.length === 0 ? (
            <div className="flex flex-col items-center rounded-xl border border-line bg-sunken px-6 py-10 text-center">
              <PackageOpen aria-hidden className="size-6 text-brand-700" />
              <p className="mt-2 font-bold">{tools.length === 0 ? "The shelf is empty for now" : "Nothing matches yet"}</p>
              <p className="mt-1 text-sm text-ink-muted">
                {tools.length === 0 ? "Sign in and be the first to lend something." : "Try another category or search."}
              </p>
            </div>
          ) : (
            <>
              <ul className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4" aria-live="polite">
                {visible.map((tool, index) => (
                  <li
                    key={`${tool.name}-${index}`}
                    className="flex items-center gap-3 rounded-xl border border-line bg-canvas px-3 py-2.5 sm:p-2.5 sm:pr-3"
                  >
                    <ToolVisual category={tool.category} className="hidden size-12 shrink-0 rounded-lg sm:block" iconClassName="size-5" />
                    <div className="min-w-0">
                      <p className="line-clamp-2 text-[0.92rem] leading-snug font-semibold sm:truncate sm:text-base">{tool.name}</p>
                      <p className="truncate text-xs text-ink-muted sm:text-sm">{CATEGORY_LABELS[tool.category]}</p>
                    </div>
                  </li>
                ))}
              </ul>
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-ink-muted">Sign in to see photos, owners and free dates, and to book.</p>
                {!showAll && !category && !term && matches.length > PREVIEW_COUNT && (
                  <button
                    type="button"
                    onClick={() => setShowAll(true)}
                    className="text-sm font-semibold text-brand-700 hover:underline"
                  >
                    Show all {matches.length} tools
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </section>
    </>
  );
}

function Photo({
  src,
  label,
  className,
  priority,
}: {
  src: StaticImageData;
  label: string;
  className?: string;
  priority?: boolean;
}) {
  return (
    <div className={cn("relative overflow-hidden rounded-2xl", className)}>
      <Image src={src} alt="" fill sizes="(min-width: 1024px) 280px, 45vw" placeholder="blur" priority={priority} className="object-cover" />
      <span className="absolute bottom-3 left-3 rounded-full bg-surface/95 px-3 py-1 text-xs font-semibold shadow-sm">{label}</span>
    </div>
  );
}

function FilterChip({ label, onClear }: { label: string; onClear: () => void }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-brand-100 py-1 pr-1 pl-3 text-sm font-semibold text-brand-700">
      {label}
      <button type="button" onClick={onClear} aria-label={`Clear ${label} filter`} className="grid size-6 place-items-center rounded-full hover:bg-brand-200">
        <X aria-hidden className="size-3.5" />
      </button>
    </span>
  );
}
