"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { ArrowRight, RotateCcw, X } from "lucide-react";
import { cn } from "@/lib/cn";
import helper from "@/public/art/spots/helper.webp";

/**
 * A small help panel with written answers to the questions people ask most.
 * It is scripted on purpose: the brief rules out AI chatbots, and fixed
 * answers can't make up a rule LendLoop doesn't have. Keep each answer in step
 * with the code it describes (loans.ts, tools.ts and the n8n reminder flow).
 */
type Topic = {
  id: string;
  question: string;
  answer: string;
  links?: { href: string; label: string }[];
};

const TOPICS: Topic[] = [
  {
    id: "borrow",
    question: "How do I borrow a tool?",
    answer:
      "Find it in Browse, open the listing and pick dates that are free. Send the request with a short note. Nothing is booked until the owner says yes, and you get an email either way.",
    links: [
      { href: "/browse", label: "Browse tools" },
      { href: "/requests", label: "My requests" },
    ],
  },
  {
    id: "lend",
    question: "How do I lend something?",
    answer:
      "Choose “List a tool”, add a name, category, condition and a photo, then tap the map to set a rough pickup area. Requests arrive under Incoming, where you approve or decline each one.",
    links: [
      { href: "/listings/new", label: "List a tool" },
      { href: "/incoming", label: "Incoming" },
    ],
  },
  {
    id: "cost",
    question: "Does it cost anything?",
    answer:
      "No. Borrowing and lending are free, and LendLoop never takes payments or deposits. It's a neighborhood library, not a rental shop.",
  },
  {
    id: "cancel",
    question: "Can I cancel a request?",
    answer:
      "Yes, until pickup day. You can withdraw a request that's still waiting, and either side can cancel an approved loan before it starts. Once a loan has started, it ends when the tool is returned.",
    links: [{ href: "/requests", label: "My requests" }],
  },
  {
    id: "late",
    question: "What if a tool comes back late?",
    answer:
      "The borrower gets a reminder email every morning while the loan is late. The tool stays booked until the owner marks it returned, so nobody else is promised it in the meantime.",
  },
  {
    id: "privacy",
    question: "What do neighbors see about me?",
    answer:
      "Your first name and last initial, like “Maya C.”, never your email. Listings show a rough pickup area about a kilometer across, not your address, and photos are for signed-in members only.",
  },
  {
    id: "trusted",
    question: "What's a Trusted Lender?",
    answer:
      "A badge the LendLoop team gives to lenders they vouch for. It shows on their listings and next to their name, so borrowers know who has a good track record.",
  },
];

type Entry = { key: number; topic: Topic; ready: boolean };

/** How long the "typing" dots show before an answer, unless the OS asks for less motion. */
const TYPING_MS = 550;

