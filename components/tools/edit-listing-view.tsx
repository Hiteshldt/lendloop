"use client";

import { useParams } from "next/navigation";
import { PackageX } from "lucide-react";
import { api } from "@/convex/_generated/api";
import { useMemberQuery } from "@/lib/hooks";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState, Skeleton } from "@/components/ui/states";
import { ToolForm } from "./tool-form";

export function EditListingView() {
  const { toolId } = useParams<{ toolId: string }>();
  const tool = useMemberQuery(api.tools.get, { toolId });

  if (tool === undefined) {
    return (
      <div role="status">
        <span className="sr-only">Loading listing…</span>
        <Skeleton className="h-9 w-64" />
        <div className="mt-8 grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-x-8 xl:grid-cols-[minmax(0,1fr)_22rem]">
          <Skeleton className="h-96 rounded-2xl" />
          <Skeleton className="hidden h-96 rounded-2xl lg:block" />
        </div>
      </div>
    );
  }
  if (tool === null || !tool.isOwner || tool.status === "removed") {
    return (
      <EmptyState
        icon={PackageX}
        title="You can't edit this listing"
        action={<ButtonLink href="/listings">Back to my listings</ButtonLink>}
      >
        Only the owner can edit a listing, and removed listings can&apos;t be changed.
      </EmptyState>
    );
  }
  return (
    <ToolForm
      title={`Edit ${tool.name}`}
      toolId={tool._id}
      initial={{
        name: tool.name,
        category: tool.category,
        condition: tool.condition,
        description: tool.description,
        // The owner always gets each photo's ref.
        photos: tool.photos.flatMap((photo) => (photo.ref ? [{ ref: photo.ref, url: photo.url }] : [])),
        location: tool.location,
      }}
    />
  );
}
