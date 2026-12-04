import { AuthFrame } from "@/components/brand/auth-frame";
import { ButtonLink } from "@/components/ui/button";

export default function NotFound() {
  return (
    <AuthFrame title="We couldn't find that page">
      <p className="text-center text-white/80">The link may be old, or the page may have moved.</p>
      <ButtonLink href="/" variant="onDark">
        Back to LendLoop
      </ButtonLink>
    </AuthFrame>
  );
}
