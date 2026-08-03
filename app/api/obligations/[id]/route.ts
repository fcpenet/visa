import { NextRequest, NextResponse } from "next/server";
import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/lib/db";
import { roadmaps, userObligations } from "@/lib/db/schema";
import { requireSession } from "@/lib/session";
import { MAX_LABEL_LENGTH } from "@/lib/obligations";

/** Ids of every roadmap this user owns — the scope for obligation writes. */
async function ownedRoadmapIds(userId: string) {
  const rows = await db
    .select({ id: roadmaps.id })
    .from(roadmaps)
    .where(eq(roadmaps.userId, userId));
  return rows.map((r) => r.id);
}

type Params = { params: { id: string } };

export async function PATCH(req: NextRequest, { params }: Params) {
  const user = await requireSession();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const owned = await ownedRoadmapIds(user.id);
  if (owned.length === 0) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = await req.json();
  const patch: { label?: string; amountLocal?: number; updatedAt: Date } = { updatedAt: new Date() };

  if (typeof body.label === "string") {
    const label = body.label.trim();
    if (!label) return NextResponse.json({ error: "label cannot be empty" }, { status: 400 });
    patch.label = label.slice(0, MAX_LABEL_LENGTH);
  }

  if (body.amountLocal !== undefined) {
    const amount = Number(body.amountLocal);
    if (!Number.isFinite(amount) || amount < 0) {
      return NextResponse.json({ error: "amountLocal must be 0 or more" }, { status: 400 });
    }
    patch.amountLocal = amount;
  }

  // Scoped to roadmaps this user owns so nobody can touch another account's row.
  const updated = await db
    .update(userObligations)
    .set(patch)
    .where(and(eq(userObligations.id, params.id), inArray(userObligations.roadmapId, owned)))
    .returning();

  if (updated.length === 0) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ obligation: updated[0] });
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  const user = await requireSession();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const owned = await ownedRoadmapIds(user.id);
  if (owned.length === 0) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const deleted = await db
    .delete(userObligations)
    .where(and(eq(userObligations.id, params.id), inArray(userObligations.roadmapId, owned)))
    .returning();

  if (deleted.length === 0) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ success: true });
}
