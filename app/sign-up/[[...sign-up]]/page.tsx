import { Suspense } from "react";
import { SignUp } from "@clerk/nextjs";
import { AuthFrame } from "@/components/brand/auth-frame";
import { Skeleton } from "@/components/ui/states";

export const metadata = { title: "Create an account" };

export default function SignUpPage() {
  return (
    <AuthFrame title="Join your neighborhood tool library">
      {/* Clerk reads the URL on this catch-all route, so it renders behind Suspense. */}
      <Suspense fallback={<Skeleton className="h-[28rem] w-full max-w-[25rem] bg-white/10" />}>
        <SignUp fallbackRedirectUrl="/browse" signInUrl="/sign-in" />
      </Suspense>
    </AuthFrame>
  );
}
