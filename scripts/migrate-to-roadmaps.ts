// One-off migration: user_settings (one row per user) → roadmaps (many per user),
// and re-scopes every child table from user_id to roadmap_id.
//
// Safe to re-run: each step checks whether it already happened.
// Usage: npx tsx scripts/migrate-to-roadmaps.ts

import { config as loadEnv } from "dotenv";
loadEnv({ path: ".env.local" });

import { createClient } from "@libsql/client";
import { nanoid } from "nanoid";

const url = process.env.TURSO_DATABASE_URL || "file:./local.db";
const client = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN });

async function tableExists(name: string) {
  const r = await client.execute({
    sql: "select name from sqlite_master where type = ? and name = ?",
    args: ["table", name],
  });
  return r.rows.length > 0;
}

async function count(table: string) {
  const r = await client.execute(`select count(*) n from ${table}`);
  return Number((r.rows[0] as Record<string, unknown>).n);
}

async function migrate() {
  console.log(`migrating ${url}\n`);

  if (!(await tableExists("user_settings")) && (await tableExists("roadmaps"))) {
    console.log("already migrated — nothing to do");
    return;
  }

  // 1. roadmaps
  await client.execute(`CREATE TABLE IF NOT EXISTS roadmaps (
    id text PRIMARY KEY NOT NULL,
    user_id text NOT NULL,
    name text DEFAULT 'My roadmap' NOT NULL,
    origin_country text DEFAULT 'PH' NOT NULL,
    destination_country text DEFAULT 'ES' NOT NULL,
    destination_city text DEFAULT 'Valencia' NOT NULL,
    visa_type text DEFAULT 'DNV' NOT NULL,
    applicant_type text DEFAULT 'couple' NOT NULL,
    has_pets integer DEFAULT false NOT NULL,
    pet_count integer DEFAULT 0 NOT NULL,
    pet_weight_kg real,
    is_contractor integer DEFAULT false NOT NULL,
    onboarding_completed integer DEFAULT false NOT NULL,
    current_savings_local real DEFAULT 0 NOT NULL,
    current_savings_eur real DEFAULT 0 NOT NULL,
    monthly_savings_local real DEFAULT 0 NOT NULL,
    local_currency text DEFAULT 'PHP' NOT NULL,
    eur_local_rate real DEFAULT 70.5 NOT NULL,
    base_monthly_local real DEFAULT 0 NOT NULL,
    has_night_diff integer DEFAULT false NOT NULL,
    night_diff_percent real DEFAULT 0 NOT NULL,
    has_13th_month integer DEFAULT false NOT NULL,
    has_secondary_income integer DEFAULT false NOT NULL,
    secondary_income_local real DEFAULT 0 NOT NULL,
    has_condo_or_mortgage integer DEFAULT false NOT NULL,
    condo_amortization_local real DEFAULT 0 NOT NULL,
    living_expenses_local real DEFAULT 0 NOT NULL,
    visa_application_date text,
    final_move_date text,
    current_phase integer DEFAULT 1 NOT NULL,
    created_at integer DEFAULT (unixepoch()) NOT NULL,
    updated_at integer DEFAULT (unixepoch()) NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON UPDATE no action ON DELETE cascade
  )`);
  await client.execute("CREATE INDEX IF NOT EXISTS roadmaps_user_idx ON roadmaps (user_id)");
  console.log("· roadmaps table ready");

  // 2. copy each user_settings row into a roadmap, naming it from its journey
  if (await tableExists("user_settings")) {
    const settings = await client.execute("select * from user_settings");
    for (const row of settings.rows as unknown as Array<Record<string, unknown>>) {
      const existing = await client.execute({
        sql: "select id from roadmaps where user_id = ?",
        args: [row.user_id as string],
      });
      if (existing.rows.length > 0) continue;

      const name = `${row.destination_country} ${row.visa_type}`;
      await client.execute({
        sql: `INSERT INTO roadmaps (
          id, user_id, name, origin_country, destination_country, destination_city, visa_type,
          applicant_type, has_pets, pet_count, pet_weight_kg, is_contractor, onboarding_completed,
          current_savings_local, current_savings_eur, monthly_savings_local, local_currency,
          eur_local_rate, base_monthly_local, has_night_diff, night_diff_percent, has_13th_month,
          has_secondary_income, secondary_income_local, has_condo_or_mortgage,
          condo_amortization_local, living_expenses_local, visa_application_date, final_move_date,
          current_phase, created_at, updated_at
        ) VALUES (${new Array(32).fill("?").join(",")})`,
        args: [
          nanoid(), row.user_id, name, row.origin_country, row.destination_country,
          row.destination_city, row.visa_type, row.applicant_type, row.has_pets, row.pet_count,
          row.pet_weight_kg, row.is_contractor, row.onboarding_completed,
          row.current_savings_local, row.current_savings_eur, row.monthly_savings_local,
          row.local_currency, row.eur_local_rate, row.base_monthly_local, row.has_night_diff,
          row.night_diff_percent, row.has_13th_month, row.has_secondary_income,
          row.secondary_income_local, row.has_condo_or_mortgage, row.condo_amortization_local,
          row.living_expenses_local, row.visa_application_date, row.final_move_date,
          row.current_phase, row.created_at, row.updated_at,
        ] as never,
      });
    }
    console.log(`· copied ${settings.rows.length} settings row(s) into roadmaps`);
  }

  // 3. child tables. They key off user_id today; rebuild them keyed off roadmap_id.
  //    Rows are carried over by mapping each user to their (single) migrated roadmap.
  const children: Array<{ table: string; create: string; indexes: string[]; columns: string[] }> = [
    {
      table: "tasks",
      create: `CREATE TABLE tasks (
        id text PRIMARY KEY NOT NULL,
        roadmap_id text NOT NULL,
        task_key text NOT NULL,
        completed integer DEFAULT false NOT NULL,
        completed_at integer,
        notes text,
        created_at integer DEFAULT (unixepoch()) NOT NULL,
        updated_at integer DEFAULT (unixepoch()) NOT NULL,
        FOREIGN KEY (roadmap_id) REFERENCES roadmaps(id) ON UPDATE no action ON DELETE cascade,
        CONSTRAINT tasks_roadmap_task_unique UNIQUE(roadmap_id, task_key)
      )`,
      indexes: ["CREATE INDEX tasks_roadmap_idx ON tasks (roadmap_id)"],
      columns: ["id", "task_key", "completed", "completed_at", "notes", "created_at", "updated_at"],
    },
    {
      table: "savings_history",
      create: `CREATE TABLE savings_history (
        id text PRIMARY KEY NOT NULL,
        roadmap_id text NOT NULL,
        amount_local real NOT NULL,
        amount_eur real NOT NULL,
        exchange_rate real NOT NULL,
        month text NOT NULL,
        notes text,
        created_at integer DEFAULT (unixepoch()) NOT NULL,
        FOREIGN KEY (roadmap_id) REFERENCES roadmaps(id) ON UPDATE no action ON DELETE cascade,
        CONSTRAINT savings_roadmap_month_unique UNIQUE(roadmap_id, month)
      )`,
      indexes: ["CREATE INDEX savings_roadmap_idx ON savings_history (roadmap_id)"],
      columns: ["id", "amount_local", "amount_eur", "exchange_rate", "month", "notes", "created_at"],
    },
    {
      table: "savings_deposits",
      create: `CREATE TABLE savings_deposits (
        id text PRIMARY KEY NOT NULL,
        roadmap_id text NOT NULL,
        amount_local real NOT NULL,
        amount_eur real NOT NULL,
        exchange_rate real NOT NULL,
        occurred_on text NOT NULL,
        note text,
        created_at integer DEFAULT (unixepoch()) NOT NULL,
        FOREIGN KEY (roadmap_id) REFERENCES roadmaps(id) ON UPDATE no action ON DELETE cascade
      )`,
      indexes: [
        "CREATE INDEX savings_deposits_roadmap_idx ON savings_deposits (roadmap_id)",
        "CREATE INDEX savings_deposits_roadmap_date_idx ON savings_deposits (roadmap_id, occurred_on)",
      ],
      columns: ["id", "amount_local", "amount_eur", "exchange_rate", "occurred_on", "note", "created_at"],
    },
    {
      table: "user_obligations",
      create: `CREATE TABLE user_obligations (
        id text PRIMARY KEY NOT NULL,
        roadmap_id text NOT NULL,
        label text NOT NULL,
        amount_local real NOT NULL,
        sort_order integer DEFAULT 0 NOT NULL,
        created_at integer DEFAULT (unixepoch()) NOT NULL,
        updated_at integer DEFAULT (unixepoch()) NOT NULL,
        FOREIGN KEY (roadmap_id) REFERENCES roadmaps(id) ON UPDATE no action ON DELETE cascade
      )`,
      indexes: ["CREATE INDEX user_obligations_roadmap_idx ON user_obligations (roadmap_id)"],
      columns: ["id", "label", "amount_local", "sort_order", "created_at", "updated_at"],
    },
    {
      table: "deadline_acknowledgments",
      create: `CREATE TABLE deadline_acknowledgments (
        id text PRIMARY KEY NOT NULL,
        roadmap_id text NOT NULL,
        deadline_key text NOT NULL,
        acknowledged_at integer DEFAULT (unixepoch()) NOT NULL,
        FOREIGN KEY (roadmap_id) REFERENCES roadmaps(id) ON UPDATE no action ON DELETE cascade,
        CONSTRAINT deadline_roadmap_unique UNIQUE(roadmap_id, deadline_key)
      )`,
      indexes: [],
      columns: ["id", "deadline_key", "acknowledged_at"],
    },
  ];

  for (const child of children) {
    if (!(await tableExists(child.table))) {
      await client.execute(child.create);
      for (const idx of child.indexes) await client.execute(idx);
      console.log(`· ${child.table} created`);
      continue;
    }

    const info = await client.execute(`pragma table_info(${child.table})`);
    const hasRoadmapId = (info.rows as unknown as Array<{ name: string }>).some(
      (c) => c.name === "roadmap_id"
    );
    if (hasRoadmapId) {
      console.log(`· ${child.table} already scoped to roadmap_id`);
      continue;
    }

    const rows = await count(child.table);
    const cols = child.columns.join(", ");

    await client.execute(`ALTER TABLE ${child.table} RENAME TO ${child.table}_old`);
    await client.execute(child.create);
    for (const idx of child.indexes) await client.execute(idx);

    // Map each old row onto its user's roadmap.
    await client.execute(
      `INSERT INTO ${child.table} (roadmap_id, ${cols})
       SELECT r.id, ${child.columns.map((c) => `o.${c}`).join(", ")}
       FROM ${child.table}_old o
       JOIN roadmaps r ON r.user_id = o.user_id`
    );

    const carried = await count(child.table);
    await client.execute(`DROP TABLE ${child.table}_old`);
    console.log(`· ${child.table} re-scoped (${carried}/${rows} rows carried)`);
  }

  // 4. user_settings is now fully represented by roadmaps
  if (await tableExists("user_settings")) {
    await client.execute("DROP TABLE user_settings");
    console.log("· dropped user_settings");
  }

  console.log(`\ndone — ${await count("roadmaps")} roadmap(s)`);
}

migrate()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
