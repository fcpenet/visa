import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { roadmaps } from "@/lib/db/schema";
import { requireSession } from "@/lib/session";
import { ACTIVE_ROADMAP_COOKIE, getOwnedRoadmap, listRoadmaps } from "@/lib/roadmaps";
import { pickSettings, validateSettings } from "@/lib/validate";

type Params = { params: { id: string } };

/** Rename, or update any journey/financial field on this roadmap. */
export async function PATCH(req: NextRequest, { params }: Params) {
  const user = await requireSession();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const owned = await getOwnedRoadmap(user.id, params.id);
  if (!owned) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = await req.json();
  const patch = pickSettings(body);
  const invalid = validateSettings(patch);
  if (invalid) return NextResponse.json({ error: invalid }, { status: 400 });

  const values: Record<string, unknown> = { ...patch, updatedAt: new Date() };

  if (typeof body?.name === "string") {
    const name = body.name.trim();
    if (!name) return NextResponse.json({ error: "name cannot be empty" }, { status: 400 });
    values.name = name.slice(0, 60);
  }

  const [updated] = await db
    .update(roadmaps)
    .set(values)
    .where(and(eq(roadmaps.id, params.id), eq(roadmaps.userId, user.id)))
    .returning();

  return NextResponse.json({ roadmap: updated });
}

/** Deleting cascades to that roadmap's tasks, deposits, savings and obligations. */
export async function DELETE(_req: NextRequest, { params }: Params) {
  const user = await requireSession();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const owned = await getOwnedRoadmap(user.id, params.id);
  if (!owned) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await db
    .delete(roadmaps)
    .where(and(eq(roadmaps.id, params.id), eq(roadmaps.userId, user.id)));

  const remaining = await listRoadmaps(user.id);
  const res = NextResponse.json({ success: true, remaining: remaining.length });

  // Repoint the cookie so the next request doesn't resolve a deleted roadmap.
  if (remaining.length > 0) {
    res.cookies.set(ACTIVE_ROADMAP_COOKIE, remaining[0].id, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
  } else {
    res.cookies.delete(ACTIVE_ROADMAP_COOKIE);
  }

  return res;
}
