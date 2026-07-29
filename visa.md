# kikOS Relocation Roadmap — Webapp Build Prompt (V2 Multi-User)

> Full-stack specification for a multi-user DNV relocation checklist and roadmap platform.
> Stack: Next.js 14 · Turso · Better Auth · Drizzle ORM · Tailwind CSS · Vercel

---

## PRODUCT OVERVIEW

kikOS Relocation Roadmap is a multi-user platform that generates personalized relocation
checklists, financial trackers, and visa roadmaps for remote workers planning to relocate
under Digital Nomad Visa programs. The initial focus is the Philippines → Spain DNV journey,
with the architecture designed to support multiple origin/destination countries and visa types.

Each user gets a fully isolated, personalized experience based on their onboarding profile.
All data is user-scoped — users never see each other's data.

---

## TECH STACK

```
Frontend:     Next.js 14 (App Router)
Styling:      Tailwind CSS + shadcn/ui
Database:     Turso (LibSQL) — edge SQLite
ORM:          Drizzle ORM
Auth:         Better Auth
Deployment:   Vercel (edge runtime where possible)
Language:     TypeScript throughout
```

---

## PROJECT STRUCTURE

```
/
├── app/
│   ├── (auth)/
│   │   ├── login/page.tsx
│   │   ├── register/page.tsx
│   │   └── layout.tsx
│   ├── (onboarding)/
│   │   ├── onboarding/page.tsx       ← new users only
│   │   └── layout.tsx
│   ├── (dashboard)/
│   │   ├── dashboard/page.tsx
│   │   ├── phases/page.tsx
│   │   ├── phases/[phaseId]/page.tsx
│   │   ├── finances/page.tsx
│   │   ├── deadlines/page.tsx
│   │   ├── resources/page.tsx
│   │   ├── spain-setup/page.tsx
│   │   └── layout.tsx
│   ├── api/
│   │   ├── auth/[...all]/route.ts
│   │   ├── tasks/route.ts
│   │   ├── tasks/[id]/route.ts
│   │   ├── savings/route.ts
│   │   ├── settings/route.ts
│   │   └── onboarding/route.ts       ← new
│   ├── layout.tsx
│   └── page.tsx
├── components/
│   ├── auth/
│   │   ├── LoginForm.tsx
│   │   └── RegisterForm.tsx
│   ├── onboarding/
│   │   ├── OnboardingWizard.tsx      ← new
│   │   ├── steps/
│   │   │   ├── Step1Destination.tsx
│   │   │   ├── Step2Visa.tsx
│   │   │   ├── Step3Applicants.tsx
│   │   │   ├── Step4Income.tsx
│   │   │   └── Step5Timeline.tsx
│   ├── dashboard/
│   │   ├── ProgressRing.tsx
│   │   ├── CountdownTimer.tsx
│   │   ├── SavingsTracker.tsx
│   │   └── QuickStats.tsx
│   ├── phases/
│   │   ├── PhaseCard.tsx
│   │   ├── TaskItem.tsx
│   │   └── PhaseProgress.tsx
│   ├── finances/
│   │   ├── CashFlowPH.tsx
│   │   ├── SpainBudget.tsx
│   │   ├── OneTimeCosts.tsx
│   │   └── ExchangeRateInput.tsx
│   ├── deadlines/
│   │   └── DeadlineCard.tsx
│   └── ui/ (shadcn components)
├── lib/
│   ├── db/
│   │   ├── index.ts
│   │   └── schema.ts
│   ├── auth.ts
│   ├── tasks.ts                      ← task template engine
│   └── utils.ts
├── drizzle/
│   └── migrations/
├── middleware.ts
├── .env.local
├── drizzle.config.ts
└── vercel.json
```

---

## DATABASE SCHEMA

```typescript
// lib/db/schema.ts

import { sql } from "drizzle-orm";
import {
  text,
  integer,
  sqliteTable,
  real,
  index,
  unique,
} from "drizzle-orm/sqlite-core";

// ─── AUTH TABLES (Better Auth) ───────────────────────────────

export const users = sqliteTable("users", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: integer("email_verified", { mode: "boolean" }).notNull().default(false),
  image: text("image"),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
});

export const sessions = sqliteTable("sessions", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  token: text("token").notNull().unique(),
  expiresAt: integer("expires_at", { mode: "timestamp" }).notNull(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
});

export const accounts = sqliteTable("accounts", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  accessTokenExpiresAt: integer("access_token_expires_at", { mode: "timestamp" }),
  refreshTokenExpiresAt: integer("refresh_token_expires_at", { mode: "timestamp" }),
  scope: text("scope"),
  idToken: text("id_token"),
  password: text("password"),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
});

export const verifications = sqliteTable("verifications", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: integer("expires_at", { mode: "timestamp" }).notNull(),
  createdAt: integer("created_at", { mode: "timestamp" }).default(sql`(unixepoch())`),
  updatedAt: integer("updated_at", { mode: "timestamp" }).default(sql`(unixepoch())`),
});

// ─── SHARED REFERENCE TABLES (admin-managed, not per-user) ───

// Country/visa configuration — drives dynamic thresholds and labels
export const countryConfigs = sqliteTable("country_configs", {
  id: text("id").primaryKey(),
  originCountry: text("origin_country").notNull(),      // "PH", "US", "UK", "BR"
  destinationCountry: text("destination_country").notNull(), // "ES", "PT", "IT", "GR"
  visaType: text("visa_type").notNull(),                // "DNV", "D8", "entrepreneur", "HQW"
  visaLabel: text("visa_label").notNull(),              // "Digital Nomad Visa"
  incomeSingle: real("income_single"),                  // min monthly income (EUR)
  incomeCouple: real("income_couple"),                  // with 1 dependent
  incomePerAdditional: real("income_per_additional"),   // per extra dependent
  citizenshipYears: integer("citizenship_years"),       // years to citizenship eligibility
  taxRegime: text("tax_regime"),                        // "beckham", "nhr", "standard"
  taxRegimeLabel: text("tax_regime_label"),             // "Beckham Law (24% flat)"
  taxRegimeRate: real("tax_regime_rate"),               // 0.24
  taxRegimeWindowYears: integer("tax_regime_window_years"), // 6 (Beckham)
  languageExam: text("language_exam"),                  // "DELE_A2", "CIPLE_A2"
  languageExamLabel: text("language_exam_label"),       // "DELE A2 (Spanish)"
  civicsExam: text("civics_exam"),                      // "CCSE"
  petImportNotes: text("pet_import_notes"),             // key notes for this route
  specialRelationship: integer("special_relationship", { mode: "boolean" }).default(false),
  // true = Philippines→Spain (2yr citizenship), false = standard
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  lastUpdated: text("last_updated"),                    // "2026-01" — for display
  createdAt: integer("created_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
}, (table) => ({
  routeIdx: index("country_configs_route_idx").on(
    table.originCountry,
    table.destinationCountry,
    table.visaType
  ),
}));

// Task templates — shared task definitions keyed by journey profile
// Users' completion data references these but does not copy them
export const taskTemplates = sqliteTable("task_templates", {
  id: text("id").primaryKey(),                         // e.g. "ph-es-dnv-phase1-bir-1901"
  originCountry: text("origin_country").notNull(),
  destinationCountry: text("destination_country").notNull(),
  visaType: text("visa_type").notNull(),
  phaseId: text("phase_id").notNull(),                 // "phase-1" through "phase-6"
  phaseLabel: text("phase_label").notNull(),           // "Employment Transition"
  taskKey: text("task_key").notNull(),                 // stable unique key per task
  label: text("label").notNull(),                      // "Register with BIR (Form 1901)"
  description: text("description"),                    // optional longer explanation
  category: text("category"),                          // "documents", "financial", "medical"
  sortOrder: integer("sort_order").notNull().default(0),
  isRequired: integer("is_required", { mode: "boolean" }).notNull().default(true),
  isCritical: integer("is_critical", { mode: "boolean" }).notNull().default(false),
  // critical = shown with warning color + dashboard alert
  criticalNote: text("critical_note"),                 // e.g. "MISS THIS = LOSE BECKHAM LAW"

  // Conditional display — task only shows if user profile matches
  requiresPartner: integer("requires_partner", { mode: "boolean" }).default(false),
  requiresPets: integer("requires_pets", { mode: "boolean" }).default(false),
  requiresContractor: integer("requires_contractor", { mode: "boolean" }).default(false),
  // null = show always; true = show only if condition met

  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
}, (table) => ({
  routePhaseIdx: index("task_templates_route_phase_idx").on(
    table.originCountry,
    table.destinationCountry,
    table.visaType,
    table.phaseId
  ),
  taskKeyUnique: unique("task_templates_key_unique").on(
    table.originCountry,
    table.destinationCountry,
    table.visaType,
    table.taskKey
  ),
}));

// ─── PER-USER TABLES ─────────────────────────────────────────

// User settings — one row per user, fully personalized
export const userSettings = sqliteTable("user_settings", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }).unique(),

  // ── Journey profile (set during onboarding) ──
  originCountry: text("origin_country").notNull().default("PH"),
  destinationCountry: text("destination_country").notNull().default("ES"),
  destinationCity: text("destination_city").notNull().default("Valencia"),
  visaType: text("visa_type").notNull().default("DNV"),
  applicantType: text("applicant_type").notNull().default("couple"),
  // "single" | "couple" | "family"
  hasPets: integer("has_pets", { mode: "boolean" }).notNull().default(false),
  petCount: integer("pet_count").notNull().default(0),
  petWeightKg: real("pet_weight_kg"),                  // heaviest pet (for airline planning)
  isContractor: integer("is_contractor", { mode: "boolean" }).notNull().default(false),
  onboardingCompleted: integer("onboarding_completed", { mode: "boolean" }).notNull().default(false),

  // ── Financial settings ──
  currentSavingsLocal: real("current_savings_local").notNull().default(0),
  // stored in user's local currency (PHP, USD, GBP, etc.)
  currentSavingsEur: real("current_savings_eur").notNull().default(0),
  monthlySavingsLocal: real("monthly_savings_local").notNull().default(0),
  localCurrency: text("local_currency").notNull().default("PHP"),
  eurLocalRate: real("eur_local_rate").notNull().default(70.50),
  // EUR/local rate — e.g. 70.50 for PHP, 1.08 for USD

  // ── Income settings (local currency) ──
  baseMonthlyLocal: real("base_monthly_local").notNull().default(0),
  hasNightDiff: integer("has_night_diff", { mode: "boolean" }).notNull().default(false),
  nightDiffPercent: real("night_diff_percent").notNull().default(0),
  has13thMonth: integer("has_13th_month", { mode: "boolean" }).notNull().default(false),
  hasSecondaryIncome: integer("has_secondary_income", { mode: "boolean" }).notNull().default(false),
  secondaryIncomeLocal: real("secondary_income_local").notNull().default(0),

  // ── Obligations ──
  hasCondoOrMortgage: integer("has_condo_or_mortgage", { mode: "boolean" }).notNull().default(false),
  condoAmortizationLocal: real("condo_amortization_local").notNull().default(0),
  livingExpensesLocal: real("living_expenses_local").notNull().default(0),

  // ── Target dates ──
  visaApplicationDate: text("visa_application_date"),  // "2027-06-28"
  finalMoveDate: text("final_move_date"),              // "2027-11-01"

  // ── Phase tracking ──
  currentPhase: integer("current_phase").notNull().default(1),

  createdAt: integer("created_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
});

// Task completion — one row per user per task
export const tasks = sqliteTable("tasks", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  taskKey: text("task_key").notNull(),
  // references taskTemplates.taskKey for the user's journey profile
  completed: integer("completed", { mode: "boolean" }).notNull().default(false),
  completedAt: integer("completed_at", { mode: "timestamp" }),
  notes: text("notes"),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
}, (table) => ({
  userTaskUnique: unique("tasks_user_task_unique").on(table.userId, table.taskKey),
  userIdx: index("tasks_user_idx").on(table.userId),
}));

// Savings history — monthly snapshots per user
export const savingsHistory = sqliteTable("savings_history", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  amountLocal: real("amount_local").notNull(),
  amountEur: real("amount_eur").notNull(),
  exchangeRate: real("exchange_rate").notNull(),
  month: text("month").notNull(),                      // "2026-08"
  notes: text("notes"),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
}, (table) => ({
  userMonthUnique: unique("savings_user_month_unique").on(table.userId, table.month),
  userIdx: index("savings_user_idx").on(table.userId),
}));

// Deadline acknowledgments — tracks which critical alerts user has seen
export const deadlineAcknowledgments = sqliteTable("deadline_acknowledgments", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  deadlineKey: text("deadline_key").notNull(),
  acknowledgedAt: integer("acknowledged_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
}, (table) => ({
  userDeadlineUnique: unique("deadline_user_unique").on(table.userId, table.deadlineKey),
}));
```

