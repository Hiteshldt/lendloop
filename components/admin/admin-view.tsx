"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";
import { api } from "@/convex/_generated/api";
import type { AdminLoanFilter } from "@/convex/admin";
import { useMemberQuery } from "@/lib/hooks";
import { cn } from "@/lib/cn";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState, ListSkeleton, PageHeader, Skeleton } from "@/components/ui/states";
import { AuditPanel, LendersPanel, ListingsPanel, LoansPanel } from "./moderation-panels";
import { AutomationPanel } from "./automation-panel";
import shieldArt from "@/public/art/spots/shield.webp";

const TABS = [
  { id: "listings", label: "Listings" },
  { id: "loans", label: "Loans" },
  { id: "lenders", label: "Lenders" },
  { id: "automation", label: "Automation" },
  { id: "audit", label: "Audit log" },
] as const;
type TabId = (typeof TABS)[number]["id"];

/** Where a summary tile leads: a tab, and the filter to open it with. */
type Jump = { tab: TabId; listingView?: "in_review" | "listed"; loanStatus?: AdminLoanFilter; n: number };

type Tone = "neutral" | "amber" | "red" | "green";
const valueTone: Record<Tone, string> = { neutral: "text-ink", amber: "text-amber-ink", red: "text-red-ink", green: "text-green-ink" };
const dotTone: Record<Tone, string> = { neutral: "", amber: "bg-amber-ink", red: "bg-red-ink", green: "bg-green-ink" };

/** One cell of the summary strip: the number, then what it counts. */
function Stat({ label, value, hint, tone = "neutral", onClick }: { label: string; value: string; hint: string; tone?: Tone; onClick: () => void }) {
  const isNumber = /^\d/.test(value);
  return (
    <button
      type="button"
      onClick={onClick}
      title={hint}
      className="flex min-w-0 items-center gap-3 bg-surface px-4 py-2.5 text-left transition-colors hover:bg-sunken"
    >
      <span
        className={cn(
          "shrink-0 font-bold tracking-tight tabular-nums",
          isNumber ? "text-[1.35rem] leading-none" : "text-[0.95rem]",
          valueTone[tone],
        )}
      >
        {value}
      </span>
      <span className="min-w-0">
        <span className="flex items-center gap-1.5 text-[0.82rem] leading-tight font-semibold">
          {tone !== "neutral" && <span aria-hidden className={cn("size-1.5 shrink-0 rounded-full", dotTone[tone])} />}
          <span className="truncate">{label}</span>
        </span>
        <span className="block truncate text-[0.75rem] text-ink-muted">{hint}</span>
      </span>
    </button>
  );
}

const STRIP = "mb-5 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-3 xl:grid-cols-6";

/** The state of things at a glance, in one slim strip; each cell opens the tab that deals with it. */
function Overview({ onJump }: { onJump: (jump: Omit<Jump, "n">) => void }) {
  const data = useMemberQuery(api.admin.overview);
  if (data === undefined) {
    return (
      <div className={STRIP} aria-hidden>
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="bg-surface px-4 py-3">
            <Skeleton className="h-8 w-full" />
          </div>
        ))}
      </div>
    );
  }
  const n = (count: number) => (count >= data.cap ? `${data.cap}+` : String(count));
  return (
    <section aria-label="Overview" className={STRIP}>
      <Stat
        label="Waiting for review"
        value={n(data.waitingReview)}
        hint={data.review === "manual" ? "Manual review is on" : "Auto-approve is on"}
        tone={data.waitingReview > 0 ? "amber" : "neutral"}
        onClick={() => onJump({ tab: "listings", listingView: "in_review" })}
      />
      <Stat
        label="Active listings"
        value={n(data.activeListings)}
        hint="In Browse now"
        onClick={() => onJump({ tab: "listings", listingView: "listed" })}
      />
      <Stat
        label="Awaiting a reply"
        value={n(data.awaitingReply)}
        hint="Lender hasn't answered"
        onClick={() => onJump({ tab: "loans", loanStatus: "awaiting_decision" })}
      />
      <Stat
        label="On loan now"
        value={n(data.onLoan)}
        hint="Out with a borrower"
        onClick={() => onJump({ tab: "loans", loanStatus: "active" })}
      />
      <Stat
        label="Overdue"
        value={n(data.overdue)}
        hint="Past the return date"
        tone={data.overdue > 0 ? "red" : "neutral"}
        onClick={() => onJump({ tab: "loans", loanStatus: "overdue" })}
      />
      <Stat
        label="Automation"
        value={data.automationConnected ? "On" : "Off"}
        hint={
          data.automationProblems > 0
            ? `${n(data.automationProblems)} failed to send`
            : data.automationConnected
              ? "n8n connected"
              : "n8n not set up"
        }
        tone={!data.automationConnected || data.automationProblems > 0 ? "amber" : "green"}
        onClick={() => onJump({ tab: "automation" })}
      />
    </section>
  );
}

