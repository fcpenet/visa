import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { nanoid } from "nanoid";
import { db } from "@/lib/db";
import { roadmaps, savingsHistory } from "@/lib/db/schema";
import { requireSession } from "@/lib/session";
import { resolveRoadmap } from "@/lib/roadmaps";
import { pickSettings, validateSettings } from "@/lib/validate";
import { currentMonth, toEur } from "@/lib/utils";

export async function GET(req: NextRequest) {
  const user = await requireSession();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const roadmap = await resolveRoadmap(user.id, req.nextUrl.searchParams.get("roadmapId"));
  if (!roadmap) return NextResponse.json({ settings: null, history: [] });

  const history = await db
    .select()
    .from(savingsHistory)
    .where(eq(savingsHistory.roadmapId, roadmap.id));

  return NextResponse.json({
    settings: roadmap,
    history: history.sort((a, b) => a.month.localeCompare(b.month)),
  });
}

export async function POST(req: NextRequest) {
  const user = await requireSession();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const patch = pickSettings(body);
  const invalid = validateSettings(patch);
  if (invalid) return NextResponse.json({ error: invalid }, { status: 400 });

  const roadmap = await resolveRoadmap(user.id, body?.roadmapId);
  if (!roadmap) return NextResponse.json({ error: "No roadmap selected" }, { status: 409 });

  const rate = patch.eurLocalRate ?? roadmap.eurLocalRate ?? 70.5;
  const values = {
    ...patch,
    ...(patch.currentSavingsLocal !== undefined
      ? { currentSavingsEur: toEur(patch.currentSavingsLocal, rate) }
      : {}),
    updatedAt: new Date(),
  };

  await db.update(roadmaps).set(values).where(eq(roadmaps.id, roadmap.id));

  // Log a monthly snapshot; one row per roadmap per month.
  if (patch.currentSavingsLocal !== undefined) {
    const month = currentMonth();
    const amountEur = toEur(patch.currentSavingsLocal, rate);

    await db
      .insert(savingsHistory)
      .values({
        id: nanoid(),
        roadmapId: roadmap.id,
        amountLocal: patch.currentSavingsLocal,
        amountEur,
        exchangeRate: rate,
        month,
      })
      .onConflictDoUpdate({
        target: [savingsHistory.roadmapId, savingsHistory.month],
        set: { amountLocal: patch.currentSavingsLocal, amountEur, exchangeRate: rate },
      });
  }

  return NextResponse.json({ success: true });
}