---

## SEED DATA

Seed the `countryConfigs` and `taskTemplates` tables on first deploy.
This is the starting dataset — Philippines → Spain DNV only. Add more routes later.

### countryConfigs seed

```typescript
// lib/db/seed.ts (run once after db:push)

import { db } from "./index";
import { countryConfigs } from "./schema";
import { nanoid } from "nanoid";

await db.insert(countryConfigs).values([
  {
    id: nanoid(),
    originCountry: "PH",
    destinationCountry: "ES",
    visaType: "DNV",
    visaLabel: "Spain Digital Nomad Visa",
    incomeSingle: 2849,
    incomeCouple: 3917,      // 2849 + 1068 (75% SMI for first dependent)
    incomePerAdditional: 356, // 25% SMI per additional dependent
    citizenshipYears: 2,      // Filipino special relationship — Article 22 Civil Code
    taxRegime: "beckham",
    taxRegimeLabel: "Beckham Law",
    taxRegimeRate: 0.24,
    taxRegimeWindowYears: 6,
    languageExam: "DELE_A2",
    languageExamLabel: "DELE A2 (Spanish — Instituto Cervantes)",
    civicsExam: "CCSE",
    petImportNotes: "Requires bilingual EN/ES health certificate. Rabies titer test mandatory. No quarantine with correct documents.",
    specialRelationship: true,
    isActive: true,
    lastUpdated: "2026-07",
  },
  // Future entries: PH→PT (D8), US→ES (DNV), UK→ES (DNV), etc.
]);
```

### taskTemplates seed (Philippines → Spain DNV)

