// Seeds the shared reference tables. Idempotent — safe to re-run.
// Usage: npm run db:seed

import { config as loadEnv } from "dotenv";
import { PH_ES_DNV_TASKS } from "./seed-data";

const ORIGIN = "PH";
const DEST = "ES";
const VISA = "DNV";

async function seed() {
  // Load the env BEFORE importing the db module. Static `import` statements are
  // hoisted and would evaluate lib/db/index.ts first, which reads
  // TURSO_DATABASE_URL at module scope — it would silently fall back to the
  // local SQLite file and seed the wrong database.
  loadEnv({ path: ".env.local" });

  const { db } = await import("./index");
  const { countryConfigs, taskTemplates } = await import("./schema");

  const target = process.env.TURSO_DATABASE_URL || "file:./local.db";
  console.log(`seeding ${target}`);

  await db
    .insert(countryConfigs)
    .values([
      {
        // deterministic id keeps re-runs idempotent (no unique index on the route)
        id: "ph-es-dnv",
        originCountry: "PH",
        destinationCountry: "ES",
        visaType: "DNV",
        visaLabel: "Spain Digital Nomad Visa",
        incomeSingle: 2849,
        incomeCouple: 3917, // 2849 + 1068 (75% SMI for first dependent)
        incomePerAdditional: 356, // 25% SMI per additional dependent
        citizenshipYears: 2, // Filipino special relationship — Article 22 Civil Code
        taxRegime: "beckham",
        taxRegimeLabel: "Beckham Law",
        taxRegimeRate: 0.24,
        taxRegimeWindowYears: 6,
        languageExam: "DELE_A2",
        languageExamLabel: "DELE A2 (Spanish — Instituto Cervantes)",
        civicsExam: "CCSE",
        petImportNotes:
          "Requires bilingual EN/ES health certificate. Rabies titer test mandatory. No quarantine with correct documents.",
        specialRelationship: true,
        isActive: true,
        lastUpdated: "2026-07",
      },
      // Future entries: PH→PT (D8), US→ES (DNV), UK→ES (DNV), etc.
    ])
    .onConflictDoNothing();

  await db
    .insert(taskTemplates)
    .values(
      PH_ES_DNV_TASKS.map((task) => ({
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
    )
    .onConflictDoNothing();

  console.log(
    `seeded: 1 country config, ${PH_ES_DNV_TASKS.length} task templates (${ORIGIN}→${DEST} ${VISA})`
  );
}

seed()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
