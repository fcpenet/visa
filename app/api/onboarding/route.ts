import { NextRequest, NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { db } from "@/lib/db";
import { roadmaps, userObligations } from "@/lib/db/schema";
import { requireSession } from "@/lib/session";
import { ACTIVE_ROADMAP_COOKIE, listRoadmaps, suggestRoadmapName } from "@/lib/roadmaps";
import { canCreateRoadmap } from "@/lib/entitlements";
import { pickSettings, validateSettings } from "@/lib/validate";
import { parseObligationList } from "@/lib/obligations";
import { toEur } from "@/lib/utils";

const COOKIE_OPTIONS = {
  httpOnly: true as const,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: 60 * 60 * 24 * 365,
};

/**
 * Re-issues the onboarding cookie for a user who already has a roadmap but
 * arrived without it (new device, cleared cookies), then sends them onward.
 */
export async function GET(req: NextRequest) {
  const user = await requireSession();
  if (!user) return NextResponse.redirect(new URL("/login", req.url));

  const all = await listRoadmaps(user.id);
  if (all.length === 0) return NextResponse.redirect(new URL("/onboarding", req.url));

  const res = NextResponse.redirect(new URL("/dashboard", req.url));
  res.cookies.set("onboarding_completed", "1", COOKIE_OPTIONS);
  res.cookies.set(ACTIVE_ROADMAP_COOKIE, all[0].id, COOKIE_OPTIONS);
  return res;
}

/** Creates the user's first roadmap. Additional ones go through /api/roadmaps. */
export async function POST(req: NextRequest) {
  const user = await requireSession();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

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

  const res = NextResponse.json({ success: true, roadmap: created });
  // Lets middleware skip the onboarding redirect without a DB hit per request.
  res.cookies.set("onboarding_completed", "1", COOKIE_OPTIONS);
  res.cookies.set(ACTIVE_ROADMAP_COOKIE, created.id, COOKIE_OPTIONS);
  return res;
}
