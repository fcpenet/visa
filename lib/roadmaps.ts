// Resolving "which roadmap am I looking at" and guarding ownership.

import { cookies } from "next/headers";
import { and, asc, eq } from "drizzle-orm";
import { db } from "./db";
import { roadmaps } from "./db/schema";
import type { Roadmap } from "./db/schema";

export const ACTIVE_ROADMAP_COOKIE = "active_roadmap";

export async function listRoadmaps(userId: string): Promise<Roadmap[]> {
  return db
    .select()
    .from(roadmaps)
    .where(eq(roadmaps.userId, userId))
    .orderBy(asc(roadmaps.createdAt));
}

/** Fetches a roadmap only if this user owns it — the ownership guard for every write. */
export async function getOwnedRoadmap(
  userId: string,
  roadmapId: string
): Promise<Roadmap | null> {
  const rows = await db
    .select()
    .from(roadmaps)
    .where(and(eq(roadmaps.id, roadmapId), eq(roadmaps.userId, userId)))
    .limit(1);

  return rows[0] ?? null;
}

/**
 * The roadmap the UI should render: the one pinned by cookie when it still
 * belongs to this user, otherwise their first. Returns null when they have none,
 * which sends them to onboarding.
 */
export async function getActiveRoadmap(userId: string): Promise<Roadmap | null> {
  const all = await listRoadmaps(userId);
  if (all.length === 0) return null;

  const pinned = (await cookies()).get(ACTIVE_ROADMAP_COOKIE)?.value;
  return all.find((r) => r.id === pinned) ?? all[0];
}

/** Resolves the roadmap a request targets: explicit id (ownership-checked) or the active one. */
export async function resolveRoadmap(
  userId: string,
  requestedId?: string | null
): Promise<Roadmap | null> {
  if (requestedId) return getOwnedRoadmap(userId, requestedId);
  return getActiveRoadmap(userId);
}

/** A sensible default name, avoiding collisions like "Spain DNV (2)". */
export function suggestRoadmapName(
  existing: Roadmap[],
  destinationCountry: string,
  visaType: string
): string {
  const base = `${destinationCountry} ${visaType}`;
  const taken = new Set(existing.map((r) => r.name));
  if (!taken.has(base)) return base;

  for (let n = 2; n < 100; n++) {
    const candidate = `${base} (${n})`;
    if (!taken.has(candidate)) return candidate;
  }
  return base;
}
