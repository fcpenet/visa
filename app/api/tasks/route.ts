import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { nanoid } from "nanoid";
import { db } from "@/lib/db";
import { tasks } from "@/lib/db/schema";
import { getSession, getUserSettings } from "@/lib/session";
import { getUserTasks, groupTasksByPhase, taskStats } from "@/lib/tasks";

export async function GET() {
  const session = await getSession();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const settings = await getUserSettings(session.user.id);
  if (!settings) return NextResponse.json({ phases: [], totalTasks: 0, completedTasks: 0 });

  const userTasks = await getUserTasks(session.user.id, settings);
  const stats = taskStats(userTasks);

  return NextResponse.json({
    phases: groupTasksByPhase(userTasks),
    totalTasks: stats.total,
    completedTasks: stats.completed,
  });
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const taskKey = typeof body.taskKey === "string" ? body.taskKey : null;
  if (!taskKey) return NextResponse.json({ error: "taskKey is required" }, { status: 400 });

  const completed = Boolean(body.completed);
  const notes = typeof body.notes === "string" ? body.notes : null;

  const existing = await db
    .select()
    .from(tasks)
    .where(and(eq(tasks.userId, session.user.id), eq(tasks.taskKey, taskKey)))
    .limit(1);

  if (existing.length > 0) {
    const updated = await db
      .update(tasks)
      .set({
        completed,
        completedAt: completed ? new Date() : null,
        notes: notes ?? existing[0].notes,
        updatedAt: new Date(),
      })
      .where(eq(tasks.id, existing[0].id))
      .returning();
    return NextResponse.json(updated[0]);
  }

  const created = await db
    .insert(tasks)
    .values({
      id: nanoid(),
      userId: session.user.id,
      taskKey,
      completed,
      completedAt: completed ? new Date() : null,
      notes,
    })
    .returning();

  return NextResponse.json(created[0]);
}
