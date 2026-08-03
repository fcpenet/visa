import { NextRequest, NextResponse } from "next/server";
import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/lib/db";
import { roadmaps, tasks } from "@/lib/db/schema";
import { requireSession } from "@/lib/session";

/** Ids of every roadmap this user owns — the scope for task-level writes. */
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
  const patch: { completed?: boolean; completedAt?: Date | null; notes?: string; updatedAt: Date } =
    { updatedAt: new Date() };

  if (typeof body.completed === "boolean") {
    patch.completed = body.completed;
    patch.completedAt = body.completed ? new Date() : null;
  }
  if (typeof body.notes === "string") patch.notes = body.notes;

  const updated = await db
    .update(tasks)
    .set(patch)
    .where(and(eq(tasks.id, params.id), inArray(tasks.roadmapId, owned)))
    .returning();

  if (updated.length === 0) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(updated[0]);
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  const user = await requireSession();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const owned = await ownedRoadmapIds(user.id);
  if (owned.length === 0) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const deleted = await db
    .delete(tasks)
    .where(and(eq(tasks.id, params.id), inArray(tasks.roadmapId, owned)))
    .returning();

  if (deleted.length === 0) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ success: true });
}
