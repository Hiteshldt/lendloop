"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";
import { api } from "@/convex/_generated/api";
import type { LoanStatus } from "@/convex/lib/validators";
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
type Jump = { tab: TabId; listingView?: "in_review" | "listed"; loanStatus?: LoanStatus; n: number };

type Tone = "neutral" | "amber" | "red" | "green";
const toneClasses: Record<Tone, string> = {
  neutral: "",
  amber: "border-amber-line bg-amber-tint",
  red: "border-red-line bg-red-tint",
  green: "",
};
const valueTone: Record<Tone, string> = { neutral: "text-ink", amber: "text-amber-ink", red: "text-red-ink", green: "text-green-ink" };

function Tile({ label, value, hint, tone = "neutral", onClick }: { label: string; value: string; hint: string; tone?: Tone; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn("card flex flex-col items-start px-4 py-3 text-left transition-colors hover:border-brand-300", toneClasses[tone])}
    >
      <span className="text-[0.8rem] font-semibold text-ink-muted">{label}</span>
      <span className={cn("mt-0.5 text-[1.6rem] leading-tight font-bold tracking-tight", valueTone[tone])}>{value}</span>
      <span className="text-[0.78rem] text-ink-muted">{hint}</span>
    </button>
  );
}

/** The state of things at a glance; each tile opens the tab that deals with it. */
function Overview({ onJump }: { onJump: (jump: Omit<Jump, "n">) => void }) {
  const data = useMemberQuery(api.admin.overview);
  if (data === undefined) {
    return (
      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6" aria-hidden>
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-[5.5rem] rounded-2xl" />
        ))}
      </div>
    );
  }
  const n = (count: number) => (count >= data.cap ? `${data.cap}+` : String(count));
  return (
    <section aria-label="Overview" className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
      <Tile
        label="Waiting for review"
        value={n(data.waitingReview)}
        hint={data.review === "manual" ? "Manual review is on" : "Auto-approve is on"}
        tone={data.waitingReview > 0 ? "amber" : "neutral"}
        onClick={() => onJump({ tab: "listings", listingView: "in_review" })}
      />
      <Tile
        label="Active listings"
        value={n(data.activeListings)}
        hint="In Browse now"
        onClick={() => onJump({ tab: "listings", listingView: "listed" })}
      />
      <Tile
        label="Awaiting a reply"
        value={n(data.awaitingReply)}
        hint="Requests lenders haven't answered"
        onClick={() => onJump({ tab: "loans", loanStatus: "pending" })}
      />
      <Tile
        label="On loan now"
        value={n(data.onLoan)}
        hint="Out with a borrower"
        onClick={() => onJump({ tab: "loans", loanStatus: "approved" })}
      />
      <Tile
        label="Overdue"
        value={n(data.overdue)}
        hint="Past their return date"
        tone={data.overdue > 0 ? "red" : "neutral"}
        onClick={() => onJump({ tab: "loans", loanStatus: "approved" })}
      />
      <Tile
        label="Automation"
        value={data.automationConnected ? "Connected" : "Not set up"}
        hint={data.automationProblems > 0 ? `${n(data.automationProblems)} failed to send` : "n8n emails and reminders"}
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
