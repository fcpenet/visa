"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { currencySymbol, formatEur, toEur } from "@/lib/utils";

export function DepositForm({
  localCurrency,
  eurLocalRate,
  onAdded,
}: {
  localCurrency: string;
  eurLocalRate: number;
  onAdded?: (amountLocal: number) => void;
}) {
  const today = new Date().toISOString().slice(0, 10);
  const [amount, setAmount] = useState("");
  const [occurredOn, setOccurredOn] = useState(today);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  const parsed = Number(amount);
  const valid = Number.isFinite(parsed) && parsed > 0;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) return;

    setSaving(true);
    setError("");

    const res = await fetch("/api/savings/deposits", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ amountLocal: parsed, occurredOn, note: note || undefined }),
    });

    setSaving(false);

    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setError(body.error || "Could not record the deposit.");
      return;
    }

    onAdded?.(parsed);
    setAmount("");
    setNote("");
    setOccurredOn(today);
    router.refresh();
  };

  return (
    <form onSubmit={submit} className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3">
        <label>
          <span className="mono-label block mb-1">amount ({localCurrency})</span>
          <div className="flex items-center">
            <span className="font-mono text-fg-secondary text-sm bg-bg-tertiary border border-r-0 border-line rounded-l px-3 py-2">
              {currencySymbol(localCurrency)}
            </span>
            <input
              type="number"
              min={0}
              step={100}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0"
              required
              className="w-full px-3 py-2 rounded-l-none"
            />
          </div>
        </label>

        <label>
          <span className="mono-label block mb-1">date</span>
          <input
            type="date"
            value={occurredOn}
            max={today}
            onChange={(e) => setOccurredOn(e.target.value)}
            className="px-3 py-2 w-full"
          />
        </label>
      </div>

      <label className="block">
        <span className="mono-label block mb-1">note (optional)</span>
        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={200}
          placeholder="13th month, freelance invoice, sold car..."
          className="w-full px-3 py-2"
        />
      </label>

      {valid && (
        <p className="font-mono text-xs text-fg-tertiary">
          ≈ {formatEur(toEur(parsed, eurLocalRate))} at 1 EUR = {eurLocalRate} {localCurrency}
        </p>
      )}

      {error && (
        <p className="font-mono text-xs text-state-danger bg-state-danger/10 border border-state-danger/20 rounded px-3 py-2">
          ✗ {error}
        </p>
      )}

      <button
        type="submit"
        disabled={!valid || saving}
        className="w-full flex items-center justify-center gap-2 bg-accent text-bg-primary font-mono font-bold py-2 rounded hover:bg-accent/90 transition-colors disabled:opacity-40"
      >
        <Plus size={15} aria-hidden />
        {saving ? "recording..." : "record deposit"}
      </button>
    </form>
  );
}
