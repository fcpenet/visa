"use client";

import { useEffect, useState } from "react";
import type { UserSettings } from "@/lib/db/schema";
import { oneTimeCosts, totalCosts } from "@/lib/finance";
import { formatEur } from "@/lib/utils";
import { InlineNumber } from "./InlineNumber";

export function OneTimeCosts({
  settings,
  onTotalChange,
}: {
  settings: UserSettings;
  onTotalChange?: (total: number) => void;
}) {
  const [lines, setLines] = useState(() => oneTimeCosts(settings));

  useEffect(() => {
    setLines(oneTimeCosts(settings));
  }, [settings.applicantType, settings.hasPets, settings.petCount]); // eslint-disable-line react-hooks/exhaustive-deps

  const total = totalCosts(lines);

  useEffect(() => {
    onTotalChange?.(total);
  }, [total, onTotalChange]);

  return (
    <div>
      {lines.map((line) => (
        <div key={line.key} className="flex items-center justify-between gap-3 py-1.5">
          <span className="font-mono text-xs text-fg-secondary min-w-0 truncate">
            {line.label}
          </span>
          <InlineNumber
            prefix="€"
            value={line.amountEur}
            onCommit={(v) =>
              setLines((ls) => ls.map((l) => (l.key === line.key ? { ...l, amountEur: v } : l)))
            }
          />
        </div>
      ))}

      <div className="flex items-center justify-between gap-3 py-2 border-t border-line mt-1">
        <span className="font-mono text-xs text-fg-primary">Total one-time cost</span>
        <span className="font-mono text-sm text-accent tabular-nums">{formatEur(total)}</span>
      </div>
    </div>
  );
}
