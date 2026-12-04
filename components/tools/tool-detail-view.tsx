"use client";

import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ChevronRight, Info, MapPin, Pencil } from "lucide-react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import type { ToolCategory } from "@/convex/lib/validators";
import { useMemberQuery } from "@/lib/hooks";
import { CATEGORY_LABELS, CONDITION_LABELS, LIMITS, LOAN_STATUS_LABELS } from "@/convex/lib/domain";
import { addDaysIso, formatMonthYear, formatRange } from "@/lib/format";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState, Notice, Skeleton } from "@/components/ui/states";
import { AreaMap } from "@/components/maps";
import { AvailabilityLabel, TrustedLenderBadge } from "./availability";
import { AvailabilityCalendar } from "./availability-calendar";
import { RequestForm } from "./request-form";
import { TOOL_GRID, ToolCard, rowFill } from "./tool-card";
import { ToolVisual } from "./tool-visual";
import calendarArt from "@/public/art/spots/calendar.webp";
import handoffArt from "@/public/art/spots/handoff.webp";
import pickupArt from "@/public/art/spots/pickup.webp";

/** Used both while the page's code loads and while its data does, so there's one placeholder, not two. */
export function ToolDetailSkeleton() {
  return (
    <div role="status" aria-live="polite" className="grid gap-10 lg:grid-cols-[1fr_24rem]">
      <span className="sr-only">Loading tool…</span>
      <div className="space-y-4">
        <Skeleton className="aspect-[16/10] max-h-[34rem] w-full rounded-2xl" />
        <Skeleton className="h-9 w-72" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>
      <Skeleton className="h-96 rounded-2xl" />
    </div>
  );
}

