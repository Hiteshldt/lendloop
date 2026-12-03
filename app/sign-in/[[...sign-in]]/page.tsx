import Link from "next/link";
import { Suspense } from "react";
import { SignIn } from "@clerk/nextjs";
import { Wordmark } from "@/components/brand/logo";
import { Skeleton } from "@/components/ui/states";

export const metadata = { title: "Sign in" };

export default function SignInPage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-8 px-4 py-12">
      <Link href="/" aria-label="LendLoop home">
        <Wordmark />
      </Link>
      {/* Clerk reads the URL on this catch-all route, so it renders behind Suspense. */}
      <Suspense fallback={<Skeleton className="h-[28rem] w-full max-w-[25rem] rounded-2xl" />}>
        <SignIn fallbackRedirectUrl="/browse" signUpUrl="/sign-up" />
      </Suspense>
    </main>
  );
}
