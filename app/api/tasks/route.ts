import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { nanoid } from "nanoid";
import { db } from "@/lib/db";
import { tasks } from "@/lib/db/schema";
import { requireSession } from "@/lib/session";
import { resolveRoadmap } from "@/lib/roadmaps";
import { getUserTasks, groupTasksByPhase, taskStats } from "@/lib/tasks";

export async function GET(req: NextRequest) {
  const user = await requireSession();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const roadmap = await resolveRoadmap(user.id, req.nextUrl.searchParams.get("roadmapId"));
  if (!roadmap) return NextResponse.json({ phases: [], totalTasks: 0, completedTasks: 0 });

  const userTasks = await getUserTasks(roadmap.id, roadmap);
  const stats = taskStats(userTasks);

  return NextResponse.json({
    roadmapId: roadmap.id,
    phases: groupTasksByPhase(userTasks),
    totalTasks: stats.total,
    completedTasks: stats.completed,
  });
}

export async function POST(req: NextRequest) {
  const user = await requireSession();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const taskKey = typeof body.taskKey === "string" ? body.taskKey : null;
  if (!taskKey) return NextResponse.json({ error: "taskKey is required" }, { status: 400 });

  const roadmap = await resolveRoadmap(user.id, body.roadmapId);
  if (!roadmap) return NextResponse.json({ error: "No roadmap selected" }, { status: 409 });

  const completed = Boolean(body.completed);
  const notes = typeof body.notes === "string" ? body.notes : null;

  const existing = await db
    .select()
    .from(tasks)
    .where(and(eq(tasks.roadmapId, roadmap.id), eq(tasks.taskKey, taskKey)))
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
      roadmapId: roadmap.id,
      taskKey,
      completed,
      completedAt: completed ? new Date() : null,
      notes,
    })
    .returning();

  return NextResponse.json(created[0]);
}
