"use client";

import { Show } from "@clerk/nextjs";
import { ArrowRight } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";

/** Top-right of the landing page, on navy. */
export function HeaderAuthAction() {
  return (
    <div className="flex items-center gap-2 sm:gap-3">
      <Show when="signed-out">
        <ButtonLink href="/sign-in" variant="outlineOnDark" size="sm">
          Sign in
        </ButtonLink>
        <ButtonLink href="/sign-up" variant="onDark" size="sm" className="hidden sm:inline-flex">
          Join free
        </ButtonLink>
      </Show>
      <Show when="signed-in">
        <ButtonLink href="/browse" variant="onDark" size="sm">
          Open LendLoop
        </ButtonLink>
      </Show>
    </div>
  );
}

/** The main call to action. */
export function PrimaryAuthAction({ variant = "primary" }: { variant?: "onDark" | "primary" }) {
  return (
    <>
      <Show when="signed-out">
        <ButtonLink href="/sign-in" variant={variant} size="md" className="h-12 px-6">
          Sign in to lend or borrow
        </ButtonLink>
      </Show>
      <Show when="signed-in">
        <ButtonLink href="/browse" variant={variant} size="md" className="h-12 px-6">
          Continue to LendLoop
          <ArrowRight aria-hidden className="size-5" />
        </ButtonLink>
      </Show>
    </>
  );
}
