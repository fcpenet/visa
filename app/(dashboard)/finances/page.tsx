import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { and, asc, desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  countryConfigs,
  savingsDeposits,
  savingsHistory,
  userObligations,
} from "@/lib/db/schema";
import { requireUser } from "@/lib/session";
import { originByCode } from "@/lib/journey";
import { FinancesPanel } from "@/components/finances/FinancesPanel";

export const metadata: Metadata = { title: "finances — visa" };
export const dynamic = "force-dynamic";

export default async function FinancesPage() {
  const auth = await requireUser();
  if (!auth?.roadmap) redirect("/onboarding");
  const settings = auth.roadmap;

  const [configRows, history, deposits, obligations] = await Promise.all([
    db
      .select()
      .from(countryConfigs)
      .where(
        and(
          eq(countryConfigs.originCountry, settings.originCountry),
          eq(countryConfigs.destinationCountry, settings.destinationCountry),
          eq(countryConfigs.visaType, settings.visaType)
        )
      )
      .limit(1),
    db
      .select({ month: savingsHistory.month, amountEur: savingsHistory.amountEur })
      .from(savingsHistory)
      .where(eq(savingsHistory.roadmapId, settings.id)),
    db
      .select()
      .from(savingsDeposits)
      .where(eq(savingsDeposits.roadmapId, settings.id))
      .orderBy(desc(savingsDeposits.occurredOn), desc(savingsDeposits.createdAt)),
    db
      .select()
      .from(userObligations)
      .where(eq(userObligations.roadmapId, settings.id))
      .orderBy(asc(userObligations.sortOrder), asc(userObligations.createdAt)),
  ]);

  return (
    <div className="space-y-6 max-w-6xl">
      <header>
        <h1 className="font-mono text-xl text-fg-primary mb-1">
          finances<span className="animate-blink text-accent">_</span>
        </h1>
        <p className="font-mono text-sm text-fg-secondary">
          {settings.originCountry} cash flow · {settings.destinationCity} budget · savings
          projection
        </p>
      </header>

      <FinancesPanel
        initialSettings={settings}
        config={configRows[0] ?? null}
        history={history.sort((a, b) => a.month.localeCompare(b.month))}
        deposits={deposits}
        initialObligations={obligations}
        defaultRate={originByCode(settings.originCountry).eurRate}
      />
    </div>
  );
}
