import { NextRequest, NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { nanoid } from "nanoid";
import { db } from "@/lib/db";
import { userObligations } from "@/lib/db/schema";
import { requireSession } from "@/lib/session";
import { resolveRoadmap } from "@/lib/roadmaps";
import { MAX_OBLIGATIONS, parseObligation } from "@/lib/obligations";

export async function GET(req: NextRequest) {
  const user = await requireSession();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const roadmap = await resolveRoadmap(user.id, req.nextUrl.searchParams.get("roadmapId"));
  if (!roadmap) return NextResponse.json({ obligations: [] });

  const obligations = await db
    .select()
    .from(userObligations)
    .where(eq(userObligations.roadmapId, roadmap.id))
    .orderBy(asc(userObligations.sortOrder), asc(userObligations.createdAt));

  return NextResponse.json({ roadmapId: roadmap.id, obligations });
}

export async function POST(req: NextRequest) {
  const user = await requireSession();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const parsed = parseObligation(body);
  if (!parsed) {
    return NextResponse.json(
      { error: "label is required and amountLocal must be 0 or more" },
      { status: 400 }
    );
  }

  const roadmap = await resolveRoadmap(user.id, body?.roadmapId);
  if (!roadmap) return NextResponse.json({ error: "No roadmap selected" }, { status: 409 });

  const existing = await db
    .select({ id: userObligations.id })
    .from(userObligations)
    .where(eq(userObligations.roadmapId, roadmap.id));

  if (existing.length >= MAX_OBLIGATIONS) {
    return NextResponse.json(
      { error: `You can track up to ${MAX_OBLIGATIONS} obligations` },
      { status: 400 }
    );
  }

  const [created] = await db
    .insert(userObligations)
    .values({
      id: nanoid(),
      roadmapId: roadmap.id,
      label: parsed.label,
      amountLocal: parsed.amountLocal,
      sortOrder: existing.length,
    })
    .returning();

  return NextResponse.json({ obligation: created });
}
