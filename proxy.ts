import { clerkMiddleware } from "@clerk/nextjs/server";

/**
 * Keeps Clerk's session cookies fresh on every request. It deliberately does
 * no path-based protection: access control is resource-based, enforced by
 * every Convex function on every call, and the member area redirects
 * signed-out visitors to /sign-in on the client (see AccountProvider).
 */
export default clerkMiddleware();

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