export function HelpAssistant({ aboveTabBar = false }: { aboveTabBar?: boolean }) {
  const [open, setOpen] = useState(false);
  const [entries, setEntries] = useState<Entry[]>([]);
  const panelId = useId();
  const titleId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const threadRef = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);
  const nextKey = useRef(0);

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  function close() {
    setOpen(false);
    buttonRef.current?.focus();
  }

  // Opening moves focus into the panel; Escape closes it and gives focus back to the button.
  useEffect(() => {
    if (!open) return;
    panelRef.current?.querySelector<HTMLElement>("[data-chip]")?.focus();
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  // Bring the newest question to the top of the thread, so its answer reads from the start.
  const newest = entries.at(-1)?.key;
  useEffect(() => {
    const thread = threadRef.current;
    const last = thread?.lastElementChild as HTMLElement | null | undefined;
    if (thread && last && newest !== undefined) thread.scrollTo({ top: last.offsetTop - 12, behavior: "smooth" });
  }, [newest]);

  function ask(topic: Topic) {
    const key = nextKey.current++;
    const instant = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setEntries((current) => [...current, { key, topic, ready: instant }]);
    // The chip just pressed goes away; keep focus in the panel instead of dropping it on the page.
    panelRef.current?.focus();
    if (instant) return;
    timers.current.push(
      window.setTimeout(() => {
        setEntries((current) => current.map((entry) => (entry.key === key ? { ...entry, ready: true } : entry)));
      }, TYPING_MS),
    );
  }

  const asked = new Set(entries.map((entry) => entry.topic.id));
  const remaining = TOPICS.filter((topic) => !asked.has(topic.id));

  return (
    // Floats over the page on every screen: bottom right, and on phones above the member pages' tab bar.
    <div
      className={cn(
        "pointer-events-none fixed right-4 z-40 flex flex-col items-end gap-3 sm:right-6 sm:bottom-6",
        aboveTabBar ? "bottom-[calc(4.75rem+env(safe-area-inset-bottom))]" : "bottom-4",
      )}
    >
      {open && (
        <div
          ref={panelRef}
          id={panelId}
          role="dialog"
          aria-labelledby={titleId}
          tabIndex={-1}
          className={cn(
            // A fixed height, so the panel doesn't grow and jump as answers arrive.
            "animate-fade-in pointer-events-auto flex w-[min(calc(100vw-2rem),23rem)] flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-[0_24px_48px_-16px_rgb(23_23_56/0.4)] outline-none",
            aboveTabBar ? "h-[min(34rem,calc(100dvh-12rem))] sm:h-[min(34rem,calc(100dvh-8rem))]" : "h-[min(34rem,calc(100dvh-8rem))]",
          )}
        >
          <div className="flex items-center gap-3 border-b border-line bg-clay px-4 py-3">
            <Image
              src={helper}
              alt=""
              sizes="48px"
              className="size-11 shrink-0 object-contain drop-shadow-[0_3px_3px_rgb(23_23_56/0.15)]"
            />
            <div className="min-w-0 flex-1">
              <p id={titleId} className="font-semibold">
                LendLoop help
              </p>
              <p className="text-[0.8rem] text-ink-muted">Quick answers to common questions</p>
            </div>
            {entries.length > 0 && (
              <button
                type="button"
                onClick={() => setEntries([])}
                className="grid size-9 place-items-center rounded-full text-ink-muted hover:bg-white/70 hover:text-ink"
              >
                <RotateCcw aria-hidden className="size-4" />
                <span className="sr-only">Start over</span>
              </button>
            )}
            <button
              type="button"
              onClick={close}
              className="grid size-9 place-items-center rounded-full text-ink-muted hover:bg-white/70 hover:text-ink"
            >
              <X aria-hidden className="size-5" />
              <span className="sr-only">Close help</span>
            </button>
          </div>

          <div ref={threadRef} aria-live="polite" className="relative flex-1 space-y-3 overflow-y-auto overscroll-contain px-4 py-4">
            <Bubble from="bot">Hi! I can answer the usual questions about borrowing and lending. Pick one below.</Bubble>
            {entries.map(({ key, topic, ready }) => (
              <div key={key} className="space-y-3">
                <Bubble from="you">{topic.question}</Bubble>
                {ready ? (
                  <Bubble from="bot">
                    {topic.answer}
                    {topic.links && (
                      <span className="mt-2.5 flex flex-wrap gap-2">
                        {topic.links.map((link) => (
                          <Link
                            key={link.href}
                            href={link.href}
                            onClick={() => setOpen(false)}
                            className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-[0.8rem] font-semibold text-brand-700 ring-1 ring-brand-200 hover:ring-brand-700"
                          >
                            {link.label} <ArrowRight aria-hidden className="size-3.5" />
                          </Link>
                        ))}
                      </span>
                    )}
                  </Bubble>
                ) : (
                  <Typing />
                )}
              </div>
            ))}
          </div>

          <div className="max-h-[45%] shrink-0 overflow-y-auto overscroll-contain border-t border-line bg-canvas px-4 py-3">
            {remaining.length > 0 ? (
              <>
                <p className="mb-2 text-[0.8rem] font-semibold text-ink-muted">
                  {entries.length ? "Ask something else" : "Common questions"}
                </p>
                {/* After the first answer the questions fold into one sideways-scrolling row, leaving the thread room. */}
                <ul className={cn("flex gap-2", entries.length ? "-mx-4 overflow-x-auto overscroll-x-contain px-4 pb-1" : "flex-wrap")}>
                  {remaining.map((topic) => (
                    <li key={topic.id} className="shrink-0">
                      <button
                        type="button"
                        data-chip
                        onClick={() => ask(topic)}
                        className={cn(
                          "rounded-full border border-brand-200 bg-surface px-3 py-1.5 text-left text-[0.85rem] font-semibold text-brand-700 transition-colors hover:border-brand-700 hover:bg-brand-50",
                          entries.length > 0 && "whitespace-nowrap",
                        )}
                      >
                        {topic.question}
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="text-[0.85rem] text-ink-muted">
                That&apos;s everything I know.{" "}
                <Link href="/#how-it-works" onClick={() => setOpen(false)} className="font-semibold text-brand-700 hover:underline">
                  See how it works
                </Link>
              </p>
            )}
          </div>
        </div>
      )}

      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => (open ? close() : setOpen(true))}
        className={cn(
          // Indigo with a white ring, so it stands out on light pages and on the navy footer alike.
          // A round button on phones, so it covers as little as possible; the word "Help" joins it from sm up.
          "on-dark pointer-events-auto inline-flex h-12 items-center gap-2 rounded-full bg-brand-700 px-1.5 font-semibold text-white ring-2 ring-white transition sm:pr-4",
          "shadow-[0_4px_0_rgb(41_27_138/0.45),0_16px_28px_-12px_rgb(23_23_56/0.6)] hover:bg-brand-800 active:translate-y-0.5 active:shadow-[0_2px_0_rgb(41_27_138/0.45)]",
        )}
      >
        <span className="grid size-9 place-items-center rounded-full bg-white">
          {open ? (
            <X aria-hidden className="size-4.5 text-brand-700" />
          ) : (
            <Image src={helper} alt="" sizes="32px" className="size-7 object-contain" />
          )}
        </span>
        <span className="sr-only sm:not-sr-only">{open ? "Close" : "Help"}</span>
      </button>
    </div>
  );
}

function Bubble({ from, children }: { from: "bot" | "you"; children: React.ReactNode }) {
  return (
    <div className={cn("flex items-end gap-2", from === "you" && "justify-end")}>
      {from === "bot" && <Image src={helper} alt="" sizes="28px" className="mb-0.5 size-6 shrink-0 object-contain" />}
      <p
        className={cn(
          "max-w-[85%] rounded-2xl px-3.5 py-2.5 text-[0.9rem] leading-relaxed",
          from === "bot" ? "rounded-bl-md bg-sunken text-ink" : "rounded-br-md bg-brand-700 text-white",
        )}
      >
        <span className="sr-only">{from === "bot" ? "LendLoop help: " : "You: "}</span>
        {children}
      </p>
    </div>
  );
}

function Typing() {
  return (
    <div className="flex items-end gap-2">
      <Image src={helper} alt="" sizes="28px" className="mb-0.5 size-6 shrink-0 object-contain" />
      <span role="status" className="inline-flex items-center gap-1 rounded-2xl rounded-bl-md bg-sunken px-3.5 py-3">
        <span className="sr-only">Typing…</span>
        {[0, 150, 300].map((delay) => (
          <span
            key={delay}
            aria-hidden
            className="size-1.5 animate-bounce rounded-full bg-ink-muted/60"
            style={{ animationDelay: `${delay}ms` }}
          />
        ))}
      </span>
    </div>
  );
}
