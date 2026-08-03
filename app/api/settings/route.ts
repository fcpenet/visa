import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { roadmaps } from "@/lib/db/schema";
import { requireSession } from "@/lib/session";
import { resolveRoadmap } from "@/lib/roadmaps";
import { pickSettings, validateSettings } from "@/lib/validate";
import { toEur } from "@/lib/utils";

/** Settings are a view onto the active roadmap; pass ?roadmapId= to target another. */
export async function GET(req: NextRequest) {
  const user = await requireSession();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const roadmap = await resolveRoadmap(user.id, req.nextUrl.searchParams.get("roadmapId"));
  return NextResponse.json({ settings: roadmap });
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

  const [updated] = await db
    .update(roadmaps)
    .set(values)
    .where(eq(roadmaps.id, roadmap.id))
    .returning();

  return NextResponse.json({ settings: updated });
}
