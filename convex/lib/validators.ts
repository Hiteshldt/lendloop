/**
 * Shared Convex validators and the TypeScript types derived from them.
 *
 * This file only depends on `convex/values`, so the frontend can import the
 * types and option lists without pulling in any server code.
 */
import { v, type Infer } from "convex/values";

export const toolCategory = v.union(
  v.literal("power_tools"),
  v.literal("hand_tools"),
  v.literal("garden"),
  v.literal("kitchen"),
  v.literal("camping"),
  v.literal("automotive"),
  v.literal("cleaning"),
  v.literal("household"),
);
export type ToolCategory = Infer<typeof toolCategory>;

export const toolCondition = v.union(
  v.literal("like_new"),
  v.literal("good"),
  v.literal("fair"),
  v.literal("well_used"),
);
export type ToolCondition = Infer<typeof toolCondition>;

/**
 * Where a tool can be picked up, roughly: a neighborhood name and a map point
 * rounded to about a kilometer (see lib/location.ts), never a street address.
 */
export const toolLocation = v.object({ area: v.string(), lat: v.number(), lng: v.number() });
export type ToolLocation = Infer<typeof toolLocation>;

/**
 * A listing is never hard-deleted while loans reference it; it is removed
 * instead. `in_review` only happens when admins turn on manual review (see appSettings).
 */
export const toolStatus = v.union(v.literal("listed"), v.literal("in_review"), v.literal("removed"));
export type ToolStatus = Infer<typeof toolStatus>;

/** How new and edited listings go live: straight away, or after an admin approves them. */
export const listingReviewMode = v.union(v.literal("auto"), v.literal("manual"));
export type ListingReviewMode = Infer<typeof listingReviewMode>;

/**
 * Loan lifecycle:
 *   pending  -> approved | declined | cancelled
 *   approved -> returned | cancelled (only before the start date)
 * "Overdue" and "expired" are derived from dates, not stored.
 */
export const loanStatus = v.union(
  v.literal("pending"),
  v.literal("approved"),
  v.literal("declined"),
  v.literal("cancelled"),
  v.literal("returned"),
);
export type LoanStatus = Infer<typeof loanStatus>;

/** Why a loan was closed without being returned. Shown to participants in plain language. */
export const loanCloseReason = v.union(
  v.literal("declined_by_lender"),
  v.literal("dates_taken"),
  v.literal("withdrawn_by_borrower"),
  v.literal("cancelled_by_borrower"),
  v.literal("cancelled_by_lender"),
  v.literal("listing_removed"),
);
export type LoanCloseReason = Infer<typeof loanCloseReason>;

export const userRole = v.union(v.literal("user"), v.literal("admin"));
export type UserRole = Infer<typeof userRole>;

export const loanEventType = v.union(
  v.literal("loan.requested"),
  v.literal("loan.approved"),
  v.literal("loan.declined"),
  v.literal("loan.cancelled"),
  v.literal("loan.returned"),
);
export type LoanEventType = Infer<typeof loanEventType>;

/** Outbox status for a business event that must reach n8n. */
export const outboxStatus = v.union(
  v.literal("pending"),
  v.literal("sending"),
  v.literal("delivered"),
  v.literal("failed"),
);
export type OutboxStatus = Infer<typeof outboxStatus>;

export const deliveryKind = v.union(
  v.literal("loan_notification"),
  v.literal("overdue_reminder"),
);
export type DeliveryKind = Infer<typeof deliveryKind>;

export const deliveryStatus = v.union(
  v.literal("claimed"),
  v.literal("sent"),
  v.literal("failed"),
);
export type DeliveryStatus = Infer<typeof deliveryStatus>;

export const automationWorkflow = v.union(
  v.literal("loan_notifications"),
  v.literal("overdue_reminders"),
  v.literal("unknown"),
);
export type AutomationWorkflow = Infer<typeof automationWorkflow>;

export const runStatus = v.union(
  v.literal("running"),
  v.literal("completed"),
  v.literal("completed_with_errors"),
  v.literal("failed"),
);
export type RunStatus = Infer<typeof runStatus>;

export const activityKind = v.union(
  v.literal("loan.requested"),
  v.literal("loan.approved"),
  v.literal("loan.declined"),
  v.literal("loan.cancelled"),
  v.literal("loan.returned"),
  v.literal("notification.sent"),
  v.literal("notification.failed"),
  v.literal("reminder.sent"),
  v.literal("reminder.failed"),
  v.literal("listing.removed"),
  v.literal("listing.approved"),
  v.literal("listing.hand_picked"),
  v.literal("listing.hand_pick_removed"),
  v.literal("settings.listing_review"),
  v.literal("user.trusted"),
  v.literal("user.untrusted"),
  v.literal("user.role_changed"),
  v.literal("automation.retried"),
  v.literal("automation.reminders_triggered"),
);
export type ActivityKind = Infer<typeof activityKind>;

/** Who may see an activity entry. Admin entries form the audit log. */
export const activityAudience = v.union(v.literal("participants"), v.literal("admin"));
export type ActivityAudience = Infer<typeof activityAudience>;
