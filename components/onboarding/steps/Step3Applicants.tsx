"use client";

import { APPLICANT_TYPES } from "@/lib/journey";
import { NumberField, OptionCard, Toggle } from "../Field";
import type { StepProps } from "../types";

export function Step3Applicants({ data, update }: StepProps) {
  return (
    <div className="space-y-6">
      <div>
        <p className="font-mono text-accent text-sm mb-3">$ who is relocating</p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {APPLICANT_TYPES.map((type) => (
            <OptionCard
              key={type.code}
              label={type.label}
              detail={type.detail}
              selected={data.applicantType === type.code}
              onClick={() => update({ applicantType: type.code })}
            />
          ))}
        </div>
      </div>

      <div className="space-y-3">
        <p className="font-mono text-accent text-sm">$ pets</p>
        <Toggle
          label="Bringing pets"
          hint="Unlocks the pet preparation phase (titer test, bilingual health certificate, in-cabin booking)"
          checked={data.hasPets}
          onChange={(hasPets) =>
            update({ hasPets, petCount: hasPets ? Math.max(1, data.petCount) : 0 })
          }
        />

        {data.hasPets && (
          <div className="grid grid-cols-2 gap-3 pl-3 border-l-2 border-accent/30">
            <NumberField
              label="how many"
              value={data.petCount}
              onChange={(petCount) => update({ petCount })}
            />
            <NumberField
              label="heaviest (kg)"
              hint="For airline in-cabin limits"
              step={0.5}
              value={data.petWeightKg ?? 0}
              onChange={(petWeightKg) => update({ petWeightKg })}
            />
          </div>
        )}
      </div>

      <div className="space-y-3">
        <p className="font-mono text-accent text-sm">$ employment</p>
        <Toggle
          label="Converting to contractor status"
          hint="Unlocks BIR registration, OSD election, and contractor agreement tasks"
          checked={data.isContractor}
          onChange={(isContractor) => update({ isContractor })}
        />
      </div>
    </div>
  );
}
