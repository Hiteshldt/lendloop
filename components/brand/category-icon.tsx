import { Car, CookingPot, Drill, Lamp, Shovel, SprayCan, Tent, Wrench, type LucideIcon } from "lucide-react";
import type { ToolCategory } from "@/convex/lib/validators";
import { cn } from "@/lib/cn";

export const CATEGORY_ICON: Record<ToolCategory, LucideIcon> = {
  power_tools: Drill,
  hand_tools: Wrench,
  garden: Shovel,
  kitchen: CookingPot,
  camping: Tent,
  automotive: Car,
  cleaning: SprayCan,
  household: Lamp,
};

/**
 * A soft tint and a darker icon colour per category, so a row of categories is
 * quick to scan. Colour is only a helper: the category's name is always
 * written next to it.
 */
export const CATEGORY_TONE: Record<ToolCategory, string> = {
  power_tools: "bg-amber-100 text-amber-800",
  hand_tools: "bg-slate-200/70 text-slate-700",
  garden: "bg-emerald-100 text-emerald-800",
  kitchen: "bg-orange-100 text-orange-800",
  camping: "bg-teal-100 text-teal-800",
  automotive: "bg-blue-100 text-blue-800",
  cleaning: "bg-fuchsia-100 text-fuchsia-800",
  household: "bg-violet-100 text-violet-800",
};

/**
 * A category's line icon on its tint. Decorative: the category or tool name is
 * always written next to it. Size and round the box with `className`, and the
 * icon with `iconClassName`.
 */
export function CategoryIcon({
  category,
  className,
  iconClassName = "size-1/2",
}: {
  category: ToolCategory;
  className?: string;
  iconClassName?: string;
}) {
  const Icon = CATEGORY_ICON[category];
  return (
    <span aria-hidden className={cn("grid shrink-0 place-items-center", CATEGORY_TONE[category], className)}>
      <Icon strokeWidth={1.75} className={iconClassName} />
    </span>
  );
}
