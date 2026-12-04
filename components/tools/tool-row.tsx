"use client";

import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * One card's width in a row: about two and a half cards on phones (the cut
 * card says "scroll me"), then 3, 4, 5, 6 and 7 across as the screen grows.
 * The calc subtracts the gaps, so whole cards line up with the page edges.
 */
export const ROW_ITEM =
  "w-[42%] shrink-0 snap-start sm:w-[calc((100%-2*1.25rem)/3)] md:w-[calc((100%-3*1.25rem)/4)] " +
  "lg:w-[calc((100%-4*1.25rem)/5)] xl:w-[calc((100%-5*1.25rem)/6)] 2xl:w-[calc((100%-6*1.25rem)/7)]";

const ARROW =
  "grid size-8 place-items-center rounded-full border border-line-strong bg-surface text-ink transition " +
  "hover:scale-105 hover:shadow-[0_2px_8px_rgb(23_23_56/0.18)] disabled:pointer-events-none disabled:opacity-35";

/**
 * A titled row of cards that scrolls sideways, like the rows on Airbnb's home
 * page. Phones swipe; wider screens also get back and next buttons, which
 * page by one screen of cards. Children are the row's `<li>` items (give
 * them ROW_ITEM). The title links to the full list when `href` is set.
 */
export function CardRow({
  id,
  title,
  description,
  href,
  children,
}: {
  id: string;
  title: string;
  description?: ReactNode;
  href?: string;
  children: ReactNode;
}) {
  const list = useRef<HTMLUListElement>(null);
  const [edges, setEdges] = useState({ start: true, end: true });

  const measure = useCallback(() => {
    const el = list.current;
    if (!el) return;
    setEdges({ start: el.scrollLeft <= 2, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 2 });
  }, []);

  useEffect(() => {
    const el = list.current;
    if (!el) return;
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [measure]);

  const page = (direction: 1 | -1) => {
    const el = list.current;
    if (!el) return;
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: direction * el.clientWidth, behavior: smooth ? "smooth" : "auto" });
  };

  return (
    <section aria-labelledby={id}>
      <div className="mb-3 flex items-end justify-between gap-4">
        <div className="min-w-0">
          <h2 id={id} className="text-[1.25rem] leading-tight sm:text-[1.375rem]">
            {href ? (
              <Link href={href} className="group inline-flex items-center gap-2 hover:underline hover:underline-offset-4">
                {title}
                <span
                  aria-hidden
                  className="grid size-7 shrink-0 place-items-center rounded-full bg-sunken transition-transform group-hover:translate-x-0.5"
                >
                  <ArrowRight className="size-4" />
                </span>
              </Link>
            ) : (
              title
            )}
          </h2>
          {description && <p className="mt-1 text-sm text-ink-muted">{description}</p>}
        </div>
        {/* Hidden when every card already fits. Screen readers and keyboards reach each card directly. */}
        {!(edges.start && edges.end) && (
          <div className="hidden shrink-0 gap-2 sm:flex">
            <button type="button" aria-label={`Back: ${title}`} disabled={edges.start} onClick={() => page(-1)} className={ARROW}>
              <ChevronLeft aria-hidden className="size-4" />
            </button>
            <button type="button" aria-label={`Next: ${title}`} disabled={edges.end} onClick={() => page(1)} className={ARROW}>
              <ChevronRight aria-hidden className="size-4" />
            </button>
          </div>
        )}
      </div>
      {/*
        Bleeds to the screen edge on phones; the padding gives focus rings room
        inside the scroller. `relative` makes it the box that clips absolutely
        placed children too (such as screen-reader-only labels), or cards
        further along would widen the whole page.
      */}
      <ul
        ref={list}
        onScroll={measure}
        className={cn(
          "relative -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-5 overflow-x-auto overscroll-x-contain px-4 py-1",
          "[scrollbar-width:none] sm:-mx-1 sm:scroll-px-1 sm:px-1 [&::-webkit-scrollbar]:hidden",
        )}
      >
        {children}
      </ul>
    </section>
  );
}
