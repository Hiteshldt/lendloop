import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import {
  activityAudience,
  activityKind,
  automationWorkflow,
  deliveryKind,
  deliveryStatus,
  loanCloseReason,
  loanEventType,
  listingReviewMode,
  loanStatus,
  outboxStatus,
  runStatus,
  toolCategory,
  toolCondition,
  toolLocation,
  toolStatus,
  userRole,
} from "./lib/validators";

export default defineSchema({
  /**
   * One row per Clerk identity. `role` and `isTrustedLender` are only ever
   * written by admin functions or the CLI, never from client-supplied input.
   */
  users: defineTable({
    tokenIdentifier: v.string(),
    name: v.string(),
    email: v.optional(v.string()),
    role: userRole,
    isTrustedLender: v.boolean(),
    trustedAt: v.optional(v.number()),
    isDemo: v.optional(v.boolean()),
  })
    .index("by_token", ["tokenIdentifier"])
    .index("by_email", ["email"]),

  tools: defineTable({
    ownerId: v.id("users"),
    name: v.string(),
    category: toolCategory,
    condition: toolCondition,
    description: v.string(),
    /**
     * The cover photo, in Convex file storage: the first of the listing's
     * photos (see listingPhotos), kept here so lists can show it without a
     * second lookup. Never sent to clients; they get a file URL.
     */
    photoId: v.optional(v.id("_storage")),
    /** Rough pickup area, members only. Optional because early listings were made without one. */
    location: v.optional(toolLocation),
    status: toolStatus,
    removedAt: v.optional(v.number()),
    removedBy: v.optional(v.union(v.literal("owner"), v.literal("admin"))),
    removalReason: v.optional(v.string()),
    /** Set when an admin hand-picks the listing for the home page's "Hand-picked" row. */
    handPickedAt: v.optional(v.number()),
    updatedAt: v.number(),
  })
    .index("by_status", ["status"])
    .index("by_hand_picked", ["handPickedAt"])
    .index("by_status_and_category", ["status", "category"])
    .index("by_owner_and_status", ["ownerId", "status"])
    .index("by_photo", ["photoId"])
    .searchIndex("search_name", { searchField: "name", filterFields: ["status", "category"] }),

  /**
   * Every photo of a listing, in order (position 0 is the cover). A file
   * belongs to one listing only. Clients refer to an existing photo by this
   * row's id, never by its storage id.
   */
  listingPhotos: defineTable({
    toolId: v.id("tools"),
    storageId: v.id("_storage"),
    position: v.number(),
  })
    .index("by_tool_and_position", ["toolId", "position"])
    .index("by_storage", ["storageId"]),

  /** Site-wide settings admins can change. A single row; missing means the defaults. */
  appSettings: defineTable({
    listingReview: listingReviewMode,
    updatedAt: v.number(),
    updatedBy: v.id("users"),
  }),

  /** A borrow request and, once approved, the loan itself. Never deleted. */
  loans: defineTable({
    toolId: v.id("tools"),
    lenderId: v.id("users"),
    borrowerId: v.id("users"),
    startDate: v.string(),
    endDate: v.string(),
    note: v.optional(v.string()),
    pickupNote: v.optional(v.string()),
    status: loanStatus,
    closeReason: v.optional(loanCloseReason),
    decidedAt: v.optional(v.number()),
    returnedAt: v.optional(v.number()),
    closedAt: v.optional(v.number()),
    lastReminderAt: v.optional(v.number()),
    updatedAt: v.number(),
  })
    .index("by_tool_and_status", ["toolId", "status"])
    .index("by_borrower", ["borrowerId"])
    .index("by_borrower_and_status", ["borrowerId", "status"])
    .index("by_lender", ["lenderId"])
    .index("by_lender_and_status", ["lenderId", "status"])
    .index("by_status", ["status"])
    .index("by_status_and_end_date", ["status", "endDate"]),

  /**
   * Transactional outbox. A row is written in the same mutation as the loan
   * change, so a business event can't be lost if n8n is down. It stores
   * references only; the minimal payload is assembled at send time.
   */
  automationEvents: defineTable({
    type: loanEventType,
    loanId: v.id("loans"),
    status: outboxStatus,
    attempts: v.number(),
    nextAttemptAt: v.optional(v.number()),
    leaseExpiresAt: v.optional(v.number()),
    lastAttemptAt: v.optional(v.number()),
    lastHttpStatus: v.optional(v.number()),
    lastError: v.optional(v.string()),
    deliveredAt: v.optional(v.number()),
  })
    .index("by_status", ["status"])
    .index("by_loan", ["loanId"]),

  /**
   * One row per notification or reminder n8n wants to send, keyed by a stable
   * idempotency key. n8n claims the key before sending and records the result
   * afterwards, so retries and duplicate runs don't produce duplicate messages.
   */
  deliveries: defineTable({
    key: v.string(),
    kind: deliveryKind,
    loanId: v.id("loans"),
    status: deliveryStatus,
    attempts: v.number(),
    claimExpiresAt: v.optional(v.number()),
    channel: v.optional(v.string()),
    lastError: v.optional(v.string()),
    runId: v.optional(v.string()),
    sentAt: v.optional(v.number()),
    updatedAt: v.number(),
  })
    .index("by_key", ["key"])
    .index("by_loan", ["loanId"])
    .index("by_status", ["status"]),

  /** n8n executions as Convex sees them: reminder runs and reported workflow errors. */
  automationRuns: defineTable({
    workflow: automationWorkflow,
    runId: v.string(),
    trigger: v.optional(v.string()),
    status: runStatus,
    forDate: v.optional(v.string()),
    eligible: v.number(),
    sent: v.number(),
    failed: v.number(),
    skipped: v.number(),
    failedNode: v.optional(v.string()),
    errorMessage: v.optional(v.string()),
    finishedAt: v.optional(v.number()),
  }).index("by_workflow_and_run", ["workflow", "runId"]),

  /**
   * Loan timelines (audience "participants") and the admin audit log
   * (audience "admin"). Entries hold a kind and a short non-sensitive detail;
   * the UI turns them into sentences.
   */
  activity: defineTable({
    kind: activityKind,
    audience: activityAudience,
    loanId: v.optional(v.id("loans")),
    toolId: v.optional(v.id("tools")),
    subjectUserId: v.optional(v.id("users")),
    actorId: v.optional(v.id("users")),
    detail: v.optional(v.string()),
  })
    .index("by_loan", ["loanId"])
    .index("by_audience", ["audience"]),
});
