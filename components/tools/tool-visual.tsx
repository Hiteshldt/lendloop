import { Package } from "lucide-react";
import type { ToolCategory } from "@/convex/lib/validators";
import { CategoryIcon } from "@/components/brand/category-icon";
import { cn } from "@/lib/cn";

/**
 * The listing's photo, or its category's icon when there's none (and on the
 * public page, which only knows name and category). Photos are shown whole on
 * white, never cropped, like a shop's product pictures: a cut-off corner can
 * hide what a tool comes with. Decorative: the tool's name is always written
 * next to it.
 */
export function ToolVisual({
  category,
  photoUrl,
  className,
  placeholder = false,
}: {
  category: ToolCategory;
  photoUrl?: string | null;
  /** No category yet (the listing form's preview): a neutral box instead of a category's icon. */
  placeholder?: boolean;
  className?: string;
}) {
  if (photoUrl) {
    return (
      <div aria-hidden className={cn("relative overflow-hidden bg-white", className)}>
        {/* Plain <img>: photos come from Convex storage and are already resized in the browser before upload. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photoUrl} alt="" loading="lazy" decoding="async" className="size-full object-contain" />
      </div>
    );
  }
  if (placeholder) {
    return (
      <div aria-hidden className={cn("grid place-items-center bg-sunken text-ink-muted", className)}>
        <Package strokeWidth={1.5} className="h-auto w-1/4 max-w-16 min-w-5" />
      </div>
    );
  }
  return <CategoryIcon category={category} className={className} iconClassName="h-auto w-1/4 max-w-16 min-w-5" />;
}
