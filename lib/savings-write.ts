import { eq } from "drizzle-orm";
import { nanoid } from "nanoid";
import { db } from "./db";
import { roadmaps, savingsHistory } from "./db/schema";
import { currentMonth, toEur } from "./utils";

/**
 * Keeps a roadmap's running balance and its current month snapshot in step with
 * the deposit ledger. Back-dated deposits still snapshot against the current
 * month — the balance is always "as of now", never a rewrite of a past month.
 */
export async function applyBalance(roadmapId: string, balanceLocal: number, rate: number) {
  const balanceEur = toEur(balanceLocal, rate);

  await db
    .update(roadmaps)
    .set({
      currentSavingsLocal: balanceLocal,
      currentSavingsEur: balanceEur,
      updatedAt: new Date(),
    })
    .where(eq(roadmaps.id, roadmapId));

  await db
    .insert(savingsHistory)
    .values({
      id: nanoid(),
      roadmapId,
      amountLocal: balanceLocal,
      amountEur: balanceEur,
      exchangeRate: rate,
      month: currentMonth(),
    })
    .onConflictDoUpdate({
      target: [savingsHistory.roadmapId, savingsHistory.month],
      set: { amountLocal: balanceLocal, amountEur: balanceEur, exchangeRate: rate },
    });
}
