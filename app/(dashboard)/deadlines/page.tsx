import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/session";
import { getDeadlines } from "@/lib/deadlines";
import { DeadlineCard } from "@/components/deadlines/DeadlineCard";
import { PrintButton } from "@/components/ui/PrintButton";

export const metadata: Metadata = { title: "deadlines — visa" };
export const dynamic = "force-dynamic";

export default async function DeadlinesPage() {
  const auth = await requireUser();
  if (!auth?.roadmap) redirect("/onboarding");
  const settings = auth.roadmap;

  const deadlines = getDeadlines(settings);
  const upcoming = deadlines.filter((d) => d.daysLeft === null || d.daysLeft >= 0);
  const past = deadlines.filter((d) => d.daysLeft !== null && d.daysLeft < 0);
  const datesSet = settings.visaApplicationDate || settings.finalMoveDate;

  return (
    <div className="space-y-6 max-w-3xl">
      <header className="flex items-start justify-between gap-4">
        <div>
          <h1 className="font-mono text-xl text-fg-primary mb-1">
            deadlines<span className="animate-blink text-accent">_</span>
          </h1>
          <p className="font-mono text-sm text-fg-secondary">
            derived from your target dates
          </p>
        </div>
        <PrintButton />
      </header>

      {!datesSet && (
        <p className="font-mono text-xs text-state-warning bg-state-warning/10 border border-state-warning/20 rounded px-3 py-2">
          ⚠ No target dates set. Add them on the{" "}
          <Link href="/finances" className="underline">
            finances
          </Link>{" "}
          page or re-run onboarding to generate your calendar.
        </p>
      )}

      <div className="space-y-3">
        {upcoming.map((deadline) => (
          <DeadlineCard key={deadline.key} deadline={deadline} />
        ))}
      </div>

      {past.length > 0 && (
        <section className="space-y-3">
          <h2 className="mono-label">passed</h2>
          {past.map((deadline) => (
            <DeadlineCard key={deadline.key} deadline={deadline} />
          ))}
        </section>
      )}
    </div>
  );
}
