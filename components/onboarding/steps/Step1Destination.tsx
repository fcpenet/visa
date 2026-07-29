"use client";

import type { CountryConfig } from "@/lib/db/schema";
import { DESTINATION_COUNTRIES, destinationByCode } from "@/lib/journey";
import { formatEur } from "@/lib/utils";
import { OptionCard } from "../Field";
import type { StepProps } from "../types";

export function Step1Destination({
  data,
  update,
  configs,
}: StepProps & { configs: CountryConfig[] }) {
  const cities = destinationByCode(data.destinationCountry).cities;
  const match = configs.find((c) => c.destinationCountry === data.destinationCountry);

  return (
    <div className="space-y-6">
      <div>
        <p className="font-mono text-accent text-sm mb-3">$ destination country</p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {DESTINATION_COUNTRIES.map((country) => {
            const available = configs.some((c) => c.destinationCountry === country.code);
            return (
              <OptionCard
                key={country.code}
                label={country.label}
                detail={available ? country.code : "coming soon"}
                selected={data.destinationCountry === country.code}
                disabled={!available}
                onClick={() =>
                  update({
                    destinationCountry: country.code,
                    destinationCity: country.cities[0],
                  })
                }
              />
            );
          })}
        </div>
      </div>

      <div>
        <p className="font-mono text-accent text-sm mb-3">$ destination city</p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {cities.map((city) => (
            <OptionCard
              key={city}
              label={city}
              selected={data.destinationCity === city}
              onClick={() => update({ destinationCity: city })}
            />
          ))}
        </div>
      </div>

      {match && (
        <div className="border border-line rounded p-3 bg-bg-tertiary">
          <p className="font-mono text-xs text-fg-secondary">
            income threshold ({match.visaLabel})
          </p>
          <p className="font-mono text-sm text-fg-primary mt-1">
            single {formatEur(match.incomeSingle ?? 0)}/mo · couple{" "}
            {formatEur(match.incomeCouple ?? 0)}/mo · +
            {formatEur(match.incomePerAdditional ?? 0)} per extra dependent
          </p>
          <p className="font-mono text-xs text-fg-tertiary mt-1">
            data last verified {match.lastUpdated}
          </p>
        </div>
      )}
    </div>
  );
}
