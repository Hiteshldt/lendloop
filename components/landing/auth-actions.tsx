"use client";

import { Show } from "@clerk/nextjs";
import { ArrowRight, LogIn } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";

export function HeaderAuthAction() {
  return (
    <>
      <Show when="signed-out">
        <ButtonLink href="/sign-in" variant="secondary" size="sm">
          Sign in
        </ButtonLink>
      </Show>
      <Show when="signed-in">
        <ButtonLink href="/browse" variant="secondary" size="sm">
          Open LendLoop
        </ButtonLink>
      </Show>
    </>
  );
}

export function PrimaryAuthAction() {
  return (
    <>
      <Show when="signed-out">
        <ButtonLink href="/sign-in">
          <LogIn aria-hidden className="size-4.5" />
          Sign in to lend or borrow
        </ButtonLink>
      </Show>
      <Show when="signed-in">
        <ButtonLink href="/browse">
          Continue to LendLoop
          <ArrowRight aria-hidden className="size-4.5" />
        </ButtonLink>
      </Show>
    </>
  );
}
