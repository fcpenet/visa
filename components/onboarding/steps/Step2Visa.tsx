"use client";

import type { CountryConfig } from "@/lib/db/schema";
import { VISA_TYPES } from "@/lib/journey";
import { Badge } from "@/components/ui/Badge";
import { OptionCard } from "../Field";
import type { StepProps } from "../types";

export function Step2Visa({ data, update, configs }: StepProps & { configs: CountryConfig[] }) {
  const available = VISA_TYPES.filter((v) => v.destinations.includes(data.destinationCountry));
  const config = configs.find(
    (c) => c.destinationCountry === data.destinationCountry && c.visaType === data.visaType
  );

  return (
    <div className="space-y-6">
      <div>
        <p className="font-mono text-accent text-sm mb-3">$ visa type</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {available.map((visa) => {
            const seeded = configs.some(
              (c) =>
                c.destinationCountry === data.destinationCountry && c.visaType === visa.code
            );
            return (
              <OptionCard
                key={visa.code}
                label={visa.label}
                detail={seeded ? visa.code : "coming soon"}
                selected={data.visaType === visa.code}
                disabled={!seeded}
                onClick={() => update({ visaType: visa.code })}
              />
            );
          })}
        </div>
      </div>

      {config && (
        <div className="border border-line rounded divide-y divide-line">
          <Row label="citizenship eligibility" value={`${config.citizenshipYears} years of residency`}>
            {config.specialRelationship && <Badge label="SPECIAL RELATIONSHIP" tone="ACTIVE" />}
          </Row>
          <Row
            label="tax regime"
            value={`${config.taxRegimeLabel} — ${Math.round((config.taxRegimeRate ?? 0) * 100)}% flat`}
          />
          <Row
            label="election window"
            value={`${config.taxRegimeWindowYears} months from Social Security registration`}
          />
          <Row label="language requirement" value={config.languageExamLabel ?? "—"} />
          <Row label="civics exam" value={config.civicsExam ?? "—"} />
        </div>
      )}

      {config?.specialRelationship && (
        <p className="font-mono text-xs text-accent bg-accent/10 border border-accent/20 rounded px-3 py-2">
          Filipino nationals qualify for Spanish citizenship after 2 years of legal residency
          (Article 22, Spanish Civil Code) instead of the standard 10.
        </p>
      )}
    </div>
  );
}

function Row({
  label,
  value,
  children,
}: {
  label: string;
  value: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-3 px-3 py-2.5">
      <span className="font-mono text-xs text-fg-secondary">{label}</span>
      <span className="font-mono text-sm text-fg-primary text-right flex items-center gap-2">
        {value}
        {children}
      </span>
    </div>
  );
}