```typescript
const PH_ES_DNV_TASKS = [
  // ── PHASE 1: EMPLOYMENT TRANSITION ──────────────────────────
  {
    phaseId: "phase-1",
    phaseLabel: "Employment Transition",
    taskKey: "consult-employer-contractor",
    label: "Consult employer about converting to contractor status",
    category: "employment",
    sortOrder: 1,
    requiresContractor: true,
  },
  {
    phaseId: "phase-1",
    phaseLabel: "Employment Transition",
    taskKey: "negotiate-contractor-agreement",
    label: "Review and negotiate new contractor agreement",
    category: "employment",
    sortOrder: 2,
    requiresContractor: true,
  },
  {
    phaseId: "phase-1",
    phaseLabel: "Employment Transition",
    taskKey: "bir-1901-registration",
    label: "Register with BIR as self-employed (BIR Form 1901)",
    category: "tax",
    sortOrder: 3,
    isCritical: false,
  },
  {
    phaseId: "phase-1",
    phaseLabel: "Employment Transition",
    taskKey: "dti-business-registration",
    label: "Register business name with DTI (BNRS online)",
    category: "tax",
    sortOrder: 4,
  },
  {
    phaseId: "phase-1",
    phaseLabel: "Employment Transition",
    taskKey: "bir-osd-election",
    label: "Elect OSD (40% deduction) on first quarterly BIR filing",
    description: "40% Optional Standard Deduction saves ~₱562,000/year vs no deduction at your income level. Must be elected at first quarterly filing — cannot change mid-year.",
    category: "tax",
    sortOrder: 5,
    isCritical: true,
    criticalNote: "Must elect at first quarterly filing — cannot change mid-year.",
  },
  {
    phaseId: "phase-1",
    phaseLabel: "Employment Transition",
    taskKey: "sss-voluntary-registration",
    label: "Register as voluntary SSS contributor (self-employed bracket)",
    category: "government",
    sortOrder: 6,
  },
  {
    phaseId: "phase-1",
    phaseLabel: "Employment Transition",
    taskKey: "philhealth-self-employed",
    label: "Update PhilHealth to self-employed rate",
    category: "government",
    sortOrder: 7,
  },
  {
    phaseId: "phase-1",
    phaseLabel: "Employment Transition",
    taskKey: "pagibig-maintain",
    label: "Maintain Pag-IBIG contributions (₱200/month minimum)",
    category: "government",
    sortOrder: 8,
  },
  {
    phaseId: "phase-1",
    phaseLabel: "Employment Transition",
    taskKey: "bir-official-receipt",
    label: "Set up official receipt (OR) booklet from BIR",
    category: "tax",
    sortOrder: 9,
  },
  {
    phaseId: "phase-1",
    phaseLabel: "Employment Transition",
    taskKey: "hire-bookkeeper",
    label: "Hire bookkeeper/CPA familiar with contractor + DNV setup",
    description: "Budget ₱3,000–₱5,000/month. Essential for quarterly filings, OSD compliance, and DNV income documentation.",
    category: "professional",
    sortOrder: 10,
  },
  {
    phaseId: "phase-1",
    phaseLabel: "Employment Transition",
    taskKey: "first-quarterly-bir",
    label: "File first quarterly BIR return (BIR Form 1701Q)",
    category: "tax",
    sortOrder: 11,
  },
  {
    phaseId: "phase-1",
    phaseLabel: "Employment Transition",
    taskKey: "confirm-mira-contractor",
    label: "Confirm secondary income contract is structured as contractor",
    category: "employment",
    sortOrder: 12,
  },
  {
    phaseId: "phase-1",
    phaseLabel: "Employment Transition",
    taskKey: "bpi-stamped-statements",
    label: "Request physical BPI bank statement stamps (digital PDFs rejected by UGE in 2026)",
    description: "UGE specifically rejects digital PDF bank statements. Visit BPI branch and request physically stamped statements for the last 12 months.",
    category: "documents",
    sortOrder: 13,
    isCritical: true,
    criticalNote: "Digital PDF bank statements are rejected by UGE. Physical stamps required.",
  },

  // ── PHASE 2: FINANCIAL PREPARATION ──────────────────────────
  {
    phaseId: "phase-2",
    phaseLabel: "Financial Preparation",
    taskKey: "wise-account-open",
    label: "Open Wise multi-currency account (local currency + EUR wallets)",
    description: "Wise transfers cost ~0.6% vs ~10% via traditional banks. Saves ~€514/month compared to BPI international wire.",
    category: "financial",
    sortOrder: 1,
  },
  {
    phaseId: "phase-2",
    phaseLabel: "Financial Preparation",
    taskKey: "wise-add-as-payee",
    label: "Add Wise local bank details as payee in BPI online banking",
    category: "financial",
    sortOrder: 2,
  },
  {
    phaseId: "phase-2",
    phaseLabel: "Financial Preparation",
    taskKey: "bpi-limit-increase",
    label: "Request BPI daily transfer limit increase to ₱250,000+",
    description: "Default BPI limit is ₱50,000/day — insufficient for monthly salary transfers. Visit branch or call BPI to request increase.",
    category: "financial",
    sortOrder: 3,
  },
  {
    phaseId: "phase-2",
    phaseLabel: "Financial Preparation",
    taskKey: "wise-test-transfer",
    label: "Complete test Wise transfer (₱5,000) to confirm full chain works",
    category: "financial",
    sortOrder: 4,
  },
  {
    phaseId: "phase-2",
    phaseLabel: "Financial Preparation",
    taskKey: "savings-tracking-setup",
    label: "Set up monthly savings tracking in this app",
    category: "financial",
    sortOrder: 5,
  },
  {
    phaseId: "phase-2",
    phaseLabel: "Financial Preparation",
    taskKey: "condo-rental-research",
    label: "Research condo rental potential (target ₱15,000–₱25,000/month)",
    category: "financial",
    sortOrder: 6,
    requiresContractor: false,
  },
  {
    phaseId: "phase-2",
    phaseLabel: "Financial Preparation",
    taskKey: "property-manager",
    label: "Find property manager for condo rental while abroad",
    category: "financial",
    sortOrder: 7,
  },
  {
    phaseId: "phase-2",
    phaseLabel: "Financial Preparation",
    taskKey: "ph-investments-review",
    label: "Review PH investments for Beckham Law passive income exemption",
    description: "Under Beckham Law, foreign passive income (dividends, interest, capital gains) is exempt from Spanish tax. PH dividends are only subject to PH withholding tax (capped at 10% under Spain-PH tax treaty) — not taxed again in Spain.",
    category: "tax",
    sortOrder: 8,
  },
  {
    phaseId: "phase-2",
    phaseLabel: "Financial Preparation",
    taskKey: "sss-maximize-contributions",
    label: "Maximize SSS voluntary contributions (deductible + builds pension)",
    category: "financial",
    sortOrder: 9,
  },
  {
    phaseId: "phase-2",
    phaseLabel: "Financial Preparation",
    taskKey: "emergency-fund-separate",
    label: "Maintain 3-month PH emergency fund separate from relocation buffer",
    category: "financial",
    sortOrder: 10,
  },
  {
    phaseId: "phase-2",
    phaseLabel: "Financial Preparation",
    taskKey: "condo-buffer",
    label: "Maintain ₱60,000 dedicated condo buffer (3 months amortization)",
    category: "financial",
    sortOrder: 11,
  },

  // ── PHASE 3: DNV DOCUMENT PREPARATION ───────────────────────
  {
    phaseId: "phase-3",
    phaseLabel: "DNV Document Preparation",
    taskKey: "nbi-clearance-apply",
    label: "Apply for NBI Clearance (valid 6 months — time carefully)",
    category: "documents",
    sortOrder: 1,
    isCritical: true,
    criticalNote: "Only valid 6 months. Time so it doesn't expire before UGE submission.",
  },
  {
    phaseId: "phase-3",
    phaseLabel: "DNV Document Preparation",
    taskKey: "nbi-apostille",
    label: "Get NBI Clearance apostilled at DFA",
    category: "documents",
    sortOrder: 2,
  },
  {
    phaseId: "phase-3",
    phaseLabel: "DNV Document Preparation",
    taskKey: "nbi-spanish-translation",
    label: "Get certified Spanish translation of NBI Clearance",
    category: "documents",
    sortOrder: 3,
  },
  {
    phaseId: "phase-3",
    phaseLabel: "DNV Document Preparation",
    taskKey: "income-proof-12months",
    label: "Gather 12 months of contractor invoices/payslips",
    category: "documents",
    sortOrder: 4,
  },
  {
    phaseId: "phase-3",
    phaseLabel: "DNV Document Preparation",
    taskKey: "bank-statements-stamped",
    label: "Get BPI bank statements physically stamped (12 months)",
    description: "Must be physically stamped at BPI branch. Digital PDF printouts are rejected by UGE-CE.",
    category: "documents",
    sortOrder: 5,
    isCritical: true,
    criticalNote: "Physical stamps only — digital PDFs rejected by UGE in 2026.",
  },
  {
    phaseId: "phase-3",
    phaseLabel: "DNV Document Preparation",
    taskKey: "contract-spanish-translation",
    label: "Get certified Spanish translation of contractor agreement",
    category: "documents",
    sortOrder: 6,
  },
  {
    phaseId: "phase-3",
    phaseLabel: "DNV Document Preparation",
    taskKey: "secondary-contract-translation",
    label: "Get certified Spanish translation of secondary income contract",
    category: "documents",
    sortOrder: 7,
  },
  {
    phaseId: "phase-3",
    phaseLabel: "DNV Document Preparation",
    taskKey: "income-proof-combined",
    label: "Prepare proof of combined monthly income meeting DNV threshold",
    category: "documents",
    sortOrder: 8,
  },
  {
    phaseId: "phase-3",
    phaseLabel: "DNV Document Preparation",
    taskKey: "client-confirmation-letters",
    label: "Get employer/client confirmation letters (letterhead, signed)",
    category: "documents",
    sortOrder: 9,
  },
  {
    phaseId: "phase-3",
    phaseLabel: "DNV Document Preparation",
    taskKey: "passport-validity-check",
    label: "Verify passport is valid 1+ year beyond intended stay (renew if needed)",
    category: "documents",
    sortOrder: 10,
  },
  {
    phaseId: "phase-3",
    phaseLabel: "DNV Document Preparation",
    taskKey: "partner-passport-check",
    label: "Verify partner's passport validity (renew if needed)",
    category: "documents",
    sortOrder: 11,
    requiresPartner: true,
  },
  {
    phaseId: "phase-3",
    phaseLabel: "DNV Document Preparation",
    taskKey: "biometric-photos",
    label: "Prepare biometric passport photos (both applicants)",
    category: "documents",
    sortOrder: 12,
  },
  {
    phaseId: "phase-3",
    phaseLabel: "DNV Document Preparation",
    taskKey: "health-insurance-purchase",
    label: "Purchase Spanish health insurance — Sanitas or Adeslas, no-copay plan",
    description: "Must be a no-copay (sin copago) plan. Buy through authorized broker, not directly from insurer website — retail plans often include copays which fail UGE review.",
    category: "insurance",
    sortOrder: 13,
    isCritical: true,
    criticalNote: "Must be no-copay (sin copago) plan. Retail website plans often fail UGE review.",
  },
  {
    phaseId: "phase-3",
    phaseLabel: "DNV Document Preparation",
    taskKey: "proof-of-accommodation",
    label: "Prepare proof of accommodation in Spain",
    category: "documents",
    sortOrder: 14,
  },
  {
    phaseId: "phase-3",
    phaseLabel: "DNV Document Preparation",
    taskKey: "cover-letter",
    label: "Prepare cover letter explaining remote work setup",
    category: "documents",
    sortOrder: 15,
  },
  {
    phaseId: "phase-3",
    phaseLabel: "DNV Document Preparation",
    taskKey: "relationship-proof",
    label: "Prepare proof of relationship for partner as dependent",
    category: "documents",
    sortOrder: 16,
    requiresPartner: true,
  },
  {
    phaseId: "phase-3",
    phaseLabel: "DNV Document Preparation",
    taskKey: "lakbyte-final-review",
    label: "Consult LAKBYTE for final document package review",
    category: "professional",
    sortOrder: 17,
  },

  // ── PHASE 4: PET PREPARATION (only if hasPets = true) ───────
  {
    phaseId: "phase-4",
    phaseLabel: "Pet Preparation",
    taskKey: "microchip-verify",
    label: "Verify all pets are microchipped (ISO 11784/11785 standard)",
    category: "medical",
    sortOrder: 1,
    requiresPets: true,
  },
  {
    phaseId: "phase-4",
    phaseLabel: "Pet Preparation",
    taskKey: "rabies-vaccination",
    label: "Schedule rabies vaccination (must be 21+ days before travel)",
    category: "medical",
    sortOrder: 2,
    requiresPets: true,
    isCritical: true,
    criticalNote: "Must be administered at least 21 days before travel date.",
  },
  {
    phaseId: "phase-4",
    phaseLabel: "Pet Preparation",
    taskKey: "rabies-titer-test",
    label: "Schedule rabies antibody titer test (BAT) — results take 2–4 weeks",
    description: "Required for non-EU to Spain. Must be done at accredited laboratory. Results take 2–4 weeks. Start at least 5 months before travel.",
    category: "medical",
    sortOrder: 3,
    requiresPets: true,
    isCritical: true,
    criticalNote: "Start at least 5 months before travel. Results take 2–4 weeks.",
  },
  {
    phaseId: "phase-4",
    phaseLabel: "Pet Preparation",
    taskKey: "vet-health-examination",
    label: "Schedule complete veterinary health examination",
    category: "medical",
    sortOrder: 4,
    requiresPets: true,
  },
  {
    phaseId: "phase-4",
    phaseLabel: "Pet Preparation",
    taskKey: "deworming-treatment",
    label: "Administer deworming and parasite treatment",
    category: "medical",
    sortOrder: 5,
    requiresPets: true,
  },
  {
    phaseId: "phase-4",
    phaseLabel: "Pet Preparation",
    taskKey: "flea-prevention-start",
    label: "Start monthly flea/tick prevention (Mediterranean climate — year round)",
    category: "medical",
    sortOrder: 6,
    requiresPets: true,
  },
  {
    phaseId: "phase-4",
    phaseLabel: "Pet Preparation",
    taskKey: "pettranspro-contact",
    label: "Contact PetTransPRO Philippines — get quote and confirm Spain route",
    description: "PetTransPRO handles all documentation, airline coordination, BAI export permit, bilingual health certificate, and customs. Recommended over DIY for Philippines → Spain route.",
    category: "logistics",
    sortOrder: 7,
    requiresPets: true,
  },
  {
    phaseId: "phase-4",
    phaseLabel: "Pet Preparation",
    taskKey: "bai-export-permit",
    label: "Apply for BAI Export Permit (Bureau of Animal Industry)",
    category: "documents",
    sortOrder: 8,
    requiresPets: true,
  },
  {
    phaseId: "phase-4",
    phaseLabel: "Pet Preparation",
    taskKey: "bilingual-health-cert",
    label: "Get bilingual health certificate (English/Spanish — Spain-specific requirement)",
    description: "Spain requires a bilingual EN/ES health certificate — the standard English-only EU health certificate is NOT accepted at Spanish customs.",
    category: "documents",
    sortOrder: 9,
    requiresPets: true,
    isCritical: true,
    criticalNote: "Spain requires bilingual EN/ES certificate. Standard English-only certificate rejected.",
  },
  {
    phaseId: "phase-4",
    phaseLabel: "Pet Preparation",
    taskKey: "eu-health-certificate",
    label: "Get EU health certificate (DOUE form) from accredited vet",
    category: "documents",
    sortOrder: 10,
    requiresPets: true,
  },
  {
    phaseId: "phase-4",
    phaseLabel: "Pet Preparation",
    taskKey: "iata-carriers-purchase",
    label: "Purchase IATA-approved soft carriers (max 45×35×25cm each)",
    description: "Soft carriers for in-cabin travel. Verify dimensions fit under seat on your specific aircraft (KLM 787 vs A330 have different under-seat space).",
    category: "equipment",
    sortOrder: 11,
    requiresPets: true,
  },
  {
    phaseId: "phase-4",
    phaseLabel: "Pet Preparation",
    taskKey: "crate-training",
    label: "Begin crate training with carriers (start early — reduces travel stress)",
    category: "preparation",
    sortOrder: 12,
    requiresPets: true,
  },
  {
    phaseId: "phase-4",
    phaseLabel: "Pet Preparation",
    taskKey: "feliway-purchase",
    label: "Purchase Feliway calming spray and diffusers",
    category: "equipment",
    sortOrder: 13,
    requiresPets: true,
  },
  {
    phaseId: "phase-4",
    phaseLabel: "Pet Preparation",
    taskKey: "airline-pet-spaces-book",
    label: "Book KLM or Air France — reserve in-cabin pet spaces immediately after booking personal flights",
    description: "Airlines cap in-cabin pets per flight. Book immediately after your own tickets — call airline directly as pet spaces often can't be reserved online. Need 2 slots on same flight (one per traveler).",
    category: "logistics",
    sortOrder: 14,
    requiresPets: true,
    isCritical: true,
    criticalNote: "In-cabin slots are limited and fill fast. Book the same day as your personal flights.",
  },
  {
    phaseId: "phase-4",
    phaseLabel: "Pet Preparation",
    taskKey: "confirm-both-legs-pet-friendly",
    label: "Confirm both flight legs allow in-cabin pets (MNL→AMS/CDG and AMS/CDG→VLC)",
    category: "logistics",
    sortOrder: 15,
    requiresPets: true,
  },

  // ── PHASE 5: UGE APPLICATION TRIP ───────────────────────────
  {
    phaseId: "phase-5",
    phaseLabel: "UGE Application Trip",
    taskKey: "book-round-trip-flights",
    label: "Book round-trip flights (MNL → VLC — KLM or Air France preferred)",
    category: "logistics",
    sortOrder: 1,
  },
  {
    phaseId: "phase-5",
    phaseLabel: "UGE Application Trip",
    taskKey: "book-furnished-apartment",
    label: "Book monthly furnished apartment in Valencia (Spotahome/Idealista, 1BR, ~€900–€1,100)",
    description: "Monthly seasonal rental (arrendamiento de temporada) — no tourist license needed for 11+ night stays. Cheaper than Airbnb nightly rate.",
    category: "accommodation",
    sortOrder: 2,
  },
  {
    phaseId: "phase-5",
    phaseLabel: "UGE Application Trip",
    taskKey: "health-insurance-activate",
    label: "Activate Spanish health insurance before landing",
    category: "insurance",
    sortOrder: 3,
    isCritical: true,
    criticalNote: "Insurance must be active before arrival in Spain for UGE submission.",
  },
  {
    phaseId: "phase-5",
    phaseLabel: "UGE Application Trip",
    taskKey: "uge-fee-payment",
    label: "Pay UGE application fee online (Tasa 052, ~€70–€100)",
    category: "documents",
    sortOrder: 4,
  },
  {
    phaseId: "phase-5",
    phaseLabel: "UGE Application Trip",
    taskKey: "lakbyte-final-brief",
    label: "Brief LAKBYTE on final document package before departure",
    category: "professional",
    sortOrder: 5,
  },
  {
    phaseId: "phase-5",
    phaseLabel: "UGE Application Trip",
    taskKey: "power-of-attorney",
    label: "Sign Power of Attorney for LAKBYTE (post-departure follow-up authority)",
    category: "professional",
    sortOrder: 6,
  },
  {
    phaseId: "phase-5",
    phaseLabel: "UGE Application Trip",
    taskKey: "spanish-bank-account",
    label: "Open Spanish bank account on arrival (N26 online or BBVA branch)",
    category: "financial",
    sortOrder: 7,
  },
  {
    phaseId: "phase-5",
    phaseLabel: "UGE Application Trip",
    taskKey: "local-sim-card",
    label: "Buy local SIM card (Digi or Orange prepaid)",
    category: "logistics",
    sortOrder: 8,
  },
  {
    phaseId: "phase-5",
    phaseLabel: "UGE Application Trip",
    taskKey: "uge-application-submit",
    label: "Submit UGE application (Mercurio online portal or in person with LAKBYTE)",
    category: "visa",
    sortOrder: 9,
    isCritical: true,
    criticalNote: "Core objective of this trip. Ensure document package is complete before submitting.",
  },
  {
    phaseId: "phase-5",
    phaseLabel: "UGE Application Trip",
    taskKey: "uge-receipt-obtain",
    label: "Get application receipt/acknowledgment from UGE",
    category: "visa",
    sortOrder: 10,
  },
  {
    phaseId: "phase-5",
    phaseLabel: "UGE Application Trip",
    taskKey: "tie-appointment-book",
    label: "Book TIE Cita Previa appointment immediately (aim for ~30 days after expected approval)",
    description: "TIE fingerprint appointments in Valencia are backlogged weeks in advance in 2026. Book tentatively before leaving Spain so slot is secured when approval arrives.",
    category: "visa",
    sortOrder: 11,
    isCritical: true,
    criticalNote: "Book before leaving Spain. Slots are backlogged weeks in advance.",
  },
  {
    phaseId: "phase-5",
    phaseLabel: "UGE Application Trip",
    taskKey: "neighborhood-scouting",
    label: "Scout neighborhoods: Torrent, Paterna, Burjassot, Bétera",
    category: "housing",
    sortOrder: 12,
  },
  {
    phaseId: "phase-5",
    phaseLabel: "UGE Application Trip",
    taskKey: "apartment-visits",
    label: "Visit potential long-term apartments (Idealista, Fotocasa, direct landlords)",
    category: "housing",
    sortOrder: 13,
  },
  {
    phaseId: "phase-5",
    phaseLabel: "UGE Application Trip",
    taskKey: "gandia-day-trip",
    label: "Day trip to Gandia (Cercanías train) — assess as alternative base",
    category: "housing",
    sortOrder: 14,
  },
  {
    phaseId: "phase-5",
    phaseLabel: "UGE Application Trip",
    taskKey: "partner-job-research",
    label: "Research partner's job market in Valencia (Turijobs, InfoJobs, Adecco)",
    category: "career",
    sortOrder: 15,
    requiresPartner: true,
  },
  {
    phaseId: "phase-5",
    phaseLabel: "UGE Application Trip",
    taskKey: "gestor-confirm",
    label: "Confirm ongoing gestor arrangement (Declarando platform or local gestoría)",
    description: "For Year 1 Beckham Law setup: hire a DNV/Beckham specialist for Modelo 149 filing (~€200–€500 one-time). Then use Declarando (~€25–€50/month) for ongoing quarterly filings.",
    category: "tax",
    sortOrder: 16,
  },

  // ── PHASE 6: FINAL MOVE ──────────────────────────────────────
  {
    phaseId: "phase-6",
    phaseLabel: "Final Move",
    taskKey: "tie-appointment-immediate-book",
    label: "Book TIE Cita Previa same day as UGE approval (if not already booked)",
    category: "visa",
    sortOrder: 1,
    isCritical: true,
    criticalNote: "30-day window from approval. Book immediately when approval email arrives.",
  },
  {
    phaseId: "phase-6",
    phaseLabel: "Final Move",
    taskKey: "one-way-flights-book",
    label: "Buy one-way flights MNL → VLC (you + partner)",
    category: "logistics",
    sortOrder: 2,
  },
  {
    phaseId: "phase-6",
    phaseLabel: "Final Move",
    taskKey: "pettranspro-confirm-date",
    label: "Contact PetTransPRO — confirm move date and finalize cat arrangements",
    category: "logistics",
    sortOrder: 3,
    requiresPets: true,
  },
  {
    phaseId: "phase-6",
    phaseLabel: "Final Move",
    taskKey: "airline-pet-final-confirm",
    label: "Confirm KLM/Air France in-cabin pet spaces for final move flight",
    category: "logistics",
    sortOrder: 4,
    requiresPets: true,
  },
  {
    phaseId: "phase-6",
    phaseLabel: "Final Move",
    taskKey: "employer-notify-start-date",
    label: "Notify Philippine employer of official Spain start date",
    category: "employment",
    sortOrder: 5,
  },
  {
    phaseId: "phase-6",
    phaseLabel: "Final Move",
    taskKey: "wise-transfer-schedule",
    label: "Set up Wise monthly PHP → EUR transfer schedule",
    category: "financial",
    sortOrder: 6,
  },
  {
    phaseId: "phase-6",
    phaseLabel: "Final Move",
    taskKey: "condo-rental-arrange",
    label: "Arrange condo rental before departure (property manager / Airbnb / Lamudi)",
    category: "financial",
    sortOrder: 7,
  },
  {
    phaseId: "phase-6",
    phaseLabel: "Final Move",
    taskKey: "ph-subscriptions-cancel",
    label: "Cancel Philippine subscriptions (streaming, gym, etc.)",
    category: "logistics",
    sortOrder: 8,
  },
  {
    phaseId: "phase-6",
    phaseLabel: "Final Move",
    taskKey: "bir-1905-file",
    label: "File BIR Form 1905 (update RDO to non-resident status)",
    category: "tax",
    sortOrder: 9,
  },
  {
    phaseId: "phase-6",
    phaseLabel: "Final Move",
    taskKey: "bir-keep-open",
    label: "Keep BIR registration open — dormant, do NOT close",
    description: "You may continue to earn Philippine passive income (dividends, rental, capital gains). An active BIR TIN is required to claim treaty-rate withholding (10% vs 25%) under the Spain-PH tax treaty.",
    category: "tax",
    sortOrder: 10,
    isCritical: true,
    criticalNote: "Do NOT close BIR registration. Needed for treaty-rate passive income withholding.",
  },
  {
    phaseId: "phase-6",
    phaseLabel: "Final Move",
    taskKey: "cats-final-vet-check",
    label: "Final vet check for cats (48 hours before flight) + parasite treatment",
    category: "medical",
    sortOrder: 11,
    requiresPets: true,
  },
  {
    phaseId: "phase-6",
    phaseLabel: "Final Move",
    taskKey: "cats-no-food-preflight",
    label: "No food for cats 4 hours before flight (reduces motion sickness)",
    category: "preparation",
    sortOrder: 12,
    requiresPets: true,
  },
  {
    phaseId: "phase-6",
    phaseLabel: "Final Move",
    taskKey: "airport-arrive-early",
    label: "Arrive airport 3 hours early (pet check-in takes significantly longer)",
    category: "logistics",
    sortOrder: 13,
    requiresPets: true,
  },
  {
    phaseId: "phase-6",
    phaseLabel: "Final Move",
    taskKey: "tie-fingerprints",
    label: "Attend TIE fingerprint appointment at Policía Nacional",
    category: "visa",
    sortOrder: 14,
    isCritical: true,
    criticalNote: "Within 30 days of UGE approval. Physical presence required — cannot be delegated.",
  },
  {
    phaseId: "phase-6",
    phaseLabel: "Final Move",
    taskKey: "empadronamiento",
    label: "Complete empadronamiento at Valencia city hall",
    description: "Register your address at the local Ayuntamiento. Requires rental contract. Needed for TIE appointment and Spanish administrative access.",
    category: "admin",
    sortOrder: 15,
  },
  {
    phaseId: "phase-6",
    phaseLabel: "Final Move",
    taskKey: "reta-registration",
    label: "Register with Social Security (RETA) — autónomo registration",
    description: "Start Tarifa Plana immediately — €88/month for Year 1 instead of €535–€600/month standard rate.",
    category: "tax",
    sortOrder: 16,
    isCritical: true,
    criticalNote: "Beckham Law 6-month window starts from this date. Do not delay.",
  },
  {
    phaseId: "phase-6",
    phaseLabel: "Final Move",
    taskKey: "agencia-tributaria-register",
    label: "Register with Agencia Tributaria (Spanish tax authority)",
    category: "tax",
    sortOrder: 17,
  },
  {
    phaseId: "phase-6",
    phaseLabel: "Final Move",
    taskKey: "modelo-149-file",
    label: "🚨 FILE MODELO 149 — Beckham Law election (within 6 months of SS registration)",
    description: "The single most important tax action in Spain. Miss the 6-month window and you lose the 24% flat rate FOREVER — you'd pay 32–47% progressive rates instead. File immediately, do not wait.",
    category: "tax",
    sortOrder: 18,
    isCritical: true,
    criticalNote: "MISS THIS = LOSE BECKHAM LAW FOREVER. File within 6 months of RETA registration.",
  },
  {
    phaseId: "phase-6",
    phaseLabel: "Final Move",
    taskKey: "spanish-bank-activate",
    label: "Activate Spanish bank account — transfer initial funds via Wise",
    category: "financial",
    sortOrder: 19,
  },
  {
    phaseId: "phase-6",
    phaseLabel: "Final Move",
    taskKey: "cats-first-spain-vet",
    label: "Book first Spanish vet visit for cats (within 1 week of arrival)",
    category: "medical",
    sortOrder: 20,
    requiresPets: true,
  },
  {
    phaseId: "phase-6",
    phaseLabel: "Final Move",
    taskKey: "spanish-sim-cards",
    label: "Get Spanish SIM cards (Digi recommended — cheapest plan)",
    category: "logistics",
    sortOrder: 21,
  },
  {
    phaseId: "phase-6",
    phaseLabel: "Final Move",
    taskKey: "fiber-internet-connect",
    label: "Connect fiber internet at apartment",
    category: "logistics",
    sortOrder: 22,
  },
  {
    phaseId: "phase-6",
    phaseLabel: "Final Move",
    taskKey: "tie-cards-collect",
    label: "Collect TIE cards (30–45 days after fingerprint appointment)",
    category: "visa",
    sortOrder: 23,
  },
  {
    phaseId: "phase-6",
    phaseLabel: "Final Move",
    taskKey: "partner-job-search-begin",
    label: "Partner begins tourism job applications (Turijobs, Adecco, direct hotels)",
    category: "career",
    sortOrder: 24,
    requiresPartner: true,
  },
];

// Insert all task templates with shared journey prefix
const ORIGIN = "PH";
const DEST = "ES";
const VISA = "DNV";

await db.insert(taskTemplates).values(
  PH_ES_DNV_TASKS.map(task => ({
    id: `${ORIGIN.toLowerCase()}-${DEST.toLowerCase()}-${VISA.toLowerCase()}-${task.taskKey}`,
    originCountry: ORIGIN,
    destinationCountry: DEST,
    visaType: VISA,
    isRequired: true,
    isActive: true,
    requiresPartner: false,
    requiresPets: false,
    requiresContractor: false,
    ...task,
  }))
);
```

