import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { tasks } from "@/lib/db/schema";
import { getSession } from "@/lib/session";

type Params = { params: { id: string } };

export async function PATCH(req: NextRequest, { params }: Params) {
  const session = await getSession();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const patch: { completed?: boolean; completedAt?: Date | null; notes?: string; updatedAt: Date } =
    { updatedAt: new Date() };

  if (typeof body.completed === "boolean") {
    patch.completed = body.completed;
    patch.completedAt = body.completed ? new Date() : null;
  }
  if (typeof body.notes === "string") patch.notes = body.notes;

  // Scoped by userId so one user can never touch another's row.
  const updated = await db
    .update(tasks)
    .set(patch)
    .where(and(eq(tasks.id, params.id), eq(tasks.userId, session.user.id)))
    .returning();

  if (updated.length === 0) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(updated[0]);
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  const session = await getSession();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const deleted = await db
    .delete(tasks)
    .where(and(eq(tasks.id, params.id), eq(tasks.userId, session.user.id)))
    .returning();

  if (deleted.length === 0) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ success: true });
}
