"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { currencySymbol, formatEur, formatLocal, toEur } from "@/lib/utils";

export function SavingsTracker({
  currentSavingsLocal,
  monthlySavingsLocal,
  eurLocalRate,
  localCurrency,
  targetEur,
}: {
  currentSavingsLocal: number;
  monthlySavingsLocal: number;
  eurLocalRate: number;
  localCurrency: string;
  targetEur: number;
}) {
  const [amount, setAmount] = useState(currentSavingsLocal);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const router = useRouter();

  const currentEur = toEur(amount, eurLocalRate);
  const monthlyEur = toEur(monthlySavingsLocal, eurLocalRate);
  const progress = targetEur > 0 ? (currentEur / targetEur) * 100 : 0;
  const remaining = Math.max(0, targetEur - currentEur);
  const monthsLeft = monthlyEur > 0 ? Math.ceil(remaining / monthlyEur) : null;

  const projectedDate = (() => {
    if (remaining <= 0) return "target reached";
    if (monthsLeft === null) return "set a monthly savings rate";
    const d = new Date();
    d.setMonth(d.getMonth() + monthsLeft);
    return d.toLocaleDateString("en-GB", { month: "short", year: "numeric" });
  })();

  const save = async () => {
    setSaving(true);
    setSaved(false);

    const res = await fetch("/api/savings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentSavingsLocal: amount, eurLocalRate }),
    });

    setSaving(false);
    if (res.ok) {
      setSaved(true);
      router.refresh();
      setTimeout(() => setSaved(false), 2000);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <div className="flex justify-between font-mono text-xs text-fg-secondary mb-2">
          <span>{formatEur(currentEur)}</span>
          <span>target {formatEur(targetEur)}</span>
        </div>
        <ProgressBar progress={progress} tone={progress >= 100 ? "success" : "accent"} />
      </div>

      <div className="grid grid-cols-2 gap-3 font-mono text-xs">
        <div>
          <p className="mono-label">remaining</p>
          <p className="text-fg-primary text-sm mt-0.5">{formatEur(remaining)}</p>
        </div>
        <div>
          <p className="mono-label">target hit</p>
          <p className="text-fg-primary text-sm mt-0.5">{projectedDate}</p>
        </div>
      </div>

      <div className="flex items-end gap-2">
        <label className="flex-1">
          <span className="mono-label block mb-1">update savings ({localCurrency})</span>
          <div className="flex items-center">
            <span className="font-mono text-fg-secondary text-sm bg-bg-tertiary border border-r-0 border-line rounded-l px-3 py-2">
              {currencySymbol(localCurrency)}
            </span>
            <input
              type="number"
              min={0}
              value={amount}
              onChange={(e) => setAmount(e.target.value === "" ? 0 : Number(e.target.value))}
              className="w-full px-3 py-2 rounded-l-none"
            />
          </div>
        </label>
        <button
          type="button"
          onClick={save}
          disabled={saving}
          className="bg-accent text-bg-primary font-mono text-sm font-bold px-4 py-2 rounded hover:bg-accent/90 transition-colors disabled:opacity-50 whitespace-nowrap"
        >
          {saving ? "..." : saved ? "✓ saved" : "save"}
        </button>
      </div>

      <p className="font-mono text-xs text-fg-tertiary">
        saving {formatLocal(monthlySavingsLocal, localCurrency)}/mo ≈ {formatEur(monthlyEur)}/mo
      </p>
    </div>
  );
}
