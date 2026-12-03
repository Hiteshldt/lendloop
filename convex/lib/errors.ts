import { ConvexError } from "convex/values";

/**
 * Every expected failure is a ConvexError carrying a stable code and a message
 * written for the person using the app. Unexpected errors are not wrapped, so
 * Convex redacts them in production instead of leaking internals.
 */
export type AppErrorCode =
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "INVALID_INPUT"
  | "CONFLICT"
  | "INVALID_TRANSITION"
  | "LIMIT_REACHED";

export type AppErrorData = { code: AppErrorCode; message: string };

export function fail(code: AppErrorCode, message: string): never {
  throw new ConvexError<AppErrorData>({ code, message });
}
