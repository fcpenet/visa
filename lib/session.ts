import { headers } from "next/headers";
import { auth } from "./auth";
import { getActiveRoadmap, listRoadmaps } from "./roadmaps";
import type { Roadmap } from "./db/schema";

export async function getSession() {
  return auth.api.getSession({ headers: await headers() });
}

/** Session + the roadmap in view + the full list for the switcher. */
export async function requireUser(): Promise<{
  user: { id: string; name: string; email: string };
  roadmap: Roadmap | null;
  roadmaps: Roadmap[];
} | null> {
  const session = await getSession();
  if (!session?.user) return null;

  const [roadmap, all] = await Promise.all([
    getActiveRoadmap(session.user.id),
    listRoadmaps(session.user.id),
  ]);

  return { user: session.user, roadmap, roadmaps: all };
}

/** Session only, for API routes that resolve their own roadmap. */
export async function requireSession() {
  const session = await getSession();
  return session?.user ?? null;
}
