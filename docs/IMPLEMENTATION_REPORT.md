# LendLoop: implementation report

A short account of what was built, how it was verified, and what's left. For setup and design details, see the [README](../README.md).

## Features completed

| Area | Status |
| --- | --- |
| Public one-page landing with search, category photo tiles and a live Convex list (name + category only), and Clerk sign-in | Done |
| Browse as a photo grid with search, category strip and availability from real loans; tool page with a photo gallery and a booking calendar where pickup and return days are picked (booked days, the 14-day limit and the next booking greyed out), checked again on the server | Done |
| My listings: create, edit, remove (blocked while lent out or booked; history kept), up to five photos compressed to WebP/JPEG with EXIF stripped in the browser and validated on the server | Done |
| My requests and Incoming: grouped by urgency, "what happens next", confirmed actions | Done |
| Loan lifecycle `pending → approved → returned`, `pending → declined/cancelled`, `approved → cancelled` (before pickup); derived *overdue* and *expired* | Done |
| Overlap prevention (including concurrent approvals) and automatic decline of competing requests | Done |
| Roles `user`/`admin` enforced in Convex; admin: summary tiles, listing review (auto-approve or manual review with an approve/reject queue), all loans, remove any listing, Trusted Lender; audit log | Done |
| Workflow 1: signed loan-event notifications via n8n with claim/record idempotency | Done, verified against real n8n |
| Workflow 2: daily overdue reminders, ≤ 1 per loan per day, manual and admin triggers | Done, verified against real n8n |
| Error workflow reporting failed executions to Convex | Done, verified against real n8n |
| Transactional outbox with backoff retries, dead-letter state, admin retry, cron sweep | Done |
| Bonus: loan activity timeline including automation events | Done |
| Docker Compose for n8n with automatic credential and workflow bootstrap, plus Mailpit | Done |
| Marketplace design researched against Peerby, Hygglo/Fat Llama, eBay and Walmart: typeset wordmark with a clay loop, one illustrated street scene in the hero (seasonal, with snowfall) and line icons everywhere else (round category icons with live counts, three joined how-it-works steps, safety row), listing photos shown whole on white like product pictures, landing sized to fit a laptop's first screen, one-screen listing form with up to five photos, pickup area on a map (rounded to ~1 km server-side) and live preview, Amazon-style filter column on Browse, slim admin summary strip, light header and full footer on every page, one card and grid for every list, card-shaped skeletons, reduced-motion-aware effects, mobile tab bar, US English | Done |
| Live deployment | Done: <https://lendloop-flax.vercel.app> (Vercel + Convex cloud + Clerk dev instance; n8n stays local, see README → Deployment) |

## Architecture in one paragraph

Next.js serves static page shells. Client views subscribe to Convex queries over a WebSocket, authenticated with Clerk's JWT. All business rules live in Convex functions built on `userQuery`/`userMutation`/`adminQuery`/`adminMutation`, which resolve the caller from the verified token. Every loan change writes a timeline entry and an outbox event in the same transaction. An action delivers the event to n8n with an HMAC signature and retries with backoff. n8n verifies the signature over the raw body, composes the message, claims an idempotency key through a signed Convex HTTP endpoint, sends the email through SMTP (Mailpit locally) and records the result. The reminder workflow follows the same pattern, driven by a daily schedule.

## Security decisions

