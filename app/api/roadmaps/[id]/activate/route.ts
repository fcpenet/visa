import { NextRequest, NextResponse } from "next/server";
import { requireSession } from "@/lib/session";
import { ACTIVE_ROADMAP_COOKIE, getOwnedRoadmap } from "@/lib/roadmaps";

/** Switches which roadmap the UI renders. Ownership-checked before pinning. */
export async function POST(_req: NextRequest, { params }: { params: { id: string } }) {
  const user = await requireSession();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const owned = await getOwnedRoadmap(user.id, params.id);
  if (!owned) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const res = NextResponse.json({ roadmap: owned });
  res.cookies.set(ACTIVE_ROADMAP_COOKIE, owned.id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  return res;
}
