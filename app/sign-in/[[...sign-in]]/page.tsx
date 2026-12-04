import { Suspense } from "react";
import { SignIn } from "@clerk/nextjs";
import { AuthFrame } from "@/components/brand/auth-frame";
import { Skeleton } from "@/components/ui/states";

export const metadata = { title: "Sign in" };

export default function SignInPage() {
  return (
    <AuthFrame title="Welcome back, neighbor">
      {/* Clerk reads the URL on this catch-all route, so it renders behind Suspense. */}
      <Suspense fallback={<Skeleton className="h-[28rem] w-full max-w-[25rem] bg-white/10" />}>
        <SignIn fallbackRedirectUrl="/browse" signUpUrl="/sign-up" />
      </Suspense>
    </AuthFrame>
  );
}
