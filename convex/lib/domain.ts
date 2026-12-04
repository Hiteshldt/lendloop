/**
 * Product vocabulary and policy limits. Imported by both Convex functions and
 * the UI so labels and rules never drift apart.
 */
import type {
  LoanCloseReason,
  LoanStatus,
  ToolCategory,
  ToolCondition,
} from "./validators";

export const CATEGORY_LABELS: Record<ToolCategory, string> = {
  power_tools: "Power tools",
  hand_tools: "Hand tools",
  garden: "Garden",
  kitchen: "Kitchen",
  camping: "Camping & outdoors",
  automotive: "Automotive",
  cleaning: "Cleaning",
  household: "Household",
};

export const CATEGORIES = Object.keys(CATEGORY_LABELS) as ToolCategory[];

export const CONDITION_LABELS: Record<ToolCondition, string> = {
  like_new: "Like new",
  good: "Good",
  fair: "Fair",
  well_used: "Well used, works fine",
};

export const CONDITIONS = Object.keys(CONDITION_LABELS) as ToolCondition[];

export const LOAN_STATUS_LABELS: Record<LoanStatus, string> = {
  pending: "Waiting for reply",
  approved: "Approved",
  declined: "Declined",
  cancelled: "Cancelled",
  returned: "Returned",
};

export const CLOSE_REASON_LABELS: Record<LoanCloseReason, string> = {
  declined_by_lender: "The lender declined this request.",
  dates_taken: "Another request for these dates was approved first.",
  withdrawn_by_borrower: "The borrower withdrew this request.",
  cancelled_by_borrower: "The borrower cancelled before pickup.",
  cancelled_by_lender: "The lender cancelled before pickup.",
  listing_removed: "The listing was removed.",
};

/** Policy limits. Kept deliberately small for a neighborhood product. */
export const LIMITS = {
  toolName: { min: 2, max: 60 },
  toolDescription: { min: 10, max: 500 },
  requestNote: { max: 300 },
  pickupNote: { max: 300 },
  areaName: { min: 2, max: 40 },
  removalReason: { max: 200 },
  maxLoanDays: 14,
  maxAdvanceDays: 90,
  maxOpenRequestsPerBorrower: 10,
  maxActiveListingsPerOwner: 30,
  /** The home page's "Hand-picked" row stays a short, curated list. */
  maxHandPicked: 12,
  maxPhotosPerListing: 5,
} as const;
