import { NextRequest, NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { db } from "@/lib/db";
import { roadmaps, userObligations } from "@/lib/db/schema";
import { requireSession } from "@/lib/session";
import { listRoadmaps, suggestRoadmapName, ACTIVE_ROADMAP_COOKIE } from "@/lib/roadmaps";
import { canCreateRoadmap } from "@/lib/entitlements";
import { pickSettings, validateSettings } from "@/lib/validate";
import { parseObligationList } from "@/lib/obligations";
import { toEur } from "@/lib/utils";

export async function GET() {
  const user = await requireSession();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const [all, allowance] = await Promise.all([
    listRoadmaps(user.id),
    canCreateRoadmap(user.id),
  ]);

  return NextResponse.json({ roadmaps: all, allowance });
}

export async function POST(req: NextRequest) {
  const user = await requireSession();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // Every creation path goes through the entitlement check — this is the seam a
  // paid plan hooks into later.
  const allowance = await canCreateRoadmap(user.id);
  if (!allowance.allowed) {
    return NextResponse.json(
      { error: allowance.reason ?? "Roadmap limit reached", allowance },
      { status: 402 }
    );
  }

  const body = await req.json();
  const patch = pickSettings(body);
  const invalid = validateSettings(patch);
  if (invalid) return NextResponse.json({ error: invalid }, { status: 400 });

  const existing = await listRoadmaps(user.id);
  const name =
    typeof body?.name === "string" && body.name.trim()
      ? body.name.trim().slice(0, 60)
      : suggestRoadmapName(
          existing,
          patch.destinationCountry ?? "ES",
          patch.visaType ?? "DNV"
        );

  const [created] = await db
    .insert(roadmaps)
    .values({
      id: nanoid(),
      userId: user.id,
      name,
      ...patch,
      currentSavingsEur: toEur(patch.currentSavingsLocal ?? 0, patch.eurLocalRate ?? 70.5),
      onboardingCompleted: true,
    })
    .returning();

  const obligations = parseObligationList(body?.obligations);
  if (obligations.length > 0) {
    await db.insert(userObligations).values(
      obligations.map((obligation, index) => ({
        id: nanoid(),
        roadmapId: created.id,
        label: obligation.label,
        amountLocal: obligation.amountLocal,
        sortOrder: index,
      }))
    );
  }

  // A newly created roadmap becomes the one in view.
  const res = NextResponse.json({ roadmap: created });
  res.cookies.set(ACTIVE_ROADMAP_COOKIE, created.id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  return res;
}
