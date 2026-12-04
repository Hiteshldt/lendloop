"use client";

import { useParams } from "next/navigation";
import { PackageX } from "lucide-react";
import { api } from "@/convex/_generated/api";
import { useMemberQuery } from "@/lib/hooks";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState, PageHeader, Skeleton } from "@/components/ui/states";
import { ToolForm } from "./tool-form";

export function EditListingView() {
  const { toolId } = useParams<{ toolId: string }>();
  const tool = useMemberQuery(api.tools.get, { toolId });

  if (tool === undefined) {
    return (
      <div role="status">
        <span className="sr-only">Loading listing…</span>
        <Skeleton className="h-9 w-64" />
        <Skeleton className="mt-8 h-96 max-w-2xl" />
      </div>
    );
  }
  if (tool === null || !tool.isOwner || tool.status !== "listed") {
    return (
      <EmptyState icon={PackageX} title="You can't edit this listing" action={<ButtonLink href="/listings">Back to my listings</ButtonLink>}>
        Only the owner can edit a listing, and removed listings can&apos;t be changed.
      </EmptyState>
    );
  }
  return (
    <>
      <PageHeader title={`Edit ${tool.name}`} />
      <ToolForm
        toolId={tool._id}
        initial={{
          name: tool.name,
          category: tool.category,
          condition: tool.condition,
          description: tool.description,
          photoUrl: tool.photoUrl,
        }}
      />
    </>
  );
}