---

## TASK TEMPLATE ENGINE

```typescript
// lib/tasks.ts
// Generates the correct task list for a user based on their profile

import { db } from "./db";
import { taskTemplates, tasks } from "./db/schema";
import { and, eq } from "drizzle-orm";
import type { UserSettings } from "./db/schema";

export async function getUserTasks(userId: string, settings: UserSettings) {
  // 1. Get all templates for this user's journey
  const templates = await db
    .select()
    .from(taskTemplates)
    .where(
      and(
        eq(taskTemplates.originCountry, settings.originCountry),
        eq(taskTemplates.destinationCountry, settings.destinationCountry),
        eq(taskTemplates.visaType, settings.visaType),
        eq(taskTemplates.isActive, true)
      )
    );

  // 2. Filter based on user profile
  const filteredTemplates = templates.filter(template => {
    if (template.requiresPartner && settings.applicantType === "single") return false;
    if (template.requiresPets && !settings.hasPets) return false;
    if (template.requiresContractor && !settings.isContractor) return false;
    return true;
  });

  // 3. Get user's completion records
  const completions = await db
    .select()
    .from(tasks)
    .where(eq(tasks.userId, userId));

  const completionMap = new Map(completions.map(t => [t.taskKey, t]));

  // 4. Merge templates with completion status
  return filteredTemplates.map(template => ({
    ...template,
    completed: completionMap.get(template.taskKey)?.completed ?? false,
    completedAt: completionMap.get(template.taskKey)?.completedAt ?? null,
    notes: completionMap.get(template.taskKey)?.notes ?? null,
  }));
}

export function groupTasksByPhase(tasks: ReturnType<typeof getUserTasks> extends Promise<infer T> ? T : never) {
  const phases = new Map<string, {
    phaseId: string;
    phaseLabel: string;
    tasks: typeof tasks;
    completedCount: number;
    totalCount: number;
    progress: number;
  }>();

  for (const task of tasks) {
    if (!phases.has(task.phaseId)) {
      phases.set(task.phaseId, {
        phaseId: task.phaseId,
        phaseLabel: task.phaseLabel,
        tasks: [],
        completedCount: 0,
        totalCount: 0,
        progress: 0,
      });
    }

    const phase = phases.get(task.phaseId)!;
    phase.tasks.push(task);
    phase.totalCount++;
    if (task.completed) phase.completedCount++;
    phase.progress = Math.round((phase.completedCount / phase.totalCount) * 100);
  }

  return Array.from(phases.values()).sort((a, b) =>
    a.phaseId.localeCompare(b.phaseId)
  );
}
```

