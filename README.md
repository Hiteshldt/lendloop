# LendLoop

**Borrow what you need. Lend what you don't.**

LendLoop is a neighborhood tool library. Members list the tools they rarely use, ask to borrow other members' tools for specific dates, and manage each loan from request to return. Automated emails tell people when something needs their attention, and a daily job reminds borrowers about overdue items.

It's built with Next.js (App Router), Clerk, Convex and n8n as a full-stack engineering assessment. The aim is a small, complete product with security, reliability and documentation taken seriously, not the largest number of features.

> LendLoop is an independent demonstration project. It isn't affiliated with any company.

**Live demo: <https://lendloop-flax.vercel.app>** (Clerk development instance; automation runs in the local Docker setup, see [Deployment](#deployment)).

| | |
| --- | --- |
| ![Landing page](docs/screenshots/01-landing.png) | ![Browse tools](docs/screenshots/02-browse.png) |
| ![Tool page with availability calendar](docs/screenshots/03-tool.png) | ![Incoming requests](docs/screenshots/04-incoming.png) |
| ![Approve dialog](docs/screenshots/05-approve-dialog.png) | ![Loan activity timeline](docs/screenshots/06-loan-timeline.png) |
| ![Admin automation](docs/screenshots/08-admin-automation.png) | ![Mobile landing page](docs/screenshots/14-mobile-landing.png) |

<sub>Screenshots use the demo data, signed in through the real Clerk development instance, with emails delivered by the real n8n workflows. More in [`docs/screenshots`](docs/screenshots).</sub>

---

## Contents

