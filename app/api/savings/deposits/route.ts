import { NextRequest, NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { nanoid } from "nanoid";
import { db } from "@/lib/db";
import { savingsDeposits } from "@/lib/db/schema";
import { requireSession } from "@/lib/session";
import { resolveRoadmap } from "@/lib/roadmaps";
import { applyBalance } from "@/lib/savings-write";
import { toEur } from "@/lib/utils";

export async function GET(req: NextRequest) {
  const user = await requireSession();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const roadmap = await resolveRoadmap(user.id, req.nextUrl.searchParams.get("roadmapId"));
  if (!roadmap) return NextResponse.json({ deposits: [] });

  const deposits = await db
    .select()
    .from(savingsDeposits)
    .where(eq(savingsDeposits.roadmapId, roadmap.id))
    .orderBy(desc(savingsDeposits.occurredOn), desc(savingsDeposits.createdAt));

  return NextResponse.json({ roadmapId: roadmap.id, deposits });
}

export async function POST(req: NextRequest) {
  const user = await requireSession();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const amountLocal = Number(body.amountLocal);

  if (!Number.isFinite(amountLocal) || amountLocal <= 0) {
    return NextResponse.json({ error: "amountLocal must be greater than 0" }, { status: 400 });
  }

  const occurredOn =
    typeof body.occurredOn === "string" && /^\d{4}-\d{2}-\d{2}$/.test(body.occurredOn)
      ? body.occurredOn
      : new Date().toISOString().slice(0, 10);

  const note = typeof body.note === "string" ? body.note.slice(0, 200) : null;

  const roadmap = await resolveRoadmap(user.id, body.roadmapId);
  if (!roadmap) {
    return NextResponse.json({ error: "Complete onboarding first" }, { status: 409 });
  }

  const rate = roadmap.eurLocalRate || 70.5;
  const amountEur = toEur(amountLocal, rate);
  const nextBalanceLocal = roadmap.currentSavingsLocal + amountLocal;

  const [deposit] = await db
    .insert(savingsDeposits)
    .values({
      id: nanoid(),
      roadmapId: roadmap.id,
      amountLocal,
      amountEur,
      exchangeRate: rate,
      occurredOn,
      note,
    })
    .returning();

  await applyBalance(roadmap.id, nextBalanceLocal, rate);

  return NextResponse.json({ deposit, currentSavingsLocal: nextBalanceLocal });
}