---

## ONBOARDING WIZARD

```typescript
// components/onboarding/OnboardingWizard.tsx
// 5-step wizard shown to new users only (onboardingCompleted = false)

// Step 1: Destination
// - Select destination country (ES, PT, IT, GR — only ES active initially)
// - Select destination city (Valencia, Alicante, Madrid, Barcelona, etc.)
// - Auto-populates income threshold from countryConfigs

// Step 2: Visa Type
// - Select visa type based on destination (DNV, D8, Entrepreneur)
// - Show citizenship timeline, tax regime, language requirement
// - "Special relationship" badge for PH→ES (2-year citizenship)

// Step 3: Applicants & Pets
// - Single / Couple / Family selector
// - Has pets? (yes/no) → if yes: how many? heaviest weight?
// - Going contractor? (yes/no) — unlocks contractor-specific tasks

// Step 4: Income & Finances
// - Origin country + local currency (auto-detected or manual)
// - Monthly base income (local currency)
// - Additional income sources (night differential, 13th month, secondary)
// - Current savings amount
// - Monthly savings capacity
// - EUR/local exchange rate (pre-filled from DB, user can override)
// - Any financial obligations (condo/mortgage, dependents in PH)

// Step 5: Timeline
// - Target visa application date
// - Target final move date
// - Generates milestone dates automatically

// On completion:
// - POST /api/onboarding with all collected data
// - Creates userSettings row with all values
// - Sets onboardingCompleted = true
// - Redirects to /dashboard
```

