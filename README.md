# visa

Multi-user relocation roadmap platform. Generates personalized relocation checklists,
financial trackers, and visa roadmaps for remote workers relocating under Digital Nomad
Visa programs. Ships with the Philippines → Spain DNV route; the architecture supports
additional origin/destination/visa combinations as seed data only.

Every user gets an isolated, personalized experience driven by their onboarding profile.
All queries are user-scoped — users never see each other's data.

## Stack

Next.js 14 (App Router) · Tailwind CSS · Turso (LibSQL) · Drizzle ORM · Better Auth · Vercel

## Setup

```bash
npm install

# 1. Create a Turso database (optional — omit for a local SQLite file)
turso db create visa
turso db show visa
turso db tokens create visa

# 2. Configure the environment
cp .env.example .env.local
#   TURSO_DATABASE_URL / TURSO_AUTH_TOKEN — omit both to use file:./local.db
#   BETTER_AUTH_SECRET — openssl rand -hex 32

# 3. Push the schema
npm run db:push

# 4. Seed the shared reference data (country configs + task templates)
npm run db:seed

# 5. Run
npm run dev
```

Deploy with `vercel deploy`, add the same environment variables in the Vercel dashboard,
then run the seed once against production (`turso db shell visa` or the Turso dashboard).

## Scripts

| Script | Purpose |
|---|---|
| `npm run dev` | Local dev server |
| `npm run build` / `start` | Production build and serve |
| `npm run db:push` | Push the Drizzle schema to the database |
| `npm run db:generate` / `db:migrate` | Generate and apply SQL migrations |
| `npm run db:studio` | Drizzle Studio |
| `npm run db:seed` | Seed `country_configs` + `task_templates` (idempotent) |
| `npm run db:check` | Name the connected database and render every account's data path |
| `npm run db:migrate:roadmaps` | One-off `user_settings` → `roadmaps` migration (idempotent) |

## Layout

```
app/
  (auth)/            login, register
  (onboarding)/      5-step wizard, new users only
  (dashboard)/       dashboard, phases, finances, deadlines, resources, spain-setup
  api/               auth, onboarding, tasks, savings, settings
components/          auth, onboarding, dashboard, phases, finances, deadlines, ui
lib/
  db/                schema, client, seed data
  tasks.ts           task template engine (profile filtering + phase grouping)
  finance.ts         cash flow, budget, income preview, one-time costs, projection
  deadlines.ts       deadlines derived from the user's target dates
  resources.ts       reference links filtered by journey profile
  spain-setup.ts     post-arrival milestone checklists
  validate.ts        request-body whitelists for settings writes
```

## How personalization works

`task_templates` is shared reference data keyed by `(originCountry, destinationCountry,
visaType)`. `lib/tasks.ts` loads the templates for a user's journey, drops any whose
`requiresPets` / `requiresPartner` / `requiresContractor` flag doesn't match the profile,
and merges the user's rows from `tasks` for completion state. Users never get a copy of
the templates, so editing seed data updates every user's roadmap at once.

Adding a route (e.g. PH → PT D8) means inserting into `country_configs` and
`task_templates` — no code changes.

## Auth and onboarding routing

`middleware.ts` handles the auth redirects and reads an `onboarding_completed` cookie as
a fast path, since middleware can't query the database. The dashboard layout re-checks
against the DB and is authoritative; `GET /api/onboarding` re-issues the cookie for a user
who already onboarded but arrives without it (new device, cleared cookies).

## Roadmaps

A user may hold any number of roadmaps and each is **fully independent** — its own
journey profile, income, savings balance, deposit ledger, obligations, target dates
and task progress. Nothing is shared between them but the account itself.

`roadmaps` replaced the old one-row-per-user `user_settings` table; every child table
(`tasks`, `savings_history`, `savings_deposits`, `user_obligations`,
`deadline_acknowledgments`) is keyed by `roadmap_id` and cascades on delete.

Which roadmap the UI renders comes from the `active_roadmap` cookie, validated against
ownership on every request and falling back to the user's first
([lib/roadmaps.ts](lib/roadmaps.ts)). API routes accept an optional `roadmapId` to
target a specific one; without it they use the active roadmap. Switch via the sidebar
dropdown, manage at `/roadmaps`, create at `/roadmaps/new` (the onboarding wizard
pointed at `/api/roadmaps`).

