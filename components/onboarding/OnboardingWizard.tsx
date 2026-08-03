"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { CountryConfig } from "@/lib/db/schema";
import { Logo } from "@/components/ui/Logo";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { Step1Destination } from "./steps/Step1Destination";
import { Step2Visa } from "./steps/Step2Visa";
import { Step3Applicants } from "./steps/Step3Applicants";
import { Step4Income } from "./steps/Step4Income";
import { Step5Timeline } from "./steps/Step5Timeline";
import { INITIAL_DATA, type OnboardingData } from "./types";

const STEPS = [
  { id: 1, title: "Destination", file: "step1_destination.sh" },
  { id: 2, title: "Visa Type", file: "step2_visa.sh" },
  { id: 3, title: "Applicants & Pets", file: "step3_applicants.sh" },
  { id: 4, title: "Income & Finances", file: "step4_income.sh" },
  { id: 5, title: "Timeline", file: "step5_timeline.sh" },
];

export function OnboardingWizard({
  configs,
  userName,
  endpoint = "/api/onboarding",
  heading,
  submitLabel = "$ generate roadmap",
}: {
  configs: CountryConfig[];
  userName: string;
  /** "/api/onboarding" for the first roadmap, "/api/roadmaps" for later ones. */
  endpoint?: string;
  heading?: string;
  submitLabel?: string;
}) {
  const [step, setStep] = useState(1);
  const [data, setData] = useState<OnboardingData>(INITIAL_DATA);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const router = useRouter();

  const update = (patch: Partial<OnboardingData>) => setData((d) => ({ ...d, ...patch }));

  const submit = async () => {
    setSaving(true);
    setError("");

    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });

    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setError(body.error || "Could not save your profile. Try again.");
      setSaving(false);
      return;
    }

    router.push("/dashboard");
    router.refresh();
  };

  const current = STEPS[step - 1];

  return (
    <div>
      <div className="mb-6 text-center">
        <Logo className="text-2xl" />
        <p className="text-fg-secondary font-mono text-sm mt-1">
          {heading ?? `welcome, ${userName} — let's build your roadmap`}
        </p>
      </div>

      <div className="terminal-card">
        <header className="flex items-center gap-2 px-4 py-3 border-b border-line">
          <div className="w-3 h-3 rounded-full bg-red-500" />
          <div className="w-3 h-3 rounded-full bg-yellow-500" />
          <div className="w-3 h-3 rounded-full bg-green-500" />
          <span className="font-mono text-fg-secondary text-xs ml-2">{current.file}</span>
          <span className="font-mono text-fg-tertiary text-xs ml-auto">
            {step}/{STEPS.length}
          </span>
        </header>

        <div className="px-4 pt-4">
          <ProgressBar progress={(step / STEPS.length) * 100} />
          <h1 className="font-mono text-fg-primary text-lg mt-4 mb-4">
            {step}. {current.title}
          </h1>
        </div>

        <div className="px-4 pb-4">
          {step === 1 && <Step1Destination data={data} update={update} configs={configs} />}
          {step === 2 && <Step2Visa data={data} update={update} configs={configs} />}
          {step === 3 && <Step3Applicants data={data} update={update} />}
          {step === 4 && <Step4Income data={data} update={update} configs={configs} />}
          {step === 5 && <Step5Timeline data={data} update={update} />}

          {error && (
            <div className="mt-4 font-mono text-state-danger text-sm bg-state-danger/10 border border-state-danger/20 rounded px-3 py-2">
              ✗ {error}
            </div>
          )}

          <div className="flex gap-3 mt-6 pt-4 border-t border-line">
            <button
              type="button"
              onClick={() => setStep((s) => Math.max(1, s - 1))}
              disabled={step === 1 || saving}
              className="px-4 py-2 border border-line rounded font-mono text-sm text-fg-secondary hover:border-fg-tertiary transition-colors disabled:opacity-40"
            >
              ← back
            </button>

            {step < STEPS.length ? (
              <button
                type="button"
                onClick={() => setStep((s) => Math.min(STEPS.length, s + 1))}
                className="flex-1 bg-accent text-bg-primary font-mono font-bold py-2 rounded hover:bg-accent/90 transition-colors"
              >
                next →
              </button>
            ) : (
              <button
                type="button"
                onClick={submit}
                disabled={saving}
                className="flex-1 bg-accent text-bg-primary font-mono font-bold py-2 rounded hover:bg-accent/90 transition-colors disabled:opacity-50"
              >
                {saving ? "generating roadmap..." : submitLabel}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