---

## MIDDLEWARE (with onboarding redirect)

```typescript
// middleware.ts

import { NextRequest, NextResponse } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

export async function middleware(request: NextRequest) {
  const session = getSessionCookie(request);
  const { pathname } = request.nextUrl;

  const authRoutes = ["/login", "/register"];
  const onboardingRoute = "/onboarding";
  const protectedRoutes = ["/dashboard", "/phases", "/finances", "/deadlines", "/resources", "/spain-setup"];

  const isAuthRoute = authRoutes.some(r => pathname.startsWith(r));
  const isProtectedRoute = protectedRoutes.some(r => pathname.startsWith(r));
  const isOnboardingRoute = pathname.startsWith(onboardingRoute);

  // Not logged in → redirect to login
  if (!session && (isProtectedRoute || isOnboardingRoute)) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  // Logged in + auth route → redirect to dashboard
  if (session && isAuthRoute) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  // Logged in + no onboarding + trying to access dashboard → redirect to onboarding
  // (onboarding completion check happens in the API layer since middleware
  //  can't query DB — use a cookie set after onboarding to avoid DB hit per request)

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
```

---

## TURSO CLIENT

```typescript
// lib/db/index.ts

import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "./schema";

const client = createClient({
  url: process.env.TURSO_DATABASE_URL!,
  authToken: process.env.TURSO_AUTH_TOKEN!,
});

export const db = drizzle(client, { schema });
export type DB = typeof db;
```

```typescript
// drizzle.config.ts

import type { Config } from "drizzle-kit";

export default {
  schema: "./lib/db/schema.ts",
  out: "./drizzle/migrations",
  dialect: "turso",
  dbCredentials: {
    url: process.env.TURSO_DATABASE_URL!,
    authToken: process.env.TURSO_AUTH_TOKEN!,
  },
} satisfies Config;
```

---

## AUTHENTICATION

```typescript
// lib/auth.ts

import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { db } from "./db";
import * as schema from "./db/schema";

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: "sqlite",
    schema: {
      user: schema.users,
      session: schema.sessions,
      account: schema.accounts,
      verification: schema.verifications,
    },
  }),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false,
  },
  session: {
    expiresIn: 60 * 60 * 24 * 30,  // 30 days
    updateAge: 60 * 60 * 24,
    cookieCache: { enabled: true, maxAge: 60 * 5 },
  },
});

export type Session = typeof auth.$Infer.Session;
export type User = typeof auth.$Infer.Session.user;
```

```typescript
// lib/auth-client.ts

import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient({
  baseURL: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
});

export const { signIn, signOut, signUp, useSession } = authClient;
```

---

## API ROUTES

```typescript
// app/api/auth/[...all]/route.ts
import { auth } from "@/lib/auth";
import { toNextJsHandler } from "better-auth/next-js";
export const { GET, POST } = toNextJsHandler(auth);
```

```typescript
// app/api/onboarding/route.ts
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { userSettings } from "@/lib/db/schema";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { nanoid } from "nanoid";

export async function POST(req: NextRequest) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();

  await db.insert(userSettings).values({
    id: nanoid(),
    userId: session.user.id,
    onboardingCompleted: true,
    ...body,
  });

  return NextResponse.json({ success: true });
}
```

```typescript
// app/api/tasks/route.ts
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { tasks, userSettings } from "@/lib/db/schema";
import { auth } from "@/lib/auth";
import { getUserTasks, groupTasksByPhase } from "@/lib/tasks";
import { eq, and } from "drizzle-orm";
import { nanoid } from "nanoid";
import { headers } from "next/headers";

async function getSession() {
  return auth.api.getSession({ headers: await headers() });
}

export async function GET() {
  const session = await getSession();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const settings = await db
    .select()
    .from(userSettings)
    .where(eq(userSettings.userId, session.user.id))
    .limit(1);

  if (!settings[0]) return NextResponse.json({ phases: [] });

  const userTasks = await getUserTasks(session.user.id, settings[0]);
  const phases = groupTasksByPhase(userTasks);

  return NextResponse.json({ phases, totalTasks: userTasks.length, completedTasks: userTasks.filter(t => t.completed).length });
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { taskKey, completed, notes } = await req.json();

  const existing = await db
    .select()
    .from(tasks)
    .where(and(eq(tasks.userId, session.user.id), eq(tasks.taskKey, taskKey)))
    .limit(1);

  if (existing.length > 0) {
    const updated = await db
      .update(tasks)
      .set({ completed, completedAt: completed ? new Date() : null, notes, updatedAt: new Date() })
      .where(eq(tasks.id, existing[0].id))
      .returning();
    return NextResponse.json(updated[0]);
  } else {
    const created = await db
      .insert(tasks)
      .values({ id: nanoid(), userId: session.user.id, taskKey, completed, completedAt: completed ? new Date() : null, notes })
      .returning();
    return NextResponse.json(created[0]);
  }
}
```

