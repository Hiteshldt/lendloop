"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";
import { ShieldAlert } from "lucide-react";
import { api } from "@/convex/_generated/api";
import { useMemberQuery } from "@/lib/hooks";
import { cn } from "@/lib/cn";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState, ListSkeleton, PageHeader } from "@/components/ui/states";
import { AuditPanel, LendersPanel, ListingsPanel, LoansPanel } from "./moderation-panels";
import { AutomationPanel } from "./automation-panel";

const tabs = [
  { id: "loans", label: "All loans", Panel: LoansPanel },
  { id: "listings", label: "Listings", Panel: ListingsPanel },
  { id: "lenders", label: "Lenders", Panel: LendersPanel },
  { id: "automation", label: "Automation", Panel: AutomationPanel },
  { id: "audit", label: "Audit log", Panel: AuditPanel },
] as const;

export function AdminView() {
  const me = useMemberQuery(api.users.me);
  const [active, setActive] = useState(0);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const baseId = useId();

  if (me === undefined) return <ListSkeleton label="Loading…" />;
  // The page is a convenience; every admin query and mutation checks the role on the server too.
  if (me?.role !== "admin") {
    return (
      <EmptyState icon={ShieldAlert} title="Administrators only" action={<ButtonLink href="/browse">Back to browsing</ButtonLink>}>
        This area is for the LendLoop team. If you need something moderated, contact an administrator.
      </EmptyState>
    );
  }

  const onKeyDown = (event: KeyboardEvent) => {
    const delta = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!delta) return;
    event.preventDefault();
    const next = (active + delta + tabs.length) % tabs.length;
    setActive(next);
    tabRefs.current[next]?.focus();
  };

  const { Panel } = tabs[active];

  return (
    <>
      <PageHeader
        title="Admin"
        description="Moderate listings, vouch for lenders, review all loans and keep an eye on automations. Every action here is recorded in the audit log."
      />
      <div role="tablist" aria-label="Admin sections" onKeyDown={onKeyDown} className="mb-6 flex gap-1 overflow-x-auto border-b border-line">
        {tabs.map((tab, index) => (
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
            onClick={() => setActive(index)}
            className={cn(
              "-mb-px border-b-2 px-3.5 py-2.5 text-[0.93rem] font-medium whitespace-nowrap transition-colors",
              index === active
                ? "border-forest-700 text-forest-800"
                : "border-transparent text-ink-muted hover:text-ink",
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`${baseId}-panel`} aria-labelledby={`${baseId}-tab-${tabs[active].id}`} tabIndex={0}>
        <Panel />
      </div>
    </>
  );
}
