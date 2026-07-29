"use client";

import { cn } from "@/lib/utils";

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="font-mono text-accent text-sm block mb-1">$ {label}</span>
      {children}
      {hint && <span className="font-mono text-fg-tertiary text-xs block mt-1">{hint}</span>}
    </label>
  );
}

export function NumberField({
  label,
  hint,
  prefix,
  value,
  onChange,
  step = 1,
}: {
  label: string;
  hint?: string;
  prefix?: string;
  value: number;
  onChange: (value: number) => void;
  step?: number;
}) {
  return (
    <Field label={label} hint={hint}>
      <div className="flex items-center">
        {prefix && (
          <span className="font-mono text-fg-secondary text-sm bg-bg-tertiary border border-r-0 border-line rounded-l px-3 py-2">
            {prefix}
          </span>
        )}
        <input
          type="number"
          inputMode="decimal"
          step={step}
          min={0}
          value={Number.isFinite(value) ? value : 0}
          onChange={(e) => onChange(e.target.value === "" ? 0 : Number(e.target.value))}
          className={cn("w-full px-3 py-2", prefix && "rounded-l-none")}
        />
      </div>
    </Field>
  );
}

export function Toggle({
  label,
  checked,
  onChange,
  hint,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  hint?: string;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      aria-pressed={checked}
      className={cn(
        "w-full flex items-center gap-3 px-3 py-2.5 rounded border text-left transition-colors",
        checked ? "border-accent bg-accent/10" : "border-line bg-bg-primary hover:border-fg-tertiary"
      )}
    >
      <span className="font-mono text-accent text-sm">{checked ? "[✓]" : "[ ]"}</span>
      <span className="flex-1">
        <span className="font-mono text-sm text-fg-primary block">{label}</span>
        {hint && <span className="font-mono text-xs text-fg-tertiary">{hint}</span>}
      </span>
    </button>
  );
}

export function OptionCard({
  label,
  detail,
  selected,
  disabled,
  onClick,
}: {
  label: string;
  detail?: string;
  selected: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "px-3 py-3 rounded border text-left transition-colors",
        selected
          ? "border-accent bg-accent/10"
          : "border-line bg-bg-primary hover:border-fg-tertiary",
        disabled && "opacity-40 cursor-not-allowed hover:border-line"
      )}
    >
      <span className="font-mono text-sm text-fg-primary block">{label}</span>
      {detail && <span className="font-mono text-xs text-fg-tertiary">{detail}</span>}
    </button>
  );
}