- Identity only from the verified JWT. No client-supplied user ids or roles; `ensureCurrent` accepts no arguments.
- Ownership and participant checks inside each mutation; "not yours" and "doesn't exist" give the same response.
- The public query builds its output field by field (name, category). Members see other members as "First L.", never emails.
- The admin role is stored in Convex and set only through an internal, audited CLI function. Admins can't change their own trust status.
- HMAC-SHA256 over `timestamp.rawBody`, a 5-minute window, purpose binding, constant-time comparison, one secret per direction, previous-secret support for rotation, fail-closed when unconfigured.
- n8n holds the HMAC keys in encrypted **credentials** (Crypto node). The runtime container's environment has no secrets. The workflow JSON has credential ids only, and a test checks for secrets.
- Listings can be held for review: with manual review on, new listings and edits to their words or photos stay `in_review`, hidden from Browse, the public list and requests, until an admin approves them. Approvals and mode changes are audited.
- Listing photos: up to five, resized to 1600 px and re-encoded in the browser as WebP or JPEG within about 450 KB (drops EXIF/GPS), type and size checked on the server, one listing per file (no taking over or deleting another member's photo), storage ids never sent to clients, unused uploads removed daily, never on the public page.
- Minimal payloads (first names, emails, tool name, dates, link). Notes, descriptions and internal ids aren't sent. Error text is sanitised before storage. n8n execution data is kept for 7 days.

## Tests executed and actual results

Run on macOS, Node 24.15.0, on 3 December 2026.

| Command | Result |
| --- | --- |
| `npx vitest run` | **8 files, 80 tests, all passed** |
| `npx tsc --noEmit` (app) and `npx tsc --noEmit -p convex/tsconfig.json` | No errors |
| `npx eslint .` | No errors, no warnings |
| `npm run build` (Next.js 16.5, Cache Components) | Succeeded; all routes static or partially prerendered |
| `npx convex dev --once --typecheck enable` | Functions deployed, Convex typecheck passed |

**Live end-to-end checks** (local Convex deployment + `n8n/docker-compose.yml`, n8n 3.4.3, Mailpit 1.34.1):

| Scenario | Observed |
| --- | --- |
| Borrow request created (as a demo user via `--identity`) | Outbox event delivered on attempt 1 (HTTP 200); lender emailed; delivery recorded `sent`; timeline shows "was notified by email" |
| Approval clicked in the UI | Borrower emailed "approved"; competing request auto-declined and that borrower emailed the reason |
| Replay of an already-delivered signed event to n8n | `200 {"status":"skipped","reason":"already_sent"}`; no second email |
| Wrong secret / tampered body / timestamp 10 min old / no headers | `401 {"error":"invalid_signature"}` for each |
| Valid signature, wrong purpose | `400 {"error":"wrong_purpose"}` |
| Admin "Run reminders now", twice on the same day | Run 1: eligible 1, sent 1. Run 2: eligible 0. One email total |
| Reminder run with two overdue borrowers | Two personalised emails to the right addresses; run eligible 2, sent 2 |
| Non-admin triggers the reminder action | Rejected server-side: "Only LendLoop administrators can do this." |
| SMTP outage (Mailpit stopped) during an approval | Convex recorded a timeout and scheduled a retry; the claim lease prevented a parallel send; delivered once after recovery |
| n8n misconfiguration during development (first attempt) | Event retried with backoff (attempts 1–3) and delivered after the fix: retry and recovery in practice |
| Deliberately invalid event type | n8n execution failed at "Compose notification"; the error workflow reported it; it appeared in Admin → Automation with a sanitised message |

**Real Clerk ↔ Convex sign-in** (Clerk development instance, `convex` JWT template):

| Scenario | Observed |
| --- | --- |
| Signed-out visit to `/browse` | Redirected to LendLoop's `/sign-in` |
| Sign-in through Clerk's UI, including new-device verification (test email, code 424242) | Landed on `/browse`; member data loaded from Convex; Clerk avatar shown |
| Convex profile after first sign-in | Created with name and email from the JWT claims, role `user`, keyed to the Clerk issuer |
| Borrow request submitted in the UI as that user | Redirected to the loan page; lender emailed by n8n; timeline shows "Priya R. was notified by email" |

The same sign-in was repeated on the **deployed site** (`lendloop-flax.vercel.app`): Clerk's UI, new-device verification, landing on `/browse` with data from the production Convex deployment.

After the redesign, the whole member flow was repeated in the browser while signed in through Clerk: a listing was created with a photo upload (the preview showed the re-encoded image and the saved listing served it from Convex storage); approving one of two overlapping requests declined the other, and Mailpit received exactly one "approved" and one "wasn't approved" email; **Run reminders now** sent one reminder per overdue loan, and running it again straight away found none eligible.

## Bugs found and fixed during verification

- n8n's Crypto node writes `dataPropertyName: "request.signature"` as a literal key, not a nested path. Outgoing signatures were empty (`401 malformed` at Convex). Fixed by writing to a flat `signature` field.
- n8n 3.x creates encryption keys only on `n8n start`, so CLI imports on a fresh volume failed. The bootstrap now starts n8n once on first run.
- n8n 3.x skips error workflows that aren't published. The bootstrap publishes it.
- Cache Components flagged URL-reading client hooks outside Suspense, and pages hidden behind the account gate. Fixed with Suspense boundaries and by rendering pages immediately with per-view skeletons (`useMemberQuery`).
- The React Compiler lint rule flagged a ref read during render in `useStableQuery`; replaced with the documented state-during-render pattern.
- Rejecting an invalid photo upload tried to delete the file inside the failing mutation, which Convex rolls back with the error. Caught by a test; rejected uploads are now left to the daily orphan cleanup.
- Turbopack couldn't compute fallback font metrics for the self-hosted Open Sauce Sans files; the fallback stack is now declared explicitly.
- An error thrown in the browser (for example a tab left open across a deploy, still calling a Convex function that had changed) ended on the hosting provider's generic error page, because the app had no error boundary. Added `error.tsx` at the root and for member pages, plus `global-error.tsx`, with a LendLoop screen that offers sign in, reload or retry depending on the cause.
- An overdue tool could be booked again for dates right after its due date while the borrower still had it. Approved loans now hold the tool until the lender marks it returned (`heldRange`), and approving a new loan is refused while an earlier one is still out. Covered by a test.

## Setup and demo

```bash
npm install && npx convex dev              # keep running
# Clerk keys → .env.local; npx convex env set CLERK_JWT_ISSUER_DOMAIN …
npx convex env set LENDLOOP_APP_URL http://localhost:3000
npx convex env set N8N_LOAN_EVENTS_WEBHOOK_URL http://localhost:5678/webhook/lendloop/loan-events
npx convex env set N8N_REMINDERS_WEBHOOK_URL   http://localhost:5678/webhook/lendloop/reminders-run
npm run secrets                            # then set LENDLOOP_CONVEX_SITE_URL in n8n/.env
npm run n8n:up && npm run dev
npm run seed                               # sign in once, then:
npx convex run seed:linkAccount '{"email":"you@example.com"}'
npx convex run users:setRole '{"email":"you@example.com","role":"admin"}'
```

## Remaining manual configuration and limitations

- Clerk is configured on a development instance (`convex` JWT template, names required). A production instance needs a domain you own.
- Choose a Convex deployment. With a cloud deployment, expose n8n through a tunnel so Convex can call it.
- Email is at-least-once: a crash between sending and recording can duplicate one email. Everything else (retries, replays, overlapping runs) is deduplicated.
- "Today" is the UTC date; lists are capped at 100–200 items, except admin loans, which are paginated.

## Suggested technical interview walkthrough (≈ 20 minutes)

1. **Product (3 min):** landing page → sign in → Browse (photo grid, categories) → a tool page (availability calendar, live validation) → request. List a tool with a photo and point out that location data is stripped before upload.
2. **Lender view (3 min):** Incoming → approve with an overlapping request → show the auto-decline and both emails in Mailpit → the loan timeline.
3. **Authorization (4 min):** `convex/lib/functions.ts` and `lib/auth.ts`; `tools.listPublic` vs `tools.get`; `loans.approve` (participant check, lender check, transition table, overlap check, serializable transactions); `tests/authorization.test.ts`.
4. **Integration security (4 min):** `convex/lib/signing.ts` → n8n "Read signed request → Compute expected signature → Check signature" → `tests/n8n-workflows.test.ts`, which runs the exported Code-node JS against Convex-signed requests. Explain one secret per direction and credentials vs `$env`.
5. **Reliability (4 min):** outbox in the same transaction → backoff → dead letter → Admin retry; claim/lease/result; the reminder once-per-day key; stop Mailpit or n8n live and show recovery in Admin → Automation.
6. **Trade-offs (2 min):** at-least-once email, UTC dates, why retries live in Convex, what I'd change for production and for a clinical context.