export function AdminView() {
  const me = useMemberQuery(api.users.me);
  const [jump, setJump] = useState<Jump>({ tab: "listings", n: 0 });
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const baseId = useId();

  if (me === undefined) return <ListSkeleton label="Loading…" />;
  // The page is a convenience; every admin query and mutation checks the role on the server too.
  if (me?.role !== "admin") {
    return (
      <EmptyState art="shield" title="Administrators only" action={<ButtonLink href="/browse">Back to browsing</ButtonLink>}>
        This area is for the LendLoop team. If you need something moderated, contact an administrator.
      </EmptyState>
    );
  }

  const active = TABS.findIndex((tab) => tab.id === jump.tab);
  const open = (next: Omit<Jump, "n">) => setJump((current) => ({ ...next, n: current.n + 1 }));

  const onKeyDown = (event: KeyboardEvent) => {
    const delta = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!delta) return;
    event.preventDefault();
    const next = (active + delta + TABS.length) % TABS.length;
    open({ tab: TABS[next].id });
    tabRefs.current[next]?.focus();
  };

  // A new key per jump, so a panel opens with the filter its tile asked for.
  const panelKey = `${jump.tab}-${jump.n}`;
  const panel =
    jump.tab === "listings" ? (
      <ListingsPanel key={panelKey} initialView={jump.listingView} />
    ) : jump.tab === "loans" ? (
      <LoansPanel key={panelKey} initialStatus={jump.loanStatus} />
    ) : jump.tab === "lenders" ? (
      <LendersPanel />
    ) : jump.tab === "automation" ? (
      <AutomationPanel />
    ) : (
      <AuditPanel />
    );

  return (
    <>
      <PageHeader title="Admin" description="Every action here is recorded in the audit log." art={shieldArt} />
      <Overview onJump={open} />
      <div role="tablist" aria-label="Admin sections" onKeyDown={onKeyDown} className="mb-5 flex gap-1 overflow-x-auto border-b border-line">
        {TABS.map((tab, index) => (
          <button
            key={tab.id}
            ref={(el) => {
              tabRefs.current[index] = el;
            }}
            id={`${baseId}-tab-${tab.id}`}
            role="tab"
            type="button"
            aria-selected={index === active}
            aria-controls={`${baseId}-panel`}
            tabIndex={index === active ? 0 : -1}
            onClick={() => open({ tab: tab.id })}
            className={cn(
              "-mb-px border-b-2 px-3.5 py-2.5 text-[0.93rem] font-semibold whitespace-nowrap transition-colors",
              index === active ? "border-ink text-ink" : "border-transparent text-ink-muted hover:text-ink",
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`${baseId}-panel`} aria-labelledby={`${baseId}-tab-${jump.tab}`} tabIndex={0}>
        {panel}
      </div>
    </>
  );
}
