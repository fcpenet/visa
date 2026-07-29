import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { nanoid } from "nanoid";
import { db } from "@/lib/db";
import { savingsHistory, userSettings } from "@/lib/db/schema";
import { getSession } from "@/lib/session";
import { pickSettings, validateSettings } from "@/lib/validate";
import { currentMonth, toEur } from "@/lib/utils";

export async function GET() {
  const session = await getSession();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const [settings, history] = await Promise.all([
    db.select().from(userSettings).where(eq(userSettings.userId, session.user.id)).limit(1),
    db.select().from(savingsHistory).where(eq(savingsHistory.userId, session.user.id)),
  ]);

  return NextResponse.json({
    settings: settings[0] || null,
    history: history.sort((a, b) => a.month.localeCompare(b.month)),
  });
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const patch = pickSettings(await req.json());
  const invalid = validateSettings(patch);
  if (invalid) return NextResponse.json({ error: invalid }, { status: 400 });

  const existing = await db
    .select()
    .from(userSettings)
    .where(eq(userSettings.userId, session.user.id))
    .limit(1);

  const rate = patch.eurLocalRate ?? existing[0]?.eurLocalRate ?? 70.5;
  const values = {
    ...patch,
    ...(patch.currentSavingsLocal !== undefined
      ? { currentSavingsEur: toEur(patch.currentSavingsLocal, rate) }
      : {}),
    updatedAt: new Date(),
  };

  if (existing.length > 0) {
    await db.update(userSettings).set(values).where(eq(userSettings.userId, session.user.id));
  } else {
    await db.insert(userSettings).values({ id: nanoid(), userId: session.user.id, ...values });
  }

  // Log a monthly snapshot; one row per user per month.
  if (patch.currentSavingsLocal !== undefined) {
    const month = currentMonth();
    const amountEur = toEur(patch.currentSavingsLocal, rate);

    await db
      .insert(savingsHistory)
      .values({
        id: nanoid(),
        userId: session.user.id,
        amountLocal: patch.currentSavingsLocal,
        amountEur,
        exchangeRate: rate,
        month,
      })
      .onConflictDoUpdate({
        target: [savingsHistory.userId, savingsHistory.month],
        set: { amountLocal: patch.currentSavingsLocal, amountEur, exchangeRate: rate },
      });
  }

  return NextResponse.json({ success: true });
}
