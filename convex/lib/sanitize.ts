/**
 * Error text from SMTP servers, n8n or the network can contain addresses,
 * tokens or stack traces. Anything stored for operators goes through here
 * first: email-like strings and long tokens are masked and the result is
 * kept short.
 */
const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const LONG_TOKEN = /\b[A-Za-z0-9_\-]{32,}\b/g;

export function sanitizeErrorMessage(message: string, maxLength = 240): string {
  const cleaned = message
    .replace(EMAIL, "[email]")
    .replace(LONG_TOKEN, "[redacted]")
    .replace(/\s+/g, " ")
    .trim();
  return cleaned.length > maxLength ? `${cleaned.slice(0, maxLength - 1)}…` : cleaned;
}

export function cleanText(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

/** Keeps line breaks, collapses runs of spaces, trims. For multi-line descriptions. */
export function cleanMultiline(value: string): string {
  return value
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => line.replace(/[ \t]+/g, " ").trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
