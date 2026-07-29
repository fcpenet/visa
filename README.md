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

## Known dependency advisories

`npm audit` reports moderate/high advisories that have no fix on the pinned stack:

- **next** — bundled `postcss` path traversal (build-time only). Patched in Next 16; this
  project pins Next 14 per spec. The critical Next advisory is fixed by the 14.2.35 pin.
- **better-auth 1.6.25** — no patched release yet as of this build.
- **esbuild / @esbuild-kit** — reached only through `drizzle-kit`, a dev dependency.
