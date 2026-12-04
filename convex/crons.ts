import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

// Safety net for outbox deliveries that never reported back. The daily
// reminder schedule lives in n8n, as the brief asks.
crons.interval("sweep automation outbox", { minutes: 5 }, internal.outbox.sweep, {});

// Listing photos that were uploaded but never attached to a listing.
crons.daily("remove unused photo uploads", { hourUTC: 3, minuteUTC: 30 }, internal.photos.cleanupOrphans, {});

export default crons;
