import Image from "next/image";
import type { ToolCategory } from "@/convex/lib/validators";
import { CATEGORY_ART, CATEGORY_TINT } from "@/components/brand/art";
import { cn } from "@/lib/cn";

/**
 * A category's clay object on its own tint. Decorative: the category or tool name
 * is always written next to it. Size and round it with `className`; the object
 * keeps its proportions inside.
 */
export function CategoryArt({
  category,
  sizes,
  className,
  imageClassName,
}: {
  category: ToolCategory;
  /** Rendered width hint, as for next/image. */
  sizes: string;
  className?: string;
  imageClassName?: string;
}) {
  return (
    <span aria-hidden className={cn("relative block shrink-0 overflow-hidden", CATEGORY_TINT[category], className)}>
      <Image
        src={CATEGORY_ART[category]}
        alt=""
        fill
        sizes={sizes}
        className={cn("object-contain p-[14%] drop-shadow-[0_3px_3px_rgb(23_23_56/0.14)]", imageClassName)}
      />
    </span>
  );
}
