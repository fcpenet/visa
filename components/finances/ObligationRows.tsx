"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import type { UserObligation } from "@/lib/db/schema";
import { MAX_OBLIGATIONS } from "@/lib/obligations";
import { currencySymbol } from "@/lib/utils";
import { InlineNumber } from "./InlineNumber";

/**
 * Custom obligation lines inside the cash flow ledger. Rows edit in place and
 * persist on blur; the parent is told to re-total after every change.
 */
export function ObligationRows({
  obligations,
  localCurrency,
  onChanged,
}: {
  obligations: UserObligation[];
  localCurrency: string;
  onChanged: (obligations: UserObligation[]) => void;
}) {
  const [adding, setAdding] = useState(false);
  const [label, setLabel] = useState("");
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  const symbol = currencySymbol(localCurrency);
  const atLimit = obligations.length >= MAX_OBLIGATIONS;

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = label.trim();
    const parsed = Number(amount);
    if (!trimmed || !Number.isFinite(parsed) || parsed < 0) return;

    setBusy(true);
    setError("");

    const res = await fetch("/api/obligations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ label: trimmed, amountLocal: parsed }),
    });

    setBusy(false);

    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setError(body.error || "Could not add that obligation.");
      return;
    }

    const { obligation } = await res.json();
    onChanged([...obligations, obligation]);
    setLabel("");
    setAmount("");
    setAdding(false);
    router.refresh();
  };

  const patch = async (id: string, changes: { label?: string; amountLocal?: number }) => {
    onChanged(obligations.map((o) => (o.id === id ? { ...o, ...changes } : o)));

    const res = await fetch(`/api/obligations/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(changes),
    });

    if (res.ok) router.refresh();
  };

  const remove = async (id: string) => {
    const previous = obligations;
    onChanged(obligations.filter((o) => o.id !== id));

    const res = await fetch(`/api/obligations/${id}`, { method: "DELETE" });
    if (!res.ok) onChanged(previous);
    else router.refresh();
  };

  return (
    <>
      {obligations.map((obligation) => (
        <div key={obligation.id} className="flex items-center justify-between gap-2 py-1.5">
          <span className="flex items-center gap-1 min-w-0 flex-1">
            <span className="text-fg-tertiary font-mono text-xs">−</span>
            <input
              type="text"
              defaultValue={obligation.label}
              maxLength={60}
              aria-label="Obligation name"
              onBlur={(e) => {
                const next = e.target.value.trim();
                if (next && next !== obligation.label) patch(obligation.id, { label: next });
                else e.target.value = obligation.label;
              }}
              className="w-full min-w-0 bg-transparent border-0 border-b border-transparent hover:border-line focus:border-accent px-0 py-0 font-mono text-xs text-fg-secondary"
            />
          </span>

          <span className="flex items-center gap-1 shrink-0">
            <InlineNumber
              prefix={symbol}
              value={obligation.amountLocal}
              onCommit={(amountLocal) => patch(obligation.id, { amountLocal })}
            />
            <button
              type="button"
              onClick={() => remove(obligation.id)}
              aria-label={`Remove ${obligation.label}`}
              className="no-print text-fg-tertiary hover:text-state-danger transition-colors"
            >
              <Trash2 size={13} aria-hidden />
            </button>
          </span>
        </div>
      ))}

      {adding ? (
        <form onSubmit={add} className="flex items-center gap-2 py-1.5 no-print">
          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Car loan, tuition, family support..."
            maxLength={60}
            autoFocus
            aria-label="New obligation name"
            className="flex-1 min-w-0 px-2 py-1 text-xs"
          />
          <div className="flex items-center">
            <span className="font-mono text-xs text-fg-tertiary mr-1">{symbol}</span>
            <input
              type="number"
              min={0}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0"
              aria-label="New obligation amount"
              className="w-24 px-2 py-1 text-right tabular-nums"
            />
          </div>
          <button
            type="submit"
            disabled={busy || !label.trim() || amount === ""}
            className="font-mono text-xs text-accent hover:underline disabled:opacity-40"
          >
            {busy ? "..." : "save"}
          </button>
          <button
            type="button"
            onClick={() => {
              setAdding(false);
              setError("");
            }}
            className="font-mono text-xs text-fg-tertiary hover:text-fg-secondary"
          >
            cancel
          </button>
        </form>
      ) : (
        <button
          type="button"
          onClick={() => setAdding(true)}
          disabled={atLimit}
          className="no-print flex items-center gap-1.5 font-mono text-xs text-fg-tertiary hover:text-accent transition-colors py-1.5 disabled:opacity-40 disabled:hover:text-fg-tertiary"
          title={atLimit ? `Limit is ${MAX_OBLIGATIONS} obligations` : undefined}
        >
          <Plus size={12} aria-hidden />
          add obligation
        </button>
      )}

      {error && <p className="font-mono text-xs text-state-danger py-1">✗ {error}</p>}
    </>
  );
}
