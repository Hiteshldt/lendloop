/**
 * The one look for lists of things (listings, loans, admin rows), so every
 * page reads the same: one card per list, rows divided by a line, a 48 px
 * picture, the name in ink, details in the small size, and standard small
 * buttons (Button size="sm"). Admin tables (./admin/table) use the same
 * padding, picture and type.
 */

/** The card around a list's rows. Put it on a `<ul>` or `<ol>`. */
export const LIST = "card divide-y divide-line overflow-hidden";

/** A row's padding. */
export const LIST_ROW = "px-4 py-3 sm:px-5";

/** The tool's picture in a row or table cell (give ToolVisual this as `className`). */
export const LIST_THUMB = "size-12 shrink-0 rounded-lg ring-1 ring-line";

/** The row's main link: the tool, or the person for a lender. */
export const LIST_TITLE = "text-base font-semibold text-ink hover:underline";

/** The line of details under the title. */
export const LIST_META = "text-sm text-ink-muted";