Migration from the single-settings model: `npx tsx scripts/migrate-to-roadmaps.ts`
(idempotent — each step checks whether it already ran).

## Monetization seam

[lib/entitlements.ts](lib/entitlements.ts) is the single place where "what the product
allows" meets "what the user paid for". Every roadmap-creation path — onboarding and
`POST /api/roadmaps` — calls `canCreateRoadmap(userId)` and returns **402** when it
refuses; `/roadmaps/new` re-checks server-side so a direct visit can't bypass the UI.

Today `planFor()` returns the free plan with an unlimited roadmap limit, so nothing is
gated. To ship a paid tier: set `PLANS.free.roadmapLimit` to
`PLANNED_FREE_ROADMAP_LIMIT` (2) and have `planFor()` read a subscription row that a
billing webhook keeps current. No vendor SDK is imported anywhere — Stripe, RevenueCat
and Paddle all fit the same seam.

## Savings deposits

`user_settings.current_savings_local` is the authoritative balance. `savings_deposits` is
the ledger that explains it: `POST /api/savings/deposits` inserts a row, adds the amount to
the balance, and refreshes the current month's `savings_history` snapshot in one go
([lib/savings-write.ts](lib/savings-write.ts)). Deleting a deposit rolls the same amount
back out, floored at zero. Back-dated deposits still snapshot against the current month —
the balance is always "as of now", never a rewrite of a past month.

Goal proximity lives in [lib/savings.ts](lib/savings.ts): `BUILDING` → `ON TRACK` (40%) →
`CLOSE` (80%) → `REACHED`, plus a separate pace check that compares the projected balance
at `visaApplicationDate` against the target and reports the surplus or shortfall.

## Obligations

The origin cash flow deducts the two built-in fields (`condoAmortizationLocal`,
`livingExpensesLocal`) plus any number of user-defined lines in `user_obligations` —
car loan, tuition, family support, insurance. Capture them during onboarding step 4
or add, rename, re-price and delete them inline in the cash flow ledger on the
finances page. `originCashFlow(settings, obligations)` subtracts the total, so net
savings capacity and everything downstream of it update immediately.

Limits: 20 obligations per user, 60-character labels, amounts must be 0 or more.
Blank labels and negative amounts are dropped by `parseObligationList` rather than
persisted ([lib/obligations.ts](lib/obligations.ts)).

## Gotchas

- **`db:push` is unreliable for incremental changes.** It created every table on a fresh
  database, but adding `savings_deposits` to an already-populated local SQLite file
  reported "Changes applied" without creating it, then "No changes detected" afterwards.
  Verify with `turso db shell <db> ".tables"` after a push, or use
  `db:generate` + `db:migrate` once real data exists.
- **Which database am I hitting?** Anything that reads `TURSO_DATABASE_URL` at module
  scope must have the env loaded *first*. Static `import` statements are hoisted, so
  `loadEnv()` at the top of a file still runs after `lib/db/index.ts` is evaluated — the
  client then falls back to `file:./local.db` and reads the wrong database.
  [lib/db/seed.ts](lib/db/seed.ts) and [scripts/healthcheck.ts](scripts/healthcheck.ts)
  import the db module dynamically for this reason.

  This bites hardest *after* a migration: the fallback file still carries the old
  schema, so a misrouted script fails with `no such table: roadmaps` and looks like a
  broken migration rather than a wrong connection. `lib/db/index.ts` now logs the target
  it connected to and warns loudly when it falls back, and `npm run db:check` prints the
  database plus a per-account render of the dashboard data path.

## Known dependency advisories

`npm audit` reports moderate/high advisories that have no fix on the pinned stack:

- **next** — bundled `postcss` path traversal (build-time only). Patched in Next 16; this
  project pins Next 14 per spec. The critical Next advisory is fixed by the 14.2.35 pin.
- **better-auth 1.6.25** — no patched release yet as of this build.
- **esbuild / @esbuild-kit** — reached only through `drizzle-kit`, a dev dependency.
