"use client";

import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ChevronRight, Hourglass, Info, MapPin, Pencil } from "lucide-react";
import type { FunctionReturnType } from "convex/server";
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
import { ToolGallery } from "./tool-gallery";
import pickupArt from "@/public/art/spots/pickup.webp";

/** Used both while the page's code loads and while its data does, so there's one placeholder, not two. */
export function ToolDetailSkeleton() {
  return (
    <div role="status" aria-live="polite" className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_25rem] xl:gap-8">
      <span className="sr-only">Loading tool…</span>
      <div className="space-y-4">
        <Skeleton className="aspect-[16/10] max-h-[30rem] w-full rounded-2xl" />
        <Skeleton className="h-40 w-full rounded-2xl" />
      </div>
      <div className="space-y-4">
        <Skeleton className="h-36 rounded-2xl" />
        <Skeleton className="h-96 rounded-2xl" />
      </div>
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
      <nav aria-label="Breadcrumb" className="mb-4 text-sm text-ink-muted">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li>
            <Link href="/browse" className="font-semibold text-brand-700 hover:underline">
              Browse tools
            </Link>
          </li>
          <li className="flex items-center gap-1.5">
            <ChevronRight aria-hidden className="size-3.5" />
            <Link href={`/browse?category=${tool.category}`} className="hover:text-ink hover:underline">
              {CATEGORY_LABELS[tool.category]}
            </Link>
          </li>
          <li aria-current="page" className="flex min-w-0 items-center gap-1.5 text-ink">
            <ChevronRight aria-hidden className="size-3.5" />
            <span className="truncate">{tool.name}</span>
          </li>
        </ol>
      </nav>

      {/*
        Wide screens: photos and details on the left, the title and the request
        form in a column that stays in view. Phones: photos, then title and
        request, then details.
      */}
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_25rem] lg:grid-rows-[auto_1fr] xl:gap-x-8">
        <div className="min-w-0 lg:col-start-1 lg:row-start-1">
          <ToolGallery name={tool.name} category={tool.category} photos={tool.photos} />
        </div>

        <aside className="space-y-4 lg:sticky lg:top-20 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-start">
          <div className="card p-4 sm:px-5">
            <div className="flex items-start justify-between gap-3">
              <h1 className="text-[1.45rem] leading-tight">{tool.name}</h1>
              {tool.status === "listed" && !tool.isOwner && (
                <AvailabilityLabel availability={tool.availability} className="mt-1 shrink-0 rounded-full bg-sunken px-2.5 py-1 text-[0.8rem]" />
              )}
            </div>
            <p className="mt-1 flex flex-wrap items-center gap-x-1.5 text-[0.92rem] text-ink-muted">
              {CATEGORY_LABELS[tool.category]} · {CONDITION_LABELS[tool.condition]}
              {tool.location && (
                <a href="#area-heading" className="inline-flex items-center gap-1 hover:text-ink hover:underline">
                  <span aria-hidden>·</span>
                  <MapPin aria-hidden className="size-3.5" />
                  {tool.location.area}
                </a>
              )}
            </p>
            <div className="mt-3 flex items-center gap-3 border-t border-line pt-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-navy-900 font-semibold text-white">
                {tool.owner.name.slice(0, 1)}
              </span>
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-semibold">
                  Lent by {tool.isOwner ? "you" : tool.owner.name}
                  {tool.owner.isTrustedLender && <TrustedLenderBadge />}
                </p>
                <p className="text-[0.85rem] text-ink-muted">
                  {tool.owner.memberSince ? `Member since ${formatMonthYear(tool.owner.memberSince)}` : "LendLoop member"}
                </p>
              </div>
            </div>
          </div>

          <div className="card p-4 sm:px-5">
            {tool.isOwner ? (
              <OwnerPanel tool={tool} />
            ) : tool.status !== "listed" ? (
              <p className="text-ink-muted">This tool can&apos;t be requested any more.</p>
            ) : (
              <>
                <h2 className="mb-3 text-[1.05rem]">Request to borrow</h2>
                {tool.myRequests.length > 0 && (
                  <Notice tone="info" icon={Info} className="mb-3">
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

        <div className="grid min-w-0 gap-4 lg:col-start-1 lg:row-start-2 xl:grid-cols-2">
          <section aria-labelledby="about-heading" className="card p-5">
            <h2 id="about-heading" className="text-[1.05rem]">
              About this tool
            </h2>
            <p className="mt-2 leading-relaxed whitespace-pre-line">{tool.description}</p>
            <p className="mt-3 text-[0.85rem] text-ink-muted">
              Condition: <span className="font-semibold text-ink">{CONDITION_LABELS[tool.condition]}</span>
            </p>
          </section>

          {tool.location && (
            <section aria-labelledby="area-heading" className="card scroll-mt-24 p-5">
              <div className="flex items-center gap-3">
                <Image src={pickupArt} alt="" sizes="48px" className="size-10 shrink-0 object-contain drop-shadow-[0_4px_4px_rgb(23_23_56/0.14)]" />
                <div>
                  <h2 id="area-heading" className="text-[1.05rem]">
                    Pickup around {tool.location.area}
                  </h2>
                  <p className="text-[0.85rem] text-ink-muted">
                    {tool.isOwner
                      ? "Members see this circle, never your address."
                      : `You arrange the exact spot with ${tool.owner.name} once they approve.`}
                  </p>
                </div>
              </div>
              <div className="isolate mt-3 h-48 overflow-hidden rounded-xl border border-line">
                <AreaMap lat={tool.location.lat} lng={tool.location.lng} area={tool.location.area} className="h-full w-full" />
              </div>
            </section>
          )}
        </div>
      </div>

      <SimilarTools toolId={tool._id} category={tool.category} />
    </div>
  );
}

type ToolDetail = NonNullable<FunctionReturnType<typeof api.tools.get>>;

/** For the owner: the listing's state, its bookings, and what they can do with it. */
function OwnerPanel({ tool }: { tool: ToolDetail }) {
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-[1.05rem]">Your listing</h2>
        {tool.status === "in_review" ? (
          <Notice tone="warning" icon={Hourglass} className="mt-2">
            Waiting for an admin&apos;s review. It shows in Browse once it&apos;s approved.
          </Notice>
        ) : tool.status === "removed" ? (
          <Notice tone="warning" icon={Info} className="mt-2">
            This listing has been removed, so it can&apos;t be borrowed.
          </Notice>
        ) : (
          <p className="mt-0.5 text-[0.9rem] text-ink-muted">Requests for it appear under Incoming.</p>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        {tool.status !== "removed" && (
          <ButtonLink href={`/listings/${tool._id}/edit`} variant="secondary" size="sm">
            <Pencil aria-hidden className="size-4" />
            Edit listing
          </ButtonLink>
        )}
        <ButtonLink href="/incoming" variant="ghost" size="sm">
          View requests
        </ButtonLink>
      </div>
      {tool.status === "listed" && (
        <div className="border-t border-line pt-4">
          <h3 className="mb-2 text-[0.95rem]">Bookings</h3>
          <AvailabilityCalendar booked={tool.booked} today={tool.today} maxDate={addDaysIso(tool.today, LIMITS.maxAdvanceDays)} />
        </div>
      )}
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
    <section aria-labelledby="similar-heading" className="mt-8 border-t border-line pt-6">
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
