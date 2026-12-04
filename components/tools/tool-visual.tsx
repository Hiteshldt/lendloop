import { Car, CookingPot, Drill, House, Shovel, SprayCan, Tent, Wrench, type LucideIcon } from "lucide-react";
import type { ToolCategory } from "@/convex/lib/validators";
import { cn } from "@/lib/cn";

export const CATEGORY_ICONS: Record<ToolCategory, LucideIcon> = {
  power_tools: Drill,
  hand_tools: Wrench,
  garden: Shovel,
  kitchen: CookingPot,
  camping: Tent,
  automotive: Car,
  cleaning: SprayCan,
  household: House,
};

/**
 * The listing's photo, or its category illustration when there's none (and
 * on the public page, which only knows name and category). Decorative: the
 * tool's name is always written next to it.
 */
export function ToolVisual({
  category,
  photoUrl,
  className,
  iconClassName,
}: {
  category: ToolCategory;
  photoUrl?: string | null;
  className?: string;
  iconClassName?: string;
}) {
  const Icon = CATEGORY_ICONS[category];
  return (
    <div aria-hidden className={cn("relative overflow-hidden bg-brand-100", className)}>
      {photoUrl ? (
        // Plain <img>: photos come from Convex storage and are already resized in the browser before upload.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photoUrl} alt="" loading="lazy" decoding="async" className="size-full object-cover" />
      ) : (
        <div className="grid size-full place-items-center bg-[radial-gradient(circle_at_30%_20%,var(--color-brand-50),var(--color-brand-200))]">
          <Icon className={cn("size-1/3 max-h-24 max-w-24 text-brand-700/80", iconClassName)} strokeWidth={1.25} />
        </div>
      )}
    </div>
  );
}
