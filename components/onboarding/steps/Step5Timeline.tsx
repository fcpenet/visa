"use client";

import { addDays, addMonths, formatDate } from "@/lib/utils";
import { Field } from "../Field";
import type { StepProps } from "../types";

export function Step5Timeline({ data, update }: StepProps) {
  const apply = data.visaApplicationDate;
  const move = data.finalMoveDate;

  const milestones = [
    apply && { label: "Start DFA apostille process", date: addMonths(apply, -3) },
    apply && { label: "Submit UGE application", date: apply },
    apply && { label: "Book TIE Cita Previa (30-day window)", date: addDays(apply, 30) },
    move && data.hasPets && { label: "Start pet medical prep", date: addMonths(move, -6) },
    move && { label: "Final move", date: move },
    move && { label: "Modelo 149 deadline (Beckham Law)", date: addMonths(move, 6) },
  ].filter(Boolean) as Array<{ label: string; date: string }>;

  milestones.sort((a, b) => a.date.localeCompare(b.date));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Field label="target visa application date" hint="When you plan to submit at UGE">
          <input
            type="date"
            value={apply}
            onChange={(e) => update({ visaApplicationDate: e.target.value })}
            className="w-full px-3 py-2"
          />
        </Field>
        <Field label="target final move date" hint="When you land for good">
          <input
            type="date"
            value={move}
            onChange={(e) => update({ finalMoveDate: e.target.value })}
            className="w-full px-3 py-2"
          />
        </Field>
      </div>

      {milestones.length > 0 && (
        <div>
          <p className="font-mono text-accent text-sm mb-3">$ generated milestones</p>
          <ol className="border border-line rounded divide-y divide-line">
            {milestones.map((m) => (
              <li key={m.label} className="flex items-center justify-between gap-3 px-3 py-2.5">
                <span className="font-mono text-sm text-fg-primary">{m.label}</span>
                <span className="font-mono text-xs text-fg-secondary whitespace-nowrap">
                  {formatDate(m.date)}
                </span>
              </li>
            ))}
          </ol>
        </div>
      )}

      {milestones.length === 0 && (
        <p className="font-mono text-xs text-fg-tertiary">
          Set both dates to generate your deadline calendar. You can change them any time from
          settings.
        </p>
      )}
    </div>
  );
}
