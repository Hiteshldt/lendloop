import { ConvexError } from "convex/values";
import type { AppErrorData } from "@/convex/lib/errors";

/**
 * Expected failures arrive as ConvexError with a message written for people.
 * Anything else (network, bugs) gets a generic message; details stay in the
 * console, not on screen.
 */
export function errorMessage(error: unknown, fallback = "Something went wrong. Please try again."): string {
  if (error instanceof ConvexError) {
    const data = error.data as Partial<AppErrorData> | string;
    if (typeof data === "string") return data;
    if (data?.message) return data.message;
  }
  console.error(error);
  return fallback;
}

export function errorCode(error: unknown): string | null {
  if (error instanceof ConvexError) {
    const data = error.data as Partial<AppErrorData>;
    return typeof data === "object" && data?.code ? data.code : null;
  }
  return null;
}
