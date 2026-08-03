import { NextRequest, NextResponse } from "next/server";
import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/lib/db";
import { roadmaps, savingsDeposits } from "@/lib/db/schema";
import { requireSession } from "@/lib/session";
import { applyBalance } from "@/lib/savings-write";

/** Removes a deposit and rolls the same amount back out of its roadmap's balance. */
export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const user = await requireSession();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const owned = await db
    .select({ id: roadmaps.id })
    .from(roadmaps)
    .where(eq(roadmaps.userId, user.id));

  const ownedIds = owned.map((r) => r.id);
  if (ownedIds.length === 0) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const deleted = await db
    .delete(savingsDeposits)
    .where(
      and(eq(savingsDeposits.id, params.id), inArray(savingsDeposits.roadmapId, ownedIds))
    )
    .returning();

  if (deleted.length === 0) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const roadmapRows = await db
    .select()
    .from(roadmaps)
    .where(eq(roadmaps.id, deleted[0].roadmapId))
    .limit(1);

  const roadmap = roadmapRows[0];
  if (roadmap) {
    // Never let a reversal push the balance below zero.
    const nextBalance = Math.max(0, roadmap.currentSavingsLocal - deleted[0].amountLocal);
    await applyBalance(roadmap.id, nextBalance, roadmap.eurLocalRate || 70.5);
  }

  return NextResponse.json({ success: true });
}
