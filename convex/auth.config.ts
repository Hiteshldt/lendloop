import type { AuthConfig } from "convex/server";

/**
 * Convex verifies Clerk-issued JWTs (audience "convex") against this issuer.
 * Set CLERK_JWT_ISSUER_DOMAIN to your Clerk Frontend API URL, e.g.
 * https://verb-noun-00.clerk.accounts.dev
 */
export default {
  providers: [
    {
      domain: process.env.CLERK_JWT_ISSUER_DOMAIN!,
      applicationID: "convex",
    },
  ],
} satisfies AuthConfig;
