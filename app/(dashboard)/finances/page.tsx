import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { countryConfigs, savingsHistory } from "@/lib/db/schema";
import { requireUser } from "@/lib/session";
import { originByCode } from "@/lib/journey";
import { FinancesPanel } from "@/components/finances/FinancesPanel";

export const metadata: Metadata = { title: "finances — visa" };
export const dynamic = "force-dynamic";

export default async function FinancesPage() {
  const auth = await requireUser();
  if (!auth?.settings) redirect("/onboarding");
  const { settings, user } = auth;

  const [configRows, history] = await Promise.all([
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
      .where(eq(savingsHistory.userId, user.id)),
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
        defaultRate={originByCode(settings.originCountry).eurRate}
      />
    </div>
  );
}
