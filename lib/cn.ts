/**
 * Joins class names, skipping falsy ones. It does not resolve conflicts: if two
 * classes set the same property (rounded-lg and rounded-full, h-9 and h-8), the
 * one later in Tailwind's stylesheet wins, whatever the order here. So a
 * component's `className` should only add layout (margins, width, grid
 * placement); looks that callers change are the component's own options, such
 * as Button's `size` and `shape`.
 */
export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}
