"use client";

import { useEffect, useState } from "react";
import type { UserSettings } from "@/lib/db/schema";
import { budgetTotals, destinationBudget } from "@/lib/finance";
import { formatEur } from "@/lib/utils";
import { InlineNumber } from "./InlineNumber";

/**
 * Budget lines are pre-filled from the destination city and adjustable locally.
 * They are planning figures, not persisted user state.
 */
export function SpainBudget({ settings }: { settings: UserSettings }) {
  const [lines, setLines] = useState(() => destinationBudget(settings));

  // Re-seed when the journey profile changes (city, applicants, pets).
  useEffect(() => {
    setLines(destinationBudget(settings));
  }, [settings.destinationCity, settings.applicantType, settings.hasPets, settings.petCount]); // eslint-disable-line react-hooks/exhaustive-deps

  const totals = budgetTotals(lines);

  const setLine = (key: string, field: "lean" | "comfortable", value: number) =>
    setLines((ls) => ls.map((l) => (l.key === key ? { ...l, [field]: value } : l)));

  return (
    <div>
      <div className="flex items-center justify-end gap-3 pb-2 border-b border-line mb-1">
        <span className="mono-label w-28 text-right">lean</span>
        <span className="mono-label w-28 text-right">comfortable</span>
      </div>

      {lines.map((line) => (
        <div key={line.key} className="flex items-center justify-between gap-3 py-1.5">
          <span className="font-mono text-xs text-fg-secondary min-w-0 truncate">
            {line.label}
          </span>
          <div className="flex items-center gap-3 shrink-0">
            <InlineNumber
              prefix="€"
              value={line.lean}
              onCommit={(v) => setLine(line.key, "lean", v)}
              width="w-24"
            />
            <InlineNumber
              prefix="€"
              value={line.comfortable}
              onCommit={(v) => setLine(line.key, "comfortable", v)}
              width="w-24"
            />
          </div>
        </div>
      ))}

      <div className="flex items-center justify-between gap-3 py-2 border-t border-line mt-1">
        <span className="font-mono text-xs text-fg-primary">
          Total monthly — {settings.destinationCity}
        </span>
        <div className="flex items-center gap-3 shrink-0 font-mono text-sm tabular-nums">
          <span className="w-24 text-right text-fg-primary">{formatEur(totals.lean)}</span>
          <span className="w-24 text-right text-accent">{formatEur(totals.comfortable)}</span>
        </div>
      </div>
    </div>
  );
}