```typescript
// app/api/savings/route.ts
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { savingsHistory, userSettings } from "@/lib/db/schema";
import { auth } from "@/lib/auth";
import { eq } from "drizzle-orm";
import { nanoid } from "nanoid";
import { headers } from "next/headers";

async function getSession() {
  return auth.api.getSession({ headers: await headers() });
}

export async function GET() {
  const session = await getSession();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const [settings, history] = await Promise.all([
    db.select().from(userSettings).where(eq(userSettings.userId, session.user.id)).limit(1),
    db.select().from(savingsHistory).where(eq(savingsHistory.userId, session.user.id)),
  ]);

  return NextResponse.json({ settings: settings[0] || null, history });
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();

  const existing = await db
    .select()
    .from(userSettings)
    .where(eq(userSettings.userId, session.user.id))
    .limit(1);

  if (existing.length > 0) {
    await db.update(userSettings).set({ ...body, updatedAt: new Date() }).where(eq(userSettings.userId, session.user.id));
  } else {
    await db.insert(userSettings).values({ id: nanoid(), userId: session.user.id, ...body });
  }

  if (body.currentSavingsLocal !== undefined) {
    const month = new Date().toISOString().slice(0, 7);
    await db.insert(savingsHistory).values({
      id: nanoid(),
      userId: session.user.id,
      amountLocal: body.currentSavingsLocal,
      amountEur: body.currentSavingsLocal / (body.eurLocalRate || 70.50),
      exchangeRate: body.eurLocalRate || 70.50,
      month,
    }).onConflictDoNothing();
  }

  return NextResponse.json({ success: true });
}
```

---

## AUTH PAGES

```typescript
// app/(auth)/login/page.tsx
"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import Link from "next/link";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    const { error } = await authClient.signIn.email({ email, password });
    if (error) { setError(error.message || "Invalid credentials"); setLoading(false); return; }
    router.push("/dashboard");
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="font-mono text-[#00d4aa] text-2xl font-bold mb-1">
            kikOS<span className="animate-pulse">_</span>
          </div>
          <p className="text-[#888] font-mono text-sm">relocation.roadmap --auth</p>
        </div>
        <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg p-6">
          <div className="flex items-center gap-2 mb-6 pb-4 border-b border-[#2a2a2a]">
            <div className="w-3 h-3 rounded-full bg-red-500"></div>
            <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
            <div className="w-3 h-3 rounded-full bg-green-500"></div>
            <span className="font-mono text-[#888] text-xs ml-2">login.sh</span>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="font-mono text-[#00d4aa] text-sm block mb-1">$ email</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} required
                className="w-full bg-[#0a0a0a] border border-[#2a2a2a] rounded px-3 py-2 text-white font-mono text-sm focus:outline-none focus:border-[#00d4aa] transition-colors"
                placeholder="you@example.com" />
            </div>
            <div>
              <label className="font-mono text-[#00d4aa] text-sm block mb-1">$ password</label>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)} required
                className="w-full bg-[#0a0a0a] border border-[#2a2a2a] rounded px-3 py-2 text-white font-mono text-sm focus:outline-none focus:border-[#00d4aa] transition-colors"
                placeholder="••••••••" />
            </div>
            {error && <div className="font-mono text-red-400 text-sm bg-red-400/10 border border-red-400/20 rounded px-3 py-2">✗ {error}</div>}
            <button type="submit" disabled={loading}
              className="w-full bg-[#00d4aa] text-[#0a0a0a] font-mono font-bold py-2 rounded hover:bg-[#00d4aa]/90 transition-colors disabled:opacity-50">
              {loading ? "authenticating..." : "$ login"}
            </button>
          </form>
          <p className="text-center font-mono text-[#888] text-sm mt-4">
            no account? <Link href="/register" className="text-[#00d4aa] hover:underline">register</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
```

---

## ENVIRONMENT VARIABLES

```bash
# .env.local

# Turso
TURSO_DATABASE_URL=libsql://your-db-name-yourorg.turso.io
TURSO_AUTH_TOKEN=your-turso-auth-token

# Better Auth
BETTER_AUTH_SECRET=your-32-char-secret-here
BETTER_AUTH_URL=https://your-app.vercel.app

# App
NEXT_PUBLIC_APP_URL=https://your-app.vercel.app
```

---

## VERCEL CONFIGURATION

```json
{
  "framework": "nextjs",
  "buildCommand": "npm run build",
  "devCommand": "npm run dev",
  "installCommand": "npm install",
  "env": {
    "TURSO_DATABASE_URL": "@turso-database-url",
    "TURSO_AUTH_TOKEN": "@turso-auth-token",
    "BETTER_AUTH_SECRET": "@better-auth-secret",
    "BETTER_AUTH_URL": "@better-auth-url",
    "NEXT_PUBLIC_APP_URL": "@next-public-app-url"
  }
}
```

```json
{
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "db:generate": "drizzle-kit generate",
    "db:migrate": "drizzle-kit migrate",
    "db:push": "drizzle-kit push",
    "db:studio": "drizzle-kit studio",
    "db:seed": "npx tsx lib/db/seed.ts"
  }
}
```

---

## SETUP INSTRUCTIONS

```bash
# 1. Install dependencies
npm install next react react-dom typescript
npm install better-auth
npm install drizzle-orm @libsql/client
npm install -D drizzle-kit tsx
npm install nanoid
npm install tailwindcss @tailwindcss/forms
npm install lucide-react

# 2. Create Turso database
turso db create kikostudio-relocation
turso db show kikostudio-relocation
turso db tokens create kikostudio-relocation

# 3. Push schema to Turso
npm run db:push

# 4. Seed reference data (country configs + task templates)
npm run db:seed

# 5. Run locally
npm run dev

# 6. Deploy to Vercel
vercel deploy

# 7. Add environment variables in Vercel dashboard
# Settings → Environment Variables → add all from .env.local

# 8. Run seed on production (once)
# Use Turso dashboard shell or turso db shell <db-name>
```

---

## APP SECTIONS

### 1. DASHBOARD

