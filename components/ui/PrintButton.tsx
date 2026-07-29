"use client";

import { Printer } from "lucide-react";

export function PrintButton({ label = "print" }: { label?: string }) {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="no-print flex items-center gap-2 px-3 py-1.5 border border-line rounded font-mono text-xs text-fg-secondary hover:border-accent hover:text-accent transition-colors"
    >
      <Printer size={13} aria-hidden />
      {label}
    </button>
  );
}