1. [Features](#features)
2. [Technology choices](#technology-choices)
3. [Architecture](#architecture)
4. [Run it locally](#run-it-locally) · [Deployment](#deployment)
5. [Environment variables](#environment-variables)
6. [n8n: import, activate, trigger](#n8n-import-activate-trigger)
7. [Demo administrator and demo data](#demo-administrator-and-demo-data)
8. [Authorization and security](#authorization-and-security)
9. [Request signing, retries and idempotency](#request-signing-retries-and-idempotency)
10. [Testing](#testing)
11. [Reproducing the automation flows](#reproducing-the-automation-flows)
12. [Engineering decisions and trade-offs](#engineering-decisions-and-trade-offs)
13. [Known limitations](#known-limitations)
14. [Before running this at scale](#before-running-this-at-scale)
15. [Applying the same principles to a clinical platform](#applying-the-same-principles-to-a-clinical-platform)
16. [Repository layout](#repository-layout)

---

## Features

**Public visitors**
- A landing page that explains the product in one screen and shows a live list of listed tools, **name and category only**, from a dedicated public Convex query.
- "Sign in to lend or borrow" through Clerk.
- A small **Help** panel (a button floating at the bottom right of every page, a round one on phones) with written answers to the common questions: how to borrow and lend, cost, cancelling, late returns, privacy and Trusted Lenders. It's scripted, not AI: the brief rules out AI chatbots, and fixed answers can't invent a rule LendLoop doesn't have.

**Members**
- **Browse tools**: search, a **filter column** like a shopping site's (category, available now, neighborhood, condition, Trusted Lenders only, each with live counts), removable filter chips, sorting, and a photo grid with the owner's short name, a Trusted Lender badge, the neighborhood, and availability calculated from real approved loans ("On loan until Dec 6", "Available until Dec 7").
- **Tool page**: a **photo gallery** (up to five photos, each shown whole on a soft, blurred copy of itself), description, condition and a **pickup area map** (a circle around the neighborhood, never an address). Beside them, a booking panel where you **pick the pickup and return days on a calendar** built from approved loans: booked days are marked, and while you choose the return day, days past the 14-day limit or the next booking are greyed out. It works with the mouse or the arrow keys. The server checks the same rules again.
- **My listings**: create, edit and remove listings on a one-screen form: up to **five photos** (the first is the cover; move or remove any), clay category tiles and condition cards, a **pickup area** chosen on a map (or "Use my location"), a description, and a live preview of the card next to a short checklist and the publish button. The listings themselves are full-width rows: the tool, where it stands (on loan, requests waiting), then Edit and Remove. A listing can't be removed while it's lent out or booked, and the page says why. Listings waiting for an admin's review are marked as such. Removed listings stay in history.
- **My requests**: grouped by urgency (please return → borrowing now → waiting → history), as full-width rows (the buttons on the right on wide screens), each with a plain-language "what happens next" and the last reminder time for overdue loans.
- **Incoming requests**: approve, decline, cancel before pickup, mark returned. Every action is confirmed in a dialog that explains its consequences, e.g. "1 other request overlaps these dates. It will be declined automatically."
- **Loan page** with an **activity timeline**: requests, decisions, returns, "Lucia A. was notified by email", "Overdue reminder sent to you by email · 2 days ago".

**Administrators**
- A row of **summary tiles** (waiting for review, active listings, requests awaiting a reply, on loan, overdue, automation health); each opens the tab that deals with it.
- **Listing review**: a switch between **Auto-approve** (the default: listings go live straight away) and **Manual review**. With manual review on, new listings, and edits to a listing's words or photos, wait in a review queue, hidden from Browse and from requests, until an admin **approves** or **rejects** them (a rejection is a removal with a reason the owner sees). Moving the pickup area alone doesn't need a new review.
- See **all loans** (filterable, paginated), **remove any listing** with a reason the owner sees, **mark or unmark Trusted Lenders** (never themselves).
- **Hand-pick** up to 12 live listings (Admin → Listings → Pick) for the home page's "Hand-picked by our team" row. Each pick and unpick goes in the audit log; a listing that's removed or sent back to review drops out of the row.
- An **Automation** tab: configuration health (whether values are set, never the values), workflow runs with eligible/sent/failed/skipped counts, failed executions reported by n8n, the event outbox with retry state, and a **Run reminders now** button.
- An **audit log** of moderation and operational actions.

**Automation (n8n)**
1. **Loan notifications**: every request and status change becomes an outbox event in Convex, which is signed and sent to n8n. n8n verifies it, picks the recipient, claims the message in Convex, sends the email and records the result.
2. **Overdue reminders**: runs daily at 09:00 (or on demand). It fetches overdue loans from a signed Convex endpoint, emails each borrower **at most once per day**, writes each result back, and closes the run with counts.
3. **Error workflow**: any failed execution of the two workflows is reported to Convex and shown to admins.

Emails go to **Mailpit**, a local inbox that runs in Docker, so reviewers can read every message without an email provider account.

## Technology choices

| Concern | Choice | Why |
| --- | --- | --- |
| Web app | Next.js 16 (App Router, Cache Components), React 19, TypeScript | Requested. Pages are static shells; data is reactive from Convex. |
| Auth | Clerk (`@clerk/nextjs` v7) | Requested. Convex verifies Clerk's JWT on every call. |
| Backend and data | Convex | Requested. Transactions, indexes, reactive queries, a scheduler and HTTP actions remove the need for a separate API, queue or cron service. |
| Automation | n8n 3.4 (Docker), Mailpit | Requested. Mailpit makes email delivery reproducible offline. |
| Styling | Tailwind CSS v4, Lucide icons, Sonner toasts | Small, well-known, no component library lock-in. Dialogs use the native `<dialog>` element. |
| Validation | Convex validators + small hand-written rules | One validation layer at the trust boundary, with no schema library to keep in sync. |
| Tests | Vitest, `convex-test` | Runs real Convex functions in-process, including HTTP actions and the scheduler. |

**Design.** A warm, practical marketplace look, based on services people already use to borrow and rent things: Peerby (neighbor lending: a full-width illustrated street with the tagline and search in its sky, illustrated steps, cards marked "Free to borrow"), Hygglo (formerly Fat Llama), Patio tool libraries and eBay (full-width pages, multi-column footer). The clay-style art takes its cue from clay.com and was made for LendLoop ([credits](public/art/CREDITS.md); [art brief](docs/ART_BRIEF.md) for regenerating them as one matching set): the clay loop that forms the "oo" of the typeset LendLoop wordmark, a street scene that switches to a snowy version from December 1 to January 6 (with light snowfall drawn by `react-snowfall`), one object per category, three how-it-works steps, four safety icons, a neighborhood map, and scenes for empty and not-found pages. The objects and safety icons are cut out of their backgrounds, so they sit on each category's own soft tint (and the safety icons straight on the peach strip) instead of looking like pasted squares. On desktops the hero fills exactly the first screen: the tagline and search sit on plain sky, and the street scene fills the rest, pinned to the bottom edge, so the neighbors and the snowy ground always show in full and a short window only loses sky. The next section starts just below the fold. The search bar has a category picker and opens Browse with the results (visitors sign in first), as do the category tiles. Once it scrolls away, a small search bar takes the links' place in the header, as on Airbnb (on phones, a search button that opens one under the header). Below the scene come one row of category tiles with live counts, then one row of the newest tools that scrolls sideways, as on Airbnb's home page, with back and next buttons on wider screens. Members see each tool's photo there; visitors see the category art, because the public query only knows each tool's name and category. Then come how it works in three short illustrated steps (a small picture beside the words), a row of listings an admin hand-picked (hidden until there are some), a short safety strip, a "lend" banner with the clay map, and the footer. Member pages share the landing page's white header with the wordmark and the full footer, and use the same card everywhere, styled after Airbnb's: a rounded square picture with no box around it (the photo filling it edge to edge, with a soft shimmer until it loads, or the category art when there is none; the tool page shows each photo whole), a Trusted Lender pill on the picture, then the name, the category and neighborhood, and whether it's free, one card width on every page, a filter column on Browse modeled on Amazon's results page, card-shaped loading skeletons, a sticky booking panel with an availability calendar, and similar tools in a sideways row at the bottom of each tool. Listing a tool fits on one screen: four numbered cards in two columns (photos, what it is, the pickup area on a map, a description) beside a live preview of the card, a checklist and the publish button, with a burst of confetti (`canvas-confetti`, loaded only when it's needed) when a new listing goes live. The admin page opens with one slim strip of six counts, each opening the tab that deals with it. The tool page keeps the photos and details on the left and the title and booking calendar in a column that stays in view; the loan page puts the tool, its state and the dates in one header, with next steps and the activity timeline side by side. Sections of the home page fade in as they scroll into view (an IntersectionObserver and a CSS transition, no animation library). Snow, fades and confetti are all skipped for people who ask their system for reduced motion. Every list (My listings, My requests, Incoming, the admin tables) shares one look from `components/ui/list.tsx`: one card with divided rows, a 48 px picture, the name in ink and details in the small size. Text uses one scale: Tailwind's xs, sm, base and lg plus two heading sizes in the theme. Phones get a two-column grid and a bottom tab bar. Text is Open Sauce Sans (SIL Open Font License, self-hosted); copy and dates are US English. All text and background color pairs meet WCAG AA (input borders 3:1), and status is never shown by color alone. Payments are deliberately absent: LendLoop is free lending, and the brief rules payments out.

## Architecture

```mermaid
flowchart LR
  subgraph Browser
    UI["Next.js app<br/>(static shells + client views)"]
  end
  Clerk[("Clerk")]
  subgraph Convex
    API["Queries & mutations<br/>(authz in lib/functions.ts)"]
    DB[("users · tools · loans · activity<br/>automationEvents · deliveries · automationRuns")]
    OUT["outbox.deliver (action)<br/>retries + cron sweep"]
    HTTP["HTTP actions /automation/*<br/>(HMAC verified)"]
  end
  subgraph n8n["n8n (Docker)"]
    W1["Loan notifications"]
    W2["Overdue reminders<br/>daily 09:00"]
    W3["Error workflow"]
  end
  Mail[("Mailpit / SMTP")]

  UI -- "sign in" --> Clerk
  UI -- "Clerk JWT · reactive queries" --> API
  API --> DB
  API -- "same transaction" --> OUT
  OUT -- "signed POST" --> W1
  W1 & W2 & W3 -- "signed requests" --> HTTP
  HTTP --> DB
  W1 & W2 --> Mail
```

How one notification moves through the system:

```mermaid
sequenceDiagram
  participant L as Lender (browser)
  participant C as Convex
  participant N as n8n
  participant M as Mailpit
  L->>C: approve(loanId)
  Note over C: one transaction: loan → approved,<br/>timeline entry, outbox event,<br/>scheduled delivery
  C->>N: POST /webhook/lendloop/loan-events (HMAC signed)
  N->>N: verify signature over raw body, timestamp ≤ 5 min
  N->>C: POST /automation/deliveries/claim (signed)
  C-->>N: { proceed: true }
  N->>M: send email to borrower
  N->>C: POST /automation/deliveries/result (signed)
  N-->>C: 200 (or 502 → Convex retries with backoff)
```

**Request flow.** Next.js serves static page shells. Client components subscribe to Convex queries over a WebSocket, so lists update live when another member acts. Clerk issues a short-lived JWT and `ConvexProviderWithClerk` passes it to Convex, which verifies it against Clerk's JWKS. The proxy (`proxy.ts`) runs `clerkMiddleware()` to keep sessions fresh and does no path matching, following Clerk's guidance to move to resource-based checks. The member area sends signed-out visitors to `/sign-in` on the client. Neither is a security boundary: Convex checks every call.

**Data model** (`convex/schema.ts`). `users` stores the role and trust flag. `tools` are never hard-deleted (status `listed`, `in_review` or `removed`); `listingPhotos` holds each listing's photos in order (the first is also kept on the tool as its cover), and `appSettings` holds the listing review mode. `loans` are requests and loans in one table, with a status and close reason. `activity` holds loan timelines and the admin audit log. `automationEvents` is the outbox. `deliveries` holds one row per message n8n wants to send, keyed for idempotency. `automationRuns` holds reminder runs and reported n8n failures. Every query uses an index; no query scans a whole table.

**Loan lifecycle** (`convex/lib/lifecycle.ts`):

```mermaid
stateDiagram-v2
  [*] --> pending: borrower requests
  pending --> approved: lender approves
  pending --> declined: lender declines / dates taken
  pending --> cancelled: borrower withdraws / listing removed
  approved --> cancelled: either side, before pickup only
  approved --> returned: lender marks returned (after pickup)
```

"Overdue" (approved and the end date has passed) and "expired" (pending and every requested day has passed) are **derived from dates**, not stored, so they can't go stale. Until the lender marks it returned, an overdue loan still **holds the tool**: nobody can book it for today, and the lender can't approve another loan for it until they've marked the late one returned (`heldRange` in `convex/lib/dates.ts`). The same pure functions decide which transitions the server accepts **and** which buttons the UI shows. Queries return an `actions` array per loan, so the interface never offers something the backend will refuse.

**Dates.** Loans use calendar dates (`YYYY-MM-DD`) rather than timestamps. "12–14 Dec" has no time of day, overlap checks become string comparisons, and there are no daylight-saving bugs. The server's "today" is the UTC date, with one day of tolerance on request start dates so people in any timezone can book "today".

## Run it locally

**Prerequisites:** Node.js ≥ 20.9 (tested on 24), Docker Desktop, a free [Clerk](https://dashboard.clerk.com) application. A Convex account is optional, since Convex can run a local deployment.

### 1. Install and start Convex

```bash
npm install
npx convex dev            # first run: choose a local deployment (simplest), or a cloud dev deployment
```

This writes `CONVEX_DEPLOYMENT`, `NEXT_PUBLIC_CONVEX_URL` and `NEXT_PUBLIC_CONVEX_SITE_URL` to `.env.local`. Keep it running in its own terminal: it pushes functions on every save. The first push stops with "CLERK_JWT_ISSUER_DOMAIN is not set". Step 2 fixes that.

> **Local or cloud?** With a *local* deployment, Convex runs on your machine and reaches n8n at `localhost:5678`, and n8n reaches Convex at `host.docker.internal:3211`. With a *cloud* deployment, n8n reaches Convex at `https://<name>.convex.site`, but Convex can't reach `localhost`. Expose n8n with a tunnel (e.g. `cloudflared tunnel --url http://localhost:5678`) and use that URL for the webhook variables below.

### 2. Configure Clerk

1. In the [Clerk dashboard](https://dashboard.clerk.com), create an application (email and/or Google sign-in). Under **User & authentication → User model**, make **first and last name required**, so members appear as "Maya C." rather than an email address. Then link it and pull its development keys into `.env.local`:
   ```bash
   npx -y clerk@latest link --app <app_id>
   npx -y clerk@latest env pull          # adds the Clerk keys, keeps the Convex values
   ```
2. **Let Convex trust Clerk's tokens.** Create a JWT template named `convex`. `ConvexProviderWithClerk` requests it automatically. It carries only the claims LendLoop uses:
   ```bash
   npx -y clerk@latest api /jwt_templates --yes -d '{"name":"convex","lifetime":60,"claims":{"aud":"convex","name":"{{user.full_name}}","given_name":"{{user.first_name}}","family_name":"{{user.last_name}}","email":"{{user.primary_email_address}}","email_verified":"{{user.email_verified}}"}}'
   ```
   (Dashboard alternative: **JWT templates → New → Convex**.)
3. Point Convex at your Clerk instance's issuer, the Frontend API URL. It's the `issuer` in `https://<slug>.clerk.accounts.dev/.well-known/openid-configuration`:
   ```bash
   npx convex env set CLERK_JWT_ISSUER_DOMAIN https://<slug>.clerk.accounts.dev
   ```

### 3. Configure automation

```bash
npx convex env set LENDLOOP_APP_URL http://localhost:3000
npx convex env set N8N_LOAN_EVENTS_WEBHOOK_URL http://localhost:5678/webhook/lendloop/loan-events
npx convex env set N8N_REMINDERS_WEBHOOK_URL   http://localhost:5678/webhook/lendloop/reminders-run
npm run secrets      # generates both HMAC secrets, stores them in Convex and in n8n/.env, prints neither
```

Then set where n8n can reach Convex in `n8n/.env`:

```bash
LENDLOOP_CONVEX_SITE_URL=http://host.docker.internal:3211   # local Convex deployment
# LENDLOOP_CONVEX_SITE_URL=https://<name>.convex.site       # cloud deployment
```

### 4. Start n8n and the app

```bash
npm run n8n:up       # n8n on http://localhost:5678, Mailpit on http://localhost:8025
npm run dev          # http://localhost:3000
```

The first `n8n:up` takes about 30 seconds: a bootstrap container initialises n8n, creates the credentials, imports and **publishes** all three workflows. Open <http://localhost:5678> and create the local n8n owner account to look at them.

### 5. Add demo data and an admin

```bash
npm run seed                                                    # fictional neighbors, 11 tools, loans in every state, demo photos
# sign in to http://localhost:3000 once, then:
npx convex run seed:linkAccount '{"email":"you@example.com"}'   # gives your account things to do
npx convex run users:setRole '{"email":"you@example.com","role":"admin"}'
```

## Deployment

The live demo runs on free tiers:

| Piece | Where | How it's deployed |
| --- | --- | --- |
| Next.js app | Vercel (Hobby) | Every push to `main` builds with `npx convex deploy --cmd 'npm run build'` (see `vercel.json`) |
| Convex backend | Convex cloud, production deployment | Pushed by that same build, using `CONVEX_DEPLOY_KEY` (a Vercel env var, Production only) |
| Auth | Clerk development instance | Clerk keys in Vercel; `CLERK_JWT_ISSUER_DOMAIN` in Convex |
| Automation | n8n + Mailpit in local Docker | Not exposed publicly (see below) |

**Why n8n isn't hosted.** No free n8n host offers persistent storage: Render's free tier sleeps and has no disk, and Railway and n8n Cloud are trials. On the live site, loan events are still recorded. With no webhook configured they fail fast with "Automation isn't configured", visible in **Admin → Automation**, and can be retried later. To connect automation to the live site, for an interview demo or permanently:

1. In `n8n/.env`, set `LENDLOOP_CONVEX_SITE_URL=https://agreeable-civet-83.convex.site`, add a fresh pair of secrets, and run `npm run n8n:up`.
2. Expose n8n, e.g. with `cloudflared tunnel --url http://localhost:5678` (free, temporary URL), or host it on a VM.
3. In the Convex dashboard (production → Settings → Environment Variables), set `N8N_LOAN_EVENTS_WEBHOOK_URL`, `N8N_REMINDERS_WEBHOOK_URL`, `CONVEX_TO_N8N_SECRET` and `N8N_TO_CONVEX_SECRET` to match.

**Admin on the live site:** sign in once, then run `users:setRole` from the Convex dashboard (production → Functions) with `{"email": "you@…", "role": "admin"}`.

**Demo photos on the live site:** `npx convex run seed:attachDemoPhotos --prod` (it fetches `/demo/*.jpg` from the deployed app; safe to repeat).

**Previews:** only Production has a deploy key, so preview builds fail by design instead of writing to the production database. Add a Convex *preview* deploy key to enable them.

## Environment variables

**Next.js (`.env.local`)**

| Name | Purpose |
| --- | --- |
| `NEXT_PUBLIC_CONVEX_URL`, `NEXT_PUBLIC_CONVEX_SITE_URL`, `CONVEX_DEPLOYMENT` | Written by `npx convex dev`. |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` | Clerk keys. The secret key is only used server-side by the proxy. |
| `NEXT_PUBLIC_CLERK_SIGN_IN_URL`, `NEXT_PUBLIC_CLERK_SIGN_UP_URL` | `/sign-in`, `/sign-up`, so the proxy redirects to LendLoop's own pages. |

**Convex (`npx convex env set …`, never in the browser bundle)**

| Name | Purpose |
| --- | --- |
| `CLERK_JWT_ISSUER_DOMAIN` | Clerk Frontend API URL; Convex validates JWTs against it. |
| `LENDLOOP_APP_URL` | Base URL for links in emails. |
| `N8N_LOAN_EVENTS_WEBHOOK_URL` | n8n "loan notifications" webhook. |
| `N8N_REMINDERS_WEBHOOK_URL` | n8n "run reminders now" webhook (optional; the button is disabled without it). |
| `CONVEX_TO_N8N_SECRET` | HMAC key Convex signs outgoing requests with (≥ 32 chars). |
| `N8N_TO_CONVEX_SECRET` | HMAC key Convex verifies incoming requests with (≥ 32 chars). |
| `N8N_TO_CONVEX_SECRET_PREVIOUS` | Optional: also accepted during a rotation. |

**n8n (`n8n/.env`, read by `n8n/docker-compose.yml`)**

| Name | Purpose |
| --- | --- |
| `LENDLOOP_CONVEX_SITE_URL` | Where n8n reaches Convex HTTP actions. The only LendLoop value in the n8n runtime container. |
| `LENDLOOP_CONVEX_TO_N8N_SECRET`, `LENDLOOP_N8N_TO_CONVEX_SECRET` | Read **only by the bootstrap container**, which stores them as encrypted n8n credentials. |
| `GENERIC_TIMEZONE` | Timezone of the 09:00 schedule (default UTC). |
| `LENDLOOP_SMTP_*` | Optional real SMTP server instead of Mailpit. |

Nothing in this repository contains a secret: `.env*` files are git-ignored (except the examples), and the workflow JSON references credentials by id only. A test fails if a workflow file contains anything that looks like a key.

## n8n: import, activate, trigger

`npm run n8n:up` does everything. `n8n/bootstrap.sh` runs in a one-shot container before n8n starts:

1. On a fresh volume, starts n8n once so it can create its encryption keys (n8n 3.x only creates them on `start`), then stops it.
2. Imports three credentials from `n8n/.env`: *LendLoop · Convex→n8n verification key*, *LendLoop · n8n→Convex signing key* (both n8n **Crypto** credentials) and *LendLoop · SMTP (Mailpit)*.
3. Imports `n8n/workflows/*.json` (overwriting by fixed id) and **publishes** all three. Error workflows must be published in n8n 3.x too, or failures aren't routed to them.

Re-running `npm run n8n:up` re-applies the repository's workflows and the secrets in `n8n/.env`. This is also how a rotated secret is applied. Edits made in the n8n editor are overwritten, so export them first:
`docker compose -f n8n/docker-compose.yml exec n8n n8n export:workflow --id=LendLoopNotify01 --output=/tmp/w.json`.

**Manual import, without the bootstrap:** create the three credentials above in the n8n UI (Crypto → *Hmac Secret*; SMTP host `mailpit`, port `1025`, no auth, *Disable STARTTLS*), import the three JSON files with **Import from file**, and publish them.

**Triggering the scheduled workflow without waiting a day:**
- LendLoop **Admin → Automation → Run reminders now** sends a signed request to the workflow's webhook trigger, or
- open *LendLoop · Overdue reminders* in n8n and click **Execute workflow** (manual trigger).

**Response codes Convex relies on** (Loan notifications workflow): `200` handled or already handled · `401` bad signature · `400` bad payload · `409` the same message is in progress elsewhere · `502` sending failed (Convex retries).

## Demo administrator and demo data

There's no way to become an admin from the app. `users.ensureCurrent` takes no arguments, and role and trust are written only by admin-only mutations or by **internal** functions that only someone with deploy access can run:

```bash
npx convex run users:setRole '{"email":"you@example.com","role":"admin"}'          # add --prod for production
```

The change is recorded in the audit log. No shared admin password is published and there's no "demo login" backdoor.

**Reviewers on the live demo:** sign in once with any account, then ask the maintainer to make it an admin. It's the same audited `users:setRole`, run from the Convex dashboard, so no one gets admin rights without someone who has deploy access.

`npm run seed` (`seed:demo`) creates five fictional neighbors (`example.com` addresses; they can't sign in), ten tools (cordless drill, pressure washer, camping tent, electric sander, garden trimmer, folding ladder, …), each with a rough pickup area in a Portland, Oregon neighborhood, and loans in every state: pending, approved upcoming, active, **overdue** (ended three days ago), returned, declined and withdrawn. Dates are relative to the day you seed. Seeding writes rows directly and **never sends notifications**.

Demo photos are public-domain or CC0 images in [`public/demo`](public/demo/CREDITS.md). After seeding, `seed:attachDemoPhotos` fetches them from `LENDLOOP_APP_URL` into Convex storage, so the app must be running. If it wasn't, run `npx convex run seed:attachDemoPhotos` again; until then those listings show their category illustration. A database seeded with an older version of this file can be brought up to date with `npx convex run seed:refreshDemoListings` (it adds pickup areas and removes demo listings that are no longer in the seed).

`seed:linkAccount` gives a signed-in account a listing with **two overlapping requests** (approve one to see the other auto-declined), an **overdue** loan (so the reminder workflow emails you) and an upcoming loan.

## Authorization and security

**Every Convex function assumes it's being called directly by a hostile client.**

- **Identity comes only from the verified JWT.** No function takes a user id, role or owner id from the client as proof of anything. `convex/lib/functions.ts` defines `userQuery`/`userMutation`/`adminQuery`/`adminMutation`. A handler built with them can't run without a provisioned user, and admin builders check the **stored** role.
- **Ownership checks live in the mutation**, and "not yours" returns the same `NOT_FOUND` as "doesn't exist", so ids can't be probed. Only the lender can approve, decline or mark returned. Only participants (and admins) can read a loan.
- **Public data is shaped explicitly.** `tools.listPublic` builds `{ name, category }` field by field; adding a column to `tools` can't leak through it. Members see other members as "Maya C." and never see emails. Availability shown to others never reveals *who* has a tool or that a loan is overdue.
- **Roles can't be self-assigned.** `ensureCurrent` accepts no arguments (extra fields are rejected by the validator). Trust is admin-only, and admins can't change their own trust status.
- **Consistent errors.** Expected failures throw `ConvexError({ code, message })` with a message for people. Unexpected errors are left unwrapped, so Convex redacts them in production.
- **Input validation** happens on the server for every field: lengths, enumerations via validators, real calendar dates, loan length ≤ 14 days, ≤ 90 days ahead. There are abuse limits: ≤ 10 open requests per borrower, ≤ 30 active listings per owner.
- **Auditable operations.** Listing removals (with reason), approvals, review-mode changes, trust changes, role changes, automation retries and manual reminder runs are written to `activity` with audience `admin`.
- **Listing photos** (`convex/photos.ts`, `lib/photo.ts`). Up to five per listing. The browser scales each photo to at most 1600 px and re-encodes it as WebP (JPEG where the browser can't write WebP, such as Safari), stepping the quality down until it fits about 450 KB, so a 12 MB phone photo usually uploads as a few hundred KB. Re-encoding also strips EXIF metadata such as the GPS location phones embed. Uploads need a session and a single-use URL. The server checks type (JPEG, PNG, WebP) and size (≤ 5 MB) before a listing may point at a file, and refuses a file already attached to another listing, so nobody can take over, or later delete, someone else's photo. Clients only ever receive file URLs, never storage ids. A daily cron deletes uploads no listing uses. Photos are members-only: the public query still returns name and category only.
- **Pickup areas** (`convex/lib/location.ts`). A listing stores a neighborhood name and a map point rounded to two decimals, a grid about 1.1 km across, so the database never holds a precise spot. The form rounds the point in the browser and the server rounds it again, whatever the client sends. Members see a circle about a cell wide; the exact spot is arranged after approval. The public query still returns name and category only. Map tiles come from OpenStreetMap (no key; fine for a demo's light traffic), and the `Permissions-Policy` header allows geolocation for this site only, for "Use my location".
- **Minimal logging.** Server logs record *that* a signature failed and why (expired, bad signature), never payloads or secrets. Error text from SMTP or n8n is sanitised (emails and long tokens masked, truncated) before it's stored or shown.

| Function group | Who can call it |
| --- | --- |
| `tools.listPublic`, `tools.listHandPickedPublic` | Anyone (name + category only) |
| `tools.browse/get/mine/handPicked`, `loans.myRequests/incoming/get/navCounts` | Signed-in members; data scoped to the caller |
| `tools.create/update/remove`, `photos.generateUploadUrl`, `loans.request/approve/decline/cancel/markReturned` | Signed-in members; ownership/participant checks inside |
| `admin.*` | Admins (stored role) |
| `users.setRole`, `seed.*`, `outbox.*`, `deliveries.*`, `automationRuns.*`, `photos.cleanupOrphans` | Internal only: CLI/dashboard with deploy access, or other server functions |
| `/automation/*` HTTP routes | n8n only, with a valid HMAC signature |

## Request signing, retries and idempotency

**Signing scheme** (`convex/lib/signing.ts`; the same algorithm in n8n):

```
X-LendLoop-Timestamp: <unix seconds>
X-LendLoop-Signature: v1=<hex HMAC-SHA256(secret, "<timestamp>.<raw body>")>
```

- **Exact bytes.** The sender serialises JSON once and sends that string. The receiver verifies the **raw** body before parsing. In n8n, the Webhook node's *Raw Body* option keeps the received bytes; a Code node rebuilds `timestamp.rawBody`, and the HMAC itself is computed by n8n's Crypto node from a credential. Nobody re-serialises JSON and hopes it matches.
- **Purpose binding.** Every body has a `purpose` (`loan.event`, `delivery.claim`, `overdue.fetch`, …) that the receiving endpoint requires, so a valid signature for one endpoint can't be replayed against another.
- **Replay window.** Timestamps more than 5 minutes off are rejected. State-changing endpoints are idempotent on stable keys, so a replay inside the window does nothing.
- **Constant-time comparison.** `crypto.subtle.verify` in Convex, `crypto.timingSafeEqual` in n8n.
- **One secret per direction.** Leaking n8n's signing key doesn't let anyone forge Convex's requests to n8n, and vice versa.
- **Fail closed.** If a secret is missing or shorter than 32 characters, Convex answers `503`, never "unsigned OK".
- **Rotation.** n8n→Convex: set the new value as `N8N_TO_CONVEX_SECRET` and the old one as `N8N_TO_CONVEX_SECRET_PREVIOUS`, update `n8n/.env`, run `npm run n8n:up`, then remove the previous value. Convex→n8n: change both sides with `npm run secrets`. Events rejected during the gap are retried by the outbox, so none are lost.

**Reliability**

- **Transactional outbox.** A loan mutation writes the change, the timeline entry and an `automationEvents` row, and schedules delivery, all in **one transaction**. If it rolls back nothing is sent; if it commits the event is durable even when n8n is down. Network calls happen only in the `outbox.deliver` **action**, never in a mutation. The outbox stores **references**; the minimal payload is assembled at send time, so no copies of personal data pile up in it.
- **Retries with backoff.** 30 s, 2 min, 10 min, 30 min, 2 h: six attempts in total, then the event is marked **failed** (never dropped) and shown to admins with a **Retry** button. A cron job every 5 minutes re-queues attempts that never reported back (e.g. the action crashed).
- **Idempotent delivery.** Before sending, n8n **claims** a key in Convex: the event id for notifications, `reminder:<loanId>:<date>` for reminders. A key that's already sent is refused (`already_sent`). One that's being sent is refused while its 5-minute lease lasts (`in_progress` → n8n answers `409` → Convex retries later). Results are recorded once; repeats return `duplicate`.
- **Reminders**: at most **one successful reminder per loan per day**, and at most 3 attempts per loan per day. Each run re-reads eligibility (approved, end date before today, no reminder sent today). A loan returned between fetch and claim is skipped (`loan_closed`). Concurrent or repeated runs can't double-send. Runs are recorded with eligible/sent/failed/skipped counts; a run that never finishes stays visibly "running".
- **Failure visibility.** n8n retries flaky steps itself (HTTP nodes 3×, SMTP 2×). Email failures go to an error output and are recorded as failed deliveries. Any unexpected workflow error triggers the **error workflow**, which sends a signed, minimal report to Convex.

**What isn't guaranteed: exactly-once email.** SMTP has no idempotency key. If n8n sends an email and crashes *before* recording the result, the claim lease expires and a retry sends it again. The window is a few seconds wide; the design is *at-least-once with deduplication*, which is the honest promise for email. Duplicates caused by retries, replays and overlapping runs are prevented; this crash window isn't.

## Testing

```bash
npm run check        # typecheck (app + Convex) + lint + tests
npm run build        # production build
```

**84 tests** in `tests/`, run against the real Convex functions with `convex-test`:

| File | Covers |
| --- | --- |
| `authorization.test.ts` | Anonymous users get name + category only; no member function works without a session; owners only can edit/remove listings (same error as missing ids); loans visible only to participants and admins; no emails or full names leak; role/trust can't be self-assigned; admin-only functions reject members; admins can moderate, can't self-trust; admin removal keeps an in-progress loan open; owners can't remove a lent-out tool; the hand-picked row shows visitors name and category only, and only admins can hand-pick, and only live listings. |
| `loans.test.ts` | Invalid dates (reversed, past, too long, too far ahead, impossible dates, wrong format); self-borrowing; overlap with approved loans; duplicate requests; removed listings; only the lender decides; auto-decline of overlapping requests; **two concurrent approvals → exactly one succeeds**; invalid and repeated transitions; cancel only before pickup; derived overdue state and per-side actions; an overdue, unreturned loan blocks today and later approvals until it's marked returned; timeline and outbox entries for every change. |
| `automation.test.ts` | HTTP endpoints reject unsigned, wrongly signed, expired and cross-purpose requests, and fail closed without a secret; overdue fetch returns only overdue, unreturned loans with minimal fields; **one reminder per loan per day across repeated and concurrent runs**; returned-between-fetch-and-claim is skipped; bounded reminder retries with sanitised errors; lease expiry; outbox delivers a signed minimal payload (no notes, no tokens), retries with backoff to a visible failure, recovers via admin retry, fails fast when automation isn't configured; duplicate deliveries are deduplicated; crashed attempts are swept; workflow error reports are sanitised. |
| `n8n-workflows.test.ts` | Runs the **actual Code-node JavaScript from the exported workflow JSON** against requests signed by Convex's signing module (and the reverse), so both sides provably agree on the signed bytes; the exports contain no secrets; every Convex call is sent raw and signed; webhooks verify raw bodies; error routing is configured. |
| `location.test.ts` | Pickup points are rounded to about a kilometer on create and update, whatever the client sends; an update without a location keeps the old one; empty neighborhood names and points off the map are refused; members see the area, and the public query still has name and category only. |
| `photos.test.ts` | Only JPEG/PNG/WebP under 5 MB can be attached; a member can't attach (and so can't later delete) a photo that belongs to someone else's listing; at most five photos, no duplicates, kept in order with the first as the cover; only the owner gets the refs used to edit them; reordering, keeping and dropping photos by ref deletes dropped files, while saving without a photo field keeps them; covers saved before multi-photo listings still edit; uploads need a session; unattached uploads are cleaned up; the public query never includes photos. |
| `review.test.ts` | Auto-approve by default; with manual review on, new listings are hidden from the public list, Browse, the tool page and requests until an admin approves them, while the owner and admins still see them; edits to words re-enter review but moving the pickup area doesn't; rejecting is a removal with a reason the owner sees; waiting listings count towards the listing limit; only admins can change the mode, approve or read the summary; turning review off leaves waiting listings in the queue. |
| `signing.test.ts` | Round trip, tampering (even whitespace), wrong secret, ±5-minute window, malformed headers, rotation, weak or missing secrets. |

**End-to-end against real n8n.** Beyond the unit tests, the full loop was run with the Docker stack in this repo and a local Convex deployment. Requests and approvals produced the right emails in Mailpit. A replayed delivered event returned `already_sent` with no second email. Wrong-secret, tampered, stale and unsigned calls got `401`; a valid signature with the wrong purpose got `400`. Two reminder runs on the same day sent one reminder. A two-borrower run personalised each email. With Mailpit stopped, the event was retried and delivered once after recovery. A deliberately crashing event was reported by the error workflow. See [`docs/IMPLEMENTATION_REPORT.md`](docs/IMPLEMENTATION_REPORT.md) for the exact results.

**Real Clerk sign-in, end to end.** Headless Chrome signed in through Clerk's own UI on a Clerk development instance, including new-device email verification. It landed on Browse with member data loaded from Convex through the Clerk JWT; the Convex profile received the name and email claims. A borrow request made in that session produced the lender's email via n8n and a "was notified by email" timeline entry.

## Reproducing the automation flows

**Through the UI:** as a demo neighbor can't sign in, use two real accounts (or `seed:linkAccount`). Request a tool, approve it, decline it, cancel, or mark it returned. Each produces an email in Mailpit (<http://localhost:8025>) and a "was notified by email" entry in the loan's activity timeline. For reminders, use **Admin → Automation → Run reminders now** and watch the run row appear.

**From the CLI, without a browser.** `--identity` runs a function as a given user. It needs deploy access to the Convex project, so it isn't a way around authentication:

```bash
TOM='{"tokenIdentifier":"demo|tom","subject":"tom","issuer":"demo"}'
npx convex run tools:browse '{}' --identity "$TOM"                       # pick a tool id
npx convex run loans:request '{"toolId":"<id>","startDate":"2026-12-20","endDate":"2026-12-21"}' --identity "$TOM"
# → an email to the tool's owner appears in Mailpit within a second
```

**Failure and recovery:** `docker compose -f n8n/docker-compose.yml stop n8n`, make a request, watch **Admin → Automation** show the event queued with its next attempt time, `npm run n8n:up`, and watch it become "Processed by n8n".

## Engineering decisions and trade-offs

- **Convex owns the retry policy; n8n owns presentation and delivery.** Retries, backoff and dead-lettering live in one place (the outbox), close to the data and covered by tests. n8n stays a readable "verify → compose → claim → send → record" pipeline. Splitting retry logic across both would make failures harder to reason about.
- **A synchronous webhook with meaningful status codes** rather than "accept and forget". Convex knows whether the message went out, and the outbox's retries cover n8n restarts, SMTP outages and bad deploys. The cost is that a slow SMTP server can outlast Convex's 15 s timeout. The claim lease makes that safe (the retry gets `409` instead of sending twice).
- **Claim before send** rather than "record after send". It's the simplest design that stops duplicates from retries and overlapping runs, and it narrows the remaining risk to a crash between sending and recording, which is documented.
- **Secrets in n8n credentials, not environment variables.** The HMAC keys live in n8n's encrypted credential store and are used by the Crypto node. The n8n runtime container has no secret in its environment, so `$env` access, needed for the non-secret Convex URL, exposes nothing sensitive.
- **Soft removal of listings** instead of deletion: loans, timelines and audit entries keep pointing at real rows. Owners can't remove a tool that's out or booked. Admins can, and that cancels what hasn't started while keeping in-progress loans open.
- **Derived states** (overdue, expired) instead of cron-maintained statuses: nothing to drift, nothing to backfill.
- **Calendar dates in UTC** instead of per-user timezones: simpler and correct for "pick up on the 12th". A neighborhood-level timezone setting is a sensible next step.
- **Auto-declining overlapping requests on approval.** Borrowers get a clear answer instead of a request that can never be approved.
- **No component library.** A dozen small components (button, dialog, fields, badges) are easier to audit for accessibility than a dependency tree. The native `<dialog>` gives focus trapping and Escape handling for free.
- **The admin role is stored in Convex, not in Clerk metadata.** One source of truth, checked where the data lives, and changeable only via an audited internal function.
- **Error screens instead of a crash.** `app/error.tsx`, `app/(app)/error.tsx` and `app/global-error.tsx` catch anything thrown while rendering. A lapsed session offers "Sign in again"; a tab left open across a deploy (Convex functions or JavaScript chunks it no longer finds) offers "Reload"; anything else offers "Try again".
- **Caching.** The landing page and member page shells are prerendered and served from Vercel's CDN; the hero picture is chosen in a `"use cache"` function that refreshes daily, so the winter scene appears on its own. JavaScript chunks and resized images are served `immutable` for a year. Live data never passes through these caches: it comes from Convex over a WebSocket.

## Known limitations

- The demo runs on a Clerk **development** instance (it shows Clerk's development banner). Production needs a Clerk production instance on a domain you own.
- Email is the only channel, and email delivery is at-least-once (see above).
- "Today" is the UTC date; a borrower in UTC−10 sees a loan become overdue a few hours early.
- The outbox processes events independently, so with retries a "returned" email could in theory arrive before a delayed "approved" email for the same loan. Each email reads correctly on its own.
- Reminder runs handle up to 100 overdue loans each; any more are picked up by the next run.
- Lists show the newest 100–200 items, except admin loans, which are paginated.
- Mailpit keeps messages in memory; restarting it empties the inbox.
- The bootstrap re-imports workflows on every `n8n:up`, overwriting edits made in the n8n editor.

## Before running this at scale

This is a well-built prototype, not an operated service. Before real users, I'd add:

- **Monitoring and alerting**: alert on failed outbox events, failed deliveries, runs left "running", and spikes in 401s on `/automation/*`. Ship Convex and n8n logs to a central store (e.g. Datadog), and track errors with Sentry.
- **n8n in production mode**: Postgres instead of SQLite, queue mode with workers, HTTPS, SSO for the editor, an explicit `N8N_ENCRYPTION_KEY` from a secret manager, backups, and version-controlled workflows deployed via CI rather than edited live.
- **A real email provider** with domain authentication (SPF/DKIM/DMARC), bounce handling and, ideally, an idempotency key on the provider's API, which closes the at-least-once gap.
- **A Content-Security-Policy** (Clerk and Convex origins allow-listed) on top of the baseline security headers already set in `next.config.ts`.
- **Rate limiting** per user and per IP (e.g. the Convex rate-limiter component) on requests and listing creation, plus bot protection on sign-up.
- **Secrets** in a managed secret store, rotated on a schedule using the dual-secret support already in place.
- **Data lifecycle**: retention for activity, deliveries and n8n executions (n8n is set to 7 days here); account deletion and export; backups with tested restores.
- **CI/CD**: `npm run check` and the build on every PR, preview deployments with separate Convex/Clerk/n8n environments, and an end-to-end Playwright suite using Clerk's testing tokens.
- **Security testing**: a dependency audit, a threat-model review of the HTTP endpoints, load tests on browse and approval, and a pen test before launch.
- **Incident response**: runbooks for "n8n down", "secret leaked" (rotate both directions) and "bad email sent", plus an on-call owner.
- **Maps at scale**: a paid tile provider instead of OpenStreetMap's volunteer-run servers, and distance sorting ("near me") once members can save a home area.
- **Product**: neighborhood scoping, in-app notifications and messaging between borrower and lender are the natural next features, and were left out on purpose. Manual review lets admins check listings by hand; a public launch would add automated image and text screening in front of it, and serve photos through an image CDN at the size each page needs.

## Applying the same principles to a clinical platform

LendLoop holds nothing sensitive, but the same habits carry over to clinician training or research software:

- **Least privilege, enforced at the data layer.** Roles like trainee, trainer, site admin and sponsor would be checked in every backend function, as `adminQuery`/`userQuery` do here, with tenant (organisation or study) scoping added to every index and query.
- **Data minimisation across integrations.** Automation would receive **ids and purposes, not records**. Here n8n gets first names and an email address only because it must address a message. With patient or trainee data, n8n would receive an opaque id and a link, and the message would say "you have a new item in the platform" rather than include clinical detail.
- **Signed, purpose-bound, replay-limited service calls** and **one secret per direction**, exactly as here.
- **Audit trails** for every privileged action, append-only and reviewable, and, for regulated work, access logs for *reads* of sensitive records too.
- **Sanitised logs and error messages**, with retention limits on automation execution data (here: emails masked, 7-day n8n pruning).
- **No compliance claims from code alone.** These measures don't make a system HIPAA- or GDPR-compliant. That also needs Business Associate Agreements (or DPAs) with every vendor that touches protected data (auth, database, automation host, email), a documented risk assessment, encryption and key-management policies, access reviews, breach notification procedures, workforce training and regular audits. Some vendors here may not offer the required agreements on all plans. Checking that is part of choosing the stack, not an afterthought.

## Repository layout

```
app/                     Next.js routes: landing, sign-in/up, (app)/… member area, admin
components/              UI primitives (ui/), feature components (tools/, loans/, admin/, landing/)
lib/                     Formatting, error messages, copy for loan states, small hooks
proxy.ts                 Clerk proxy (optimistic redirect only)
convex/
  schema.ts              Tables and indexes
  lib/                   auth, function builders, lifecycle, dates, signing, validators, sanitising
  users.ts tools.ts loans.ts admin.ts photos.ts      Public API
  outbox.ts deliveries.ts automationRuns.ts http.ts crons.ts   Automation backbone
  seed.ts                Demo data (internal)
n8n/
  docker-compose.yml     n8n + bootstrap + Mailpit
  bootstrap.sh           Creates credentials, imports and publishes workflows
  workflows/             Exported workflow JSON (no secrets)
scripts/generate-secrets.sh
public/art/              Clay art and logo made for LendLoop (see CREDITS.md)
public/demo/             Public-domain demo photos (see CREDITS.md)
tests/                   Vitest + convex-test suites
docs/                    Implementation report, screenshots
```
