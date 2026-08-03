import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { countryConfigs } from "@/lib/db/schema";
import { requireUser } from "@/lib/session";
import { canCreateRoadmap } from "@/lib/entitlements";
import { OnboardingWizard } from "@/components/onboarding/OnboardingWizard";

export const metadata: Metadata = { title: "new roadmap — visa" };
export const dynamic = "force-dynamic";

export default async function NewRoadmapPage() {
  const auth = await requireUser();
  if (!auth) redirect("/login");

  // Server-side gate: the UI hides the entry point, this stops a direct visit.
  const allowance = await canCreateRoadmap(auth.user.id);
  if (!allowance.allowed) redirect("/roadmaps");

  const configs = await db
    .select()
    .from(countryConfigs)
    .where(eq(countryConfigs.isActive, true));

  return (
    <div className="max-w-2xl mx-auto">
      <Link
        href="/roadmaps"
        className="no-print inline-flex items-center gap-2 font-mono text-xs text-fg-secondary hover:text-accent transition-colors mb-4"
      >
        <ArrowLeft size={13} aria-hidden /> all roadmaps
      </Link>

      <OnboardingWizard
        configs={configs}
        userName={auth.user.name || "traveler"}
        endpoint="/api/roadmaps"
        heading="a second journey — this one tracks separately"
        submitLabel="$ create roadmap"
      />
    </div>
  );
}