export function ToolDetailView() {
  const { toolId } = useParams<{ toolId: string }>();
  const tool = useMemberQuery(api.tools.get, { toolId });

  if (tool === undefined) return <ToolDetailSkeleton />;

  if (tool === null) {
    return (
      <EmptyState art="signpost" title="This tool isn't available" action={<ButtonLink href="/browse">Browse other tools</ButtonLink>}>
        It may have been removed by its owner, or the link is wrong.
      </EmptyState>
    );
  }

  return (
    <div className="animate-fade-in">
      <nav aria-label="Breadcrumb" className="mb-5 text-sm text-ink-muted">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li>
            <Link href="/browse" className="font-semibold text-brand-700 hover:underline">
              Browse tools
            </Link>
          </li>
          <li className="flex items-center gap-1.5">
            <ChevronRight aria-hidden className="size-3.5" />
            {CATEGORY_LABELS[tool.category]}
          </li>
          <li aria-current="page" className="flex items-center gap-1.5 text-ink">
            <ChevronRight aria-hidden className="size-3.5" />
            {tool.name}
          </li>
        </ol>
      </nav>

      <div className="grid gap-10 lg:grid-cols-[1fr_25rem]">
        <div className="min-w-0">
          <ToolVisual
            category={tool.category}
            photoUrl={tool.photoUrl}
            sizes="(min-width: 1024px) 60vw, 100vw"
            className="aspect-[16/10] max-h-[34rem] w-full rounded-2xl"
          />

          <div className="mt-7 flex flex-col gap-3 border-b border-line pb-7 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h1 className="text-[1.5rem] leading-tight">{tool.name}</h1>
              <p className="mt-1.5 flex flex-wrap items-center gap-x-1.5 text-ink-muted">
                {CATEGORY_LABELS[tool.category]} · Condition: {CONDITION_LABELS[tool.condition]}
                {tool.location && (
                  <a href="#area-heading" className="inline-flex items-center gap-1 hover:text-ink hover:underline">
                    <span aria-hidden>·</span>
                    <MapPin aria-hidden className="size-4" />
                    {tool.location.area}
                  </a>
                )}
              </p>
            </div>
            {tool.status === "listed" && (
              <AvailabilityLabel availability={tool.availability} className="shrink-0 rounded-full bg-sunken px-3 py-1.5 text-sm" />
            )}
          </div>

          <div className="flex items-center gap-3 border-b border-line py-5">
            <span className="grid size-11 place-items-center rounded-full bg-navy-900 font-semibold text-white">
              {tool.owner.name.slice(0, 1)}
            </span>
            <div>
              <p className="font-semibold">Lent by {tool.isOwner ? "you" : tool.owner.name}</p>
              <p className="text-sm text-ink-muted">
                {tool.owner.memberSince ? `Member since ${formatMonthYear(tool.owner.memberSince)}` : "LendLoop member"}
              </p>
              {tool.owner.isTrustedLender && <TrustedLenderBadge className="mt-1" />}
            </div>
          </div>

          {tool.status === "removed" && (
            <Notice tone="warning" icon={Info} className="mt-6">
              This listing has been removed, so it can&apos;t be borrowed.
            </Notice>
          )}

          <section aria-labelledby="about-heading" className="border-b border-line py-7">
            <h2 id="about-heading" className="text-[1.125rem]">
              About this tool
            </h2>
            <p className="mt-2 max-w-2xl leading-relaxed whitespace-pre-line">{tool.description}</p>
          </section>

          {tool.location && (
            <section aria-labelledby="area-heading" className="scroll-mt-24 border-b border-line py-7">
              <div className="flex items-center gap-4">
                <Image src={pickupArt} alt="" sizes="56px" className="size-12 shrink-0 object-contain drop-shadow-[0_6px_6px_rgb(23_23_56/0.14)]" />
                <div>
                  <h2 id="area-heading" className="text-[1.125rem]">
                    Pickup area
                  </h2>
                  <p className="mt-0.5 text-[0.95rem] text-ink-muted">
                    Around {tool.location.area}.{" "}
                    {tool.isOwner
                      ? "Members see this circle, never your address."
                      : `You arrange the exact spot with ${tool.owner.name} once they approve your request.`}
                  </p>
                </div>
              </div>
              <div className="isolate mt-4 h-64 overflow-hidden rounded-2xl border border-line sm:h-72">
                <AreaMap
                  lat={tool.location.lat}
                  lng={tool.location.lng}
                  area={tool.location.area}
                  className="h-full w-full"
                />
              </div>
            </section>
          )}

          <section aria-labelledby="booked-heading" className="py-7">
            <div className="mb-4 flex items-center gap-4">
              <Image src={calendarArt} alt="" sizes="56px" className="size-12 shrink-0 object-contain drop-shadow-[0_6px_6px_rgb(23_23_56/0.14)]" />
              <div>
                <h2 id="booked-heading" className="text-[1.125rem]">
                  Availability
                </h2>
                <p className="mt-0.5 text-[0.95rem] text-ink-muted">The next two months at a glance.</p>
              </div>
            </div>
            <AvailabilityCalendar
              booked={tool.booked}
              today={tool.today}
              maxDate={addDaysIso(tool.today, LIMITS.maxAdvanceDays)}
            />
          </section>
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl border border-line bg-surface p-5 shadow-[0_12px_32px_-16px_rgb(23_23_56/0.25)] sm:p-6">
            {tool.isOwner ? (
              <div className="space-y-4">
                <h2 className="text-[1.125rem]">This is your listing</h2>
                <p className="text-[0.95rem] text-ink-muted">Requests for it appear under Incoming.</p>
                <div className="flex flex-wrap gap-2">
                  {tool.status === "listed" && (
                    <ButtonLink href={`/listings/${tool._id}/edit`} variant="secondary">
                      <Pencil aria-hidden className="size-4" />
                      Edit listing
                    </ButtonLink>
                  )}
                  <ButtonLink href="/incoming" variant="ghost">
                    View requests
                  </ButtonLink>
                </div>
              </div>
            ) : tool.status !== "listed" ? (
              <p className="text-ink-muted">This tool can&apos;t be requested any more.</p>
            ) : (
              <>
                <div className="mb-4 flex items-center justify-between gap-3">
                  <h2 className="text-[1.125rem]">Request to borrow</h2>
                  <Image src={handoffArt} alt="" sizes="96px" className="-my-2 h-12 w-auto [mask-image:linear-gradient(to_right,transparent,#000_25%,#000_75%,transparent)]" />
                </div>
                {tool.myRequests.length > 0 && (
                  <Notice tone="info" icon={Info} className="mb-4">
                    <p>You already have:</p>
                    <ul className="mt-1 space-y-0.5">
                      {tool.myRequests.map((r) => (
                        <li key={r._id}>
                          <Link href={`/loans/${r._id}`} className="font-semibold underline underline-offset-2">
                            {formatRange(r.startDate, r.endDate)}
                          </Link>{" "}
                          ({LOAN_STATUS_LABELS[r.status].toLowerCase()})
                        </li>
                      ))}
                    </ul>
                  </Notice>
                )}
                <RequestForm toolId={tool._id} toolName={tool.name} ownerName={tool.owner.name} booked={tool.booked} />
              </>
            )}
          </div>
        </aside>
      </div>

      <SimilarTools toolId={tool._id} category={tool.category} />
    </div>
  );
}

/** Other listed tools, same category first, like the "similar products" row on rental sites. */
function SimilarTools({ toolId, category }: { toolId: Id<"tools">; category: ToolCategory }) {
  const tools = useMemberQuery(api.tools.browse, {});
  const others = (tools ?? [])
    .filter((t) => t._id !== toolId && !t.isOwn)
    .sort((a, b) => Number(b.category === category) - Number(a.category === category))
    .slice(0, 6);
  if (others.length === 0) return null;
  return (
    <section aria-labelledby="similar-heading" className="mt-8 border-t border-line pt-7">
      <div className="mb-4 flex items-baseline justify-between gap-4">
        <h2 id="similar-heading" className="text-[1.125rem]">
          Similar tools
        </h2>
        <Link href={`/browse?category=${category}`} className="text-sm font-semibold text-brand-700 hover:underline">
          More in {CATEGORY_LABELS[category]}
        </Link>
      </div>
      <ul className={TOOL_GRID}>
        {others.map((t, i) => (
          <li key={t._id} className={rowFill(i, 1)}>
            <ToolCard tool={t} href={`/tools/${t._id}`} />
          </li>
        ))}
      </ul>
    </section>
  );
}