- Overall progress ring (% of all applicable tasks completed)
- Current phase indicator with `[ACTIVE]` badge
- Countdown: days to visa application date
- Countdown: days to final move date
- Savings progress bar (current vs target in EUR)
- Projected completion date based on monthly savings rate
- Quick stats: tasks completed / total / critical tasks pending
- Critical alerts panel: any Modelo 149 / BIR deadline / TIE window
- Welcome message with typing animation (personalized to user's journey)

---

### 2. PHASES

Phases render dynamically from taskTemplates filtered for user's profile.
Tasks with `requiresPets = true` only show if `hasPets = true`.
Tasks with `requiresPartner = true` only show if `applicantType != 'single'`.
Tasks with `requiresContractor = true` only show if `isContractor = true`.

Phase display:
- `[PENDING]` — not started
- `[ACTIVE]` — has at least one completed task, not all done
- `[COMPLETE]` — all tasks checked — dimmed and collapsed by default
- Critical tasks highlighted in amber with warning icon

---

### 3. FINANCIAL TRACKER

**Philippines Cash Flow (dynamic — uses userSettings values):**
- Base monthly income (local currency)
- + Night differential (if hasNightDiff)
- + 13th month amortized (if has13thMonth)
- + Secondary income (if hasSecondaryIncome)
- = Gross monthly
- - BIR tax (with OSD — calculated from graduated brackets)
- - Government contributions- - Condo/mortgage (if hasCondoOrMortgage)
- - Living expenses
- = Net savings capacity
- All fields editable inline, auto-saves to userSettings

**Spain Monthly Budget (pre-filled based on destination city):**
- Rent range for destination city
- All expense categories with ranges
- Total comfortable vs lean budget
- User can adjust any field

**Spain Income Preview:**
- Gross in EUR (converted at user's eurLocalRate)
- Tax under destination country's tax regime
- Social Security (Year 1 / Year 2+)
- Wise conversion loss (~0.6%)
- Net take-home
- Partner income estimate (if applicantType = couple)
- Combined surplus vs budget

**Savings Projection Chart:**
- Line chart: current savings trajectory vs target
- Shows when user will hit their buffer target
- Marks key milestones (visa application date, final move date)

**One-Time Costs:**
- Pre-populated based on user profile
  - Cat costs only if hasPets
  - Partner-related costs only if couple
- User can adjust individual line items
- Running total auto-calculated

**EUR/Local Rate Field:**
- Default from countryConfigs
- User can override
- Updates ALL calculations in real time when changed

---

### 4. DEADLINES

Deadlines are dynamic based on user's visaApplicationDate and finalMoveDate.
Critical deadlines shown with red/amber highlights and dashboard alerts.

Key deadlines (Philippines → Spain DNV):
- Within 30 days of UGE approval: Book TIE Cita Previa
- Within 6 months of SS registration: File Modelo 149 (BECKHAM LAW — CRITICAL)
- Within 30–45 days of fingerprints: Collect TIE card
- 6 months before final move: Start cat medical prep (if hasPets)
- 3 months before visa trip: Begin DFA apostille process
- April 15 annually: PH BIR annual return
- Quarterly: BIR 1701Q filings
- 60 days before TIE expiry: File DNV renewal (Year 3)
- Year 2: DELE A2 + CCSE exams for citizenship

---

### 5. RESOURCES

Organized reference links — filtered by user's journey profile.
PH-specific resources only shown to users with originCountry = "PH".
Spain-specific resources shown to all users with destinationCountry = "ES".

Categories: Immigration · Tax PH · Tax Spain · Banking · Pet Relocation · Housing · Jobs · Language

**Immigration:**
- LAKBYTE — Spain DNV specialists (immigration lawyer)
- UGE-CE (Unidad de Grandes Empresas) — official DNV processing unit
- Spainguru community — spainguru.es
- Mercurio portal — online UGE submission platform

**Tax — Philippines:**
- BIR eFPS / eBIRForms — online filing
- Taxumo — BIR-accredited electronic tax platform
- BIR Form 1901 — self-employed registration
- BIR Form 1701Q — quarterly income tax return
- BIR Form 1701 — annual income tax return
- BIR Form 1905 — update RDO / non-resident status
- BIR Form 0901 — tax treaty relief application

**Tax — Spain:**
- Declarando — affordable online gestor (€25–€50/month)
- Agencia Tributaria — Spanish tax authority
- Modelo 149 — Beckham Law election (file within 6 months of SS registration)
- Modelo 151 — annual Beckham Law tax return

**Banking & Money Transfer:**
- Wise (wise.com) — PHP to EUR (~0.6% fee vs ~10% bank rate)
- BPI — Philippine salary account (request ₱250,000+ daily limit)
- N26 — Spanish bank (English app, free account)
- BBVA — alternative Spanish bank

**Pet Relocation (PH only):**
- PetTransPRO Philippines — pettranspro.com
- Asia Relocation Philippines — asia-relocation.com
- BAI (Bureau of Animal Industry) — PH export permit
- KLM — in-cabin pets MNL→AMS→VLC
- Air France — in-cabin pets MNL→CDG→VLC

**Housing — Valencia:**
- Idealista (idealista.com)
- Fotocasa (fotocasa.es)
- Spotahome (spotahome.com) — furnished monthly rentals
- Facebook: "Filipinos in Valencia"
- Facebook: "Alquiler Valencia Particulares"

**Jobs (Partner — Tourism):**
- Turijobs (turijobs.com)
- InfoJobs (infojobs.net)
- Englishjobs.es
- Adecco Spain / Randstad Spain

**Spanish Language (Citizenship Prep):**
- Instituto Cervantes — DELE A2 exam
- CCSE exam — Spanish civics test
- Duolingo / Babbel / Tandem / HelloTalk

---

### 6. SPAIN SETUP (Post-Arrival Tracker)

Milestone checklists for life after arriving in Spain.
Partner tasks only show if applicantType = couple.
Pet tasks only show if hasPets = true.

**Week 1:**
- [ ] TIE fingerprint appointment attended (Policía Nacional)
- [ ] Empadronamiento completed (Valencia city hall)
- [ ] Spanish bank account activated
- [ ] Fiber internet connected
- [ ] Spanish SIM cards activated (Digi)
- [ ] Cats registered with local vet (if hasPets)
- [ ] Feliway diffusers installed (if hasPets)

**Month 1:**
- [ ] 🚨 Modelo 149 filed (Beckham Law — CRITICAL)
- [ ] RETA autónomo Social Security registration complete
- [ ] Agencia Tributaria registration complete
- [ ] TIE cards collected (30–45 days after fingerprints)
- [ ] NIE numbers confirmed
- [ ] Partner begins tourism job applications (if couple)
- [ ] Gestor engaged for ongoing quarterly compliance

**Months 2–3:**
- [ ] Partner secures first local hospitality job (if couple)
- [ ] First Wise → Spanish bank transfer confirmed
- [ ] Monthly budget reviewed against actual spending
- [ ] Spanish private pension plan opened (€1,500/year deductible)
- [ ] Beckham Law status confirmed active with gestor

**Year 1 Milestones:**
- [ ] DNV first anniversary — gestor confirms conditions still met
- [ ] Spanish conversational level (target B1 by month 12)
- [ ] Partner income stable and growing (if couple)
- [ ] Modelo 151 annual Beckham Law return filed
- [ ] PH final transition year BIR return filed (last Philippine filing)
- [ ] Absence days tracked (no extended gaps outside Spain)

**Year 2 — Citizenship Preparation:**
- [ ] DELE A2 Spanish exam booked and passed
- [ ] CCSE civics exam booked and passed
- [ ] 2-year continuous residency confirmed
- [ ] Clean Spanish criminal record (Antecedentes Penales) obtained
- [ ] Citizenship application (naturalización por residencia) submitted
- [ ] 🎉 EU passport received

---

## DESIGN SYSTEM

```css
/* kikOS Terminal Theme */
--bg-primary:    #0a0a0a;
--bg-secondary:  #1a1a1a;
--bg-tertiary:   #1e1e1e;
--border:        #2a2a2a;
--accent:        #00d4aa;
--accent-dim:    rgba(0, 212, 170, 0.2);
--text-primary:  #ffffff;
--text-secondary:#888888;
--text-tertiary: #555555;
--success:       #22c55e;
--warning:       #f59e0b;
--danger:        #ef4444;
--font-mono:     'JetBrains Mono', 'Fira Code', monospace;
--font-sans:     'Inter', sans-serif;
```

**UI Patterns:**
- Terminal window chrome (red/yellow/green dots) on all cards
- Blinking cursor `_` on section headers and logo
- Monospace font for labels, values, navigation, badges
- Progress bars: `[████████░░] 80%`
- Checkboxes: `[✓]` / `[ ]`
- Phase badges: `[ACTIVE]` / `[COMPLETE]` / `[PENDING]` / `[LOCKED]`
- Typing animation on dashboard welcome
- Sidebar navigation with accent highlight on active route
- Critical task cards: amber left border + warning icon

---

## DATA FLOW

```
New user registers
→ onboardingCompleted = false
→ redirected to /onboarding wizard (5 steps)
→ POST /api/onboarding (creates userSettings row)
→ redirected to /dashboard

Returning user logs in
→ onboardingCompleted = true
→ straight to /dashboard

Dashboard loads
→ GET /api/tasks (returns phases + tasks filtered by user profile)
→ GET /api/savings (returns settings + savings history)
→ All rendered with user's personalized data

User checks task
→ POST /api/tasks { taskKey, completed: true }
→ Optimistic UI update → Turso persists → progress recalculates

User updates savings
→ POST /api/savings { currentSavingsLocal, eurLocalRate }
→ Turso saves → savings history logged → chart updates → projections recalculate

Admin adds new country route
→ INSERT into countryConfigs + taskTemplates
→ New route available to users in onboarding wizard immediately
```

---

## CRITICAL FEATURES

1. **Onboarding wizard** — personalized roadmap from 5 questions
2. **Dynamic task filtering** — pet/partner/contractor tasks conditionally shown
3. **Optimistic UI** — task toggles feel instant, sync to Turso in background
4. **Real-time EUR/local rate** — changing rate recalculates all figures instantly
5. **Cross-device sync** — all state in Turso, works on phone + desktop
6. **Critical deadline alerts** — Modelo 149 / TIE window prominently flagged
7. **Savings projection chart** — trajectory vs target with milestone markers
8. **Multi-country ready** — adding a new route = seed data only, no code changes
9. **Mobile responsive** — primary use case is phone check-ins
10. **Print view** — clean printable checklist for offline reference

---

## BUILD ORDER

1. Turso DB setup + schema push
2. Seed countryConfigs + taskTemplates (npm run db:seed)
3. Better Auth setup + API route
4. Middleware (auth + onboarding redirect)
5. Login + Register pages (kikOS theme)
6. Onboarding wizard (5 steps)
7. Dashboard layout + sidebar navigation
8. Tasks API + phase checklist UI
9. Savings API + financial tracker UI
10. Deadlines page
11. Resources page
12. Spain Setup tracker
13. Savings projection chart
14. Mobile responsiveness pass
15. Deploy to Vercel + configure env vars

---

## FUTURE ROADMAP (V3+)

- Portugal D8 route (seed data only — no code changes needed)
- US → ES DNV route (different IRS/SSA tax tasks instead of BIR)
- UK → ES DNV route
- IT → DNV, GR → DNV routes
- Community features (tips per task, upvoted notes, gestor reviews)
- Freemium model (basic free / financial tracker + deadlines paid)
- Wise affiliate integration (revenue on every signup referral)
- Partner tourism job board integration (Turijobs API)
- Mobile app (React Native — shared business logic with web)
- Admin dashboard (manage countryConfigs + taskTemplates without code)
