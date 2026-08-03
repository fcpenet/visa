// The single seam between "what the product allows" and "what the user paid for".
//
// Today every account is on the free plan and the roadmap limit is unlimited, so
// nothing is gated. When billing arrives, the only change needed here is for
// planFor() to read a subscription row that a provider webhook keeps up to date —
// Stripe, RevenueCat, Paddle or a manual grant all fit the same shape. Callers
// never learn which provider is in play.

import { eq } from "drizzle-orm";
import { db } from "./db";
import { roadmaps } from "./db/schema";

export type PlanId = "free" | "pro";

export type Plan = {
  id: PlanId;
  label: string;
  /** Infinity = unlimited. */
  roadmapLimit: number;
};

export const PLANS: Record<PlanId, Plan> = {
  // roadmapLimit is deliberately unlimited for now — the check below is wired up
  // and enforced, so introducing a paid tier is a one-value change here.
  free: { id: "free", label: "Free", roadmapLimit: Infinity },
  pro: { id: "pro", label: "Pro", roadmapLimit: Infinity },
};

/** Intended free-tier limit once billing exists. Not enforced yet. */
export const PLANNED_FREE_ROADMAP_LIMIT = 2;

export async function planFor(_userId: string): Promise<Plan> {
  // Later: look up an active subscription for this user and return PLANS.pro.
  return PLANS.free;
}

export async function roadmapCount(userId: string): Promise<number> {
  const rows = await db
    .select({ id: roadmaps.id })
    .from(roadmaps)
    .where(eq(roadmaps.userId, userId));
  return rows.length;
}

export type RoadmapAllowance = {
  allowed: boolean;
  used: number;
  limit: number;
  plan: Plan;
  reason?: string;
};

export async function canCreateRoadmap(userId: string): Promise<RoadmapAllowance> {
  const [plan, used] = await Promise.all([planFor(userId), roadmapCount(userId)]);
  const limit = plan.roadmapLimit;
  const allowed = used < limit;

  return {
    allowed,
    used,
    limit,
    plan,
    reason: allowed
      ? undefined
      : `Your ${plan.label} plan includes ${limit} roadmap${limit === 1 ? "" : "s"}.`,
  };
}
