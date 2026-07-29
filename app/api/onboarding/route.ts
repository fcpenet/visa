import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { nanoid } from "nanoid";
import { db } from "@/lib/db";
import { userSettings } from "@/lib/db/schema";
import { getSession } from "@/lib/session";
import { pickSettings, validateSettings } from "@/lib/validate";
import { toEur } from "@/lib/utils";

/**
 * Re-issues the onboarding cookie for a user who already finished onboarding but
 * arrived without it (new device, cleared cookies), then sends them to the dashboard.
 */
export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session?.user) return NextResponse.redirect(new URL("/login", req.url));

  const rows = await db
    .select({ onboardingCompleted: userSettings.onboardingCompleted })
    .from(userSettings)
    .where(eq(userSettings.userId, session.user.id))
    .limit(1);

  if (!rows[0]?.onboardingCompleted) {
    return NextResponse.redirect(new URL("/onboarding", req.url));
  }

  const res = NextResponse.redirect(new URL("/dashboard", req.url));
  res.cookies.set("onboarding_completed", "1", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  return res;
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const patch = pickSettings(await req.json());
  const invalid = validateSettings(patch);
  if (invalid) return NextResponse.json({ error: invalid }, { status: 400 });

  const values = {
    ...patch,
    currentSavingsEur: toEur(patch.currentSavingsLocal ?? 0, patch.eurLocalRate ?? 70.5),
    onboardingCompleted: true,
    updatedAt: new Date(),
  };

  const existing = await db
    .select({ id: userSettings.id })
    .from(userSettings)
    .where(eq(userSettings.userId, session.user.id))
    .limit(1);

  if (existing.length > 0) {
    await db
      .update(userSettings)
      .set(values)
      .where(eq(userSettings.userId, session.user.id));
  } else {
    await db.insert(userSettings).values({
      id: nanoid(),
      userId: session.user.id,
      ...values,
    });
  }

  const res = NextResponse.json({ success: true });
  // Lets middleware skip the onboarding redirect without a DB hit per request.
  res.cookies.set("onboarding_completed", "1", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  return res;
}
