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

// Roadmaps — one row per journey. A user may hold several (Spain DNV, Portugal D8,
// …) and each is fully self-contained: its own profile, money, dates and progress.
export const roadmaps = sqliteTable("roadmaps", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull().default("My roadmap"),  // "Spain DNV", "Portugal backup"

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
}, (table) => ({
  userIdx: index("roadmaps_user_idx").on(table.userId),
}));

// Task completion — one row per roadmap per task
export const tasks = sqliteTable("tasks", {
  id: text("id").primaryKey(),
  roadmapId: text("roadmap_id").notNull().references(() => roadmaps.id, { onDelete: "cascade" }),
  taskKey: text("task_key").notNull(),
  // references taskTemplates.taskKey for the roadmap's journey profile
  completed: integer("completed", { mode: "boolean" }).notNull().default(false),
  completedAt: integer("completed_at", { mode: "timestamp" }),
  notes: text("notes"),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
}, (table) => ({
  roadmapTaskUnique: unique("tasks_roadmap_task_unique").on(table.roadmapId, table.taskKey),
  roadmapIdx: index("tasks_roadmap_idx").on(table.roadmapId),
}));

// Savings history — monthly snapshots per roadmap
export const savingsHistory = sqliteTable("savings_history", {
  id: text("id").primaryKey(),
  roadmapId: text("roadmap_id").notNull().references(() => roadmaps.id, { onDelete: "cascade" }),
  amountLocal: real("amount_local").notNull(),
  amountEur: real("amount_eur").notNull(),
  exchangeRate: real("exchange_rate").notNull(),
  month: text("month").notNull(),                      // "2026-08"
  notes: text("notes"),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
}, (table) => ({
  roadmapMonthUnique: unique("savings_roadmap_month_unique").on(table.roadmapId, table.month),
  roadmapIdx: index("savings_roadmap_idx").on(table.roadmapId),
}));

// Custom monthly obligations — user-defined deductions in the origin cash flow,
// on top of the built-in condo/mortgage and living expenses fields.
export const userObligations = sqliteTable("user_obligations", {
  id: text("id").primaryKey(),
  roadmapId: text("roadmap_id").notNull().references(() => roadmaps.id, { onDelete: "cascade" }),
  label: text("label").notNull(),                       // "Car loan", "Tuition", "Parents"
  amountLocal: real("amount_local").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
}, (table) => ({
  roadmapIdx: index("user_obligations_roadmap_idx").on(table.roadmapId),
}));

// Savings deposits — the transaction ledger behind roadmaps.currentSavingsLocal.
// Each row explains one increment of that roadmap's running balance.
export const savingsDeposits = sqliteTable("savings_deposits", {
  id: text("id").primaryKey(),
  roadmapId: text("roadmap_id").notNull().references(() => roadmaps.id, { onDelete: "cascade" }),
  amountLocal: real("amount_local").notNull(),
  amountEur: real("amount_eur").notNull(),
  exchangeRate: real("exchange_rate").notNull(),
  occurredOn: text("occurred_on").notNull(),            // "2026-08-14"
  note: text("note"),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
}, (table) => ({
  roadmapIdx: index("savings_deposits_roadmap_idx").on(table.roadmapId),
  roadmapDateIdx: index("savings_deposits_roadmap_date_idx").on(table.roadmapId, table.occurredOn),
}));

// Deadline acknowledgments — tracks which critical alerts have been seen per roadmap
export const deadlineAcknowledgments = sqliteTable("deadline_acknowledgments", {
  id: text("id").primaryKey(),
  roadmapId: text("roadmap_id").notNull().references(() => roadmaps.id, { onDelete: "cascade" }),
  deadlineKey: text("deadline_key").notNull(),
  acknowledgedAt: integer("acknowledged_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
}, (table) => ({
  roadmapDeadlineUnique: unique("deadline_roadmap_unique").on(table.roadmapId, table.deadlineKey),
}));

// ─── INFERRED TYPES ──────────────────────────────────────────

export type User = typeof users.$inferSelect;
export type CountryConfig = typeof countryConfigs.$inferSelect;
export type TaskTemplate = typeof taskTemplates.$inferSelect;
export type Roadmap = typeof roadmaps.$inferSelect;
export type NewRoadmap = typeof roadmaps.$inferInsert;
/** @deprecated Kept as an alias while call sites migrate to Roadmap. */
export type UserSettings = Roadmap;
export type Task = typeof tasks.$inferSelect;
export type SavingsEntry = typeof savingsHistory.$inferSelect;
export type SavingsDeposit = typeof savingsDeposits.$inferSelect;
export type UserObligation = typeof userObligations.$inferSelect;
export type DeadlineAcknowledgment = typeof deadlineAcknowledgments.$inferSelect;
