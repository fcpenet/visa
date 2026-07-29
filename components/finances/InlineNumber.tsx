"use client";

import { useEffect, useState } from "react";

/** Editable value in a ledger row — commits on blur or Enter. */
export function InlineNumber({
  value,
  onCommit,
  prefix,
  step = 1,
  width = "w-28",
}: {
  value: number;
  onCommit: (value: number) => void;
  prefix?: string;
  step?: number;
  width?: string;
}) {
  const [draft, setDraft] = useState(String(value));

  useEffect(() => {
    setDraft(String(value));
  }, [value]);

  const commit = () => {
    const next = Number(draft);
    if (Number.isFinite(next) && next !== value) onCommit(next);
    else setDraft(String(value));
  };

  return (
    <span className="inline-flex items-center gap-1">
      {prefix && <span className="font-mono text-xs text-fg-tertiary">{prefix}</span>}
      <input
        type="number"
        step={step}
        min={0}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
        }}
        className={`${width} px-2 py-1 text-right tabular-nums`}
      />
    </span>
  );
}
