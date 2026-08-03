import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { countryConfigs } from "@/lib/db/schema";
import { requireUser } from "@/lib/session";
import { OnboardingWizard } from "@/components/onboarding/OnboardingWizard";

export const metadata: Metadata = { title: "onboarding — visa" };
export const dynamic = "force-dynamic";

export default async function OnboardingPage() {
  const auth = await requireUser();
  if (!auth) redirect("/login");

  // Already has a roadmap but missing the cookie (new device) — re-issue and move on.
  if (auth.roadmap) redirect("/api/onboarding");

  const configs = await db
    .select()
    .from(countryConfigs)
    .where(eq(countryConfigs.isActive, true));

  return <OnboardingWizard configs={configs} userName={auth.user.name || "traveler"} />;
}
