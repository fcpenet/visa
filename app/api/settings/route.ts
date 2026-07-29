import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { nanoid } from "nanoid";
import { db } from "@/lib/db";
import { userSettings } from "@/lib/db/schema";
import { getSession } from "@/lib/session";
import { pickSettings, validateSettings } from "@/lib/validate";
import { toEur } from "@/lib/utils";

export async function GET() {
  const session = await getSession();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rows = await db
    .select()
    .from(userSettings)
    .where(eq(userSettings.userId, session.user.id))
    .limit(1);

  return NextResponse.json({ settings: rows[0] ?? null });
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const patch = pickSettings(await req.json());
  const invalid = validateSettings(patch);
  if (invalid) return NextResponse.json({ error: invalid }, { status: 400 });

  const existing = await db
    .select()
    .from(userSettings)
    .where(eq(userSettings.userId, session.user.id))
    .limit(1);

  const rate = patch.eurLocalRate ?? existing[0]?.eurLocalRate ?? 70.5;
  const values = {
    ...patch,
    ...(patch.currentSavingsLocal !== undefined
      ? { currentSavingsEur: toEur(patch.currentSavingsLocal, rate) }
      : {}),
    updatedAt: new Date(),
  };

  if (existing.length > 0) {
    const updated = await db
      .update(userSettings)
      .set(values)
      .where(eq(userSettings.userId, session.user.id))
      .returning();
    return NextResponse.json({ settings: updated[0] });
  }

  const created = await db
    .insert(userSettings)
    .values({ id: nanoid(), userId: session.user.id, ...values })
    .returning();

  return NextResponse.json({ settings: created[0] });
}
