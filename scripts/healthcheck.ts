// Health check: names the database it reached, then renders the dashboard data
// path for every account so a schema or data problem surfaces as a named failure
// rather than a page that 500s.
//
// Usage: npm run db:check
//
// The imports are dynamic on purpose. Static ES imports are hoisted above the
// config() call, so lib/db would be evaluated before .env.local is loaded and
// would silently connect to the local fallback file instead of Turso.
import { config } from "dotenv";
config({ path: ".env.local" });

async function main() {
  const { eq } = await import("drizzle-orm");
  const { db } = await import("../lib/db");
  const { roadmaps, users } = await import("../lib/db/schema");
  const { getUserTasks, groupTasksByPhase, taskStats } = await import("../lib/tasks");
  const { getDeadlines } = await import("../lib/deadlines");
  const { oneTimeCosts, originCashFlow, totalCosts } = await import("../lib/finance");
  const { savingsStatus } = await import("../lib/savings");

  console.log("database:", process.env.TURSO_DATABASE_URL || "file:./local.db (fallback)");
  const all = await db.select().from(users);

  for (const u of all) {
    const rms = await db.select().from(roadmaps).where(eq(roadmaps.userId, u.id));
    console.log(`\nUSER ${u.email} — ${rms.length} roadmap(s)`);

    for (const r of rms) {
      try {
        const t = await getUserTasks(r.id, r);
        const phases = groupTasksByPhase(t);
        const stats = taskStats(t);
        const target = totalCosts(oneTimeCosts(r));
        const goal = savingsStatus(r, target);
        const dl = getDeadlines(r);
        const flow = originCashFlow(r, []);
        console.log(
          `  ok "${r.name}" tasks=${stats.total} phases=${phases.length} target=${Math.round(target)} goal=${goal.state} deadlines=${dl.length} net=${Math.round(flow.netSavings)}`
        );
      } catch (e) {
        console.log(`  FAIL "${r.name}":`, (e as Error).message);
      }
    }
  }
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error("TOP-LEVEL FAIL:", (e as Error).message);
    process.exit(1);
  });
