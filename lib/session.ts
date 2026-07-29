import { headers } from "next/headers";
import { eq } from "drizzle-orm";
import { auth } from "./auth";
import { db } from "./db";
import { userSettings } from "./db/schema";
import type { UserSettings } from "./db/schema";

export async function getSession() {
  return auth.api.getSession({ headers: await headers() });
}

export async function getUserSettings(userId: string): Promise<UserSettings | null> {
  const rows = await db
    .select()
    .from(userSettings)
    .where(eq(userSettings.userId, userId))
    .limit(1);

  return rows[0] ?? null;
}

/** Session + settings in one call — the shape every dashboard page needs. */
export async function requireUser() {
  const session = await getSession();
  if (!session?.user) return null;

  const settings = await getUserSettings(session.user.id);
  return { user: session.user, settings };
}
