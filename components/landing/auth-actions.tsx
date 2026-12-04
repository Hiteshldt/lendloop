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
        <ButtonLink href="/sign-up" size="sm" className="hidden sm:inline-flex">
          Join LendLoop
        </ButtonLink>
      </Show>
      <Show when="signed-in">
        <ButtonLink href="/browse" size="sm">
          Open LendLoop
        </ButtonLink>
      </Show>
    </div>
  );
}

/** The main call to action. `onDark` for the hero, `primary` for light sections. */
export function PrimaryAuthAction({ variant = "onDark" }: { variant?: "onDark" | "primary" }) {
  return (
    <>
      <Show when="signed-out">
        <ButtonLink href="/sign-in" variant={variant} size="lg">
          Sign in to lend or borrow
        </ButtonLink>
      </Show>
      <Show when="signed-in">
        <ButtonLink href="/browse" variant={variant} size="lg">
          Continue to LendLoop
          <ArrowRight aria-hidden className="size-5" />
        </ButtonLink>
      </Show>
    </>
  );
}
