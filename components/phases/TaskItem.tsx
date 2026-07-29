"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, StickyNote } from "lucide-react";
import { cn } from "@/lib/utils";

export type TaskItemProps = {
  taskKey: string;
  label: string;
  description?: string | null;
  category?: string | null;
  isCritical?: boolean | null;
  criticalNote?: string | null;
  completed: boolean;
  notes?: string | null;
  /** Notes UI is only useful for real roadmap tasks, not arrival checkboxes. */
  allowNotes?: boolean;
};

export function TaskItem({
  taskKey,
  label,
  description,
  category,
  isCritical,
  criticalNote,
  completed,
  notes,
  allowNotes = true,
}: TaskItemProps) {
  const [checked, setChecked] = useState(completed);
  const [noteText, setNoteText] = useState(notes ?? "");
  const [showNotes, setShowNotes] = useState(false);
  const [failed, setFailed] = useState(false);
  const [, startTransition] = useTransition();
  const router = useRouter();

  // Optimistic: flip immediately, revert if the write fails.
  const persist = async (next: boolean, nextNotes?: string) => {
    setFailed(false);
    const res = await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ taskKey, completed: next, notes: nextNotes ?? noteText }),
    });

    if (!res.ok) {
      setChecked(!next);
      setFailed(true);
      return;
    }
    startTransition(() => router.refresh());
  };

  const toggle = () => {
    const next = !checked;
    setChecked(next);
    void persist(next);
  };

  return (
    <li
      className={cn(
        "py-3 px-3 -mx-3 rounded transition-colors",
        isCritical && !checked && "border-l-2 border-state-warning bg-state-warning/5"
      )}
    >
      <div className="flex items-start gap-3">
        <button
          type="button"
          onClick={toggle}
          role="checkbox"
          aria-checked={checked}
          aria-label={label}
          className="font-mono text-sm text-accent shrink-0 mt-0.5 hover:opacity-80 transition-opacity"
        >
          {checked ? "[✓]" : "[ ]"}
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex items-start gap-2">
            {isCritical && !checked && (
              <AlertTriangle size={14} className="text-state-warning mt-0.5 shrink-0" aria-hidden />
            )}
            <p
              className={cn(
                "font-mono text-sm print-text",
                checked ? "text-fg-tertiary line-through" : "text-fg-primary"
              )}
            >
              {label}
            </p>
          </div>

          {description && !checked && (
            <p className="font-mono text-xs text-fg-secondary mt-1.5 leading-relaxed">
              {description}
            </p>
          )}

          {criticalNote && !checked && (
            <p className="font-mono text-xs text-state-warning mt-1.5">⚠ {criticalNote}</p>
          )}

          <div className="flex items-center gap-3 mt-2 no-print">
            {category && (
              <span className="font-mono text-[11px] text-fg-tertiary">#{category}</span>
            )}
            {allowNotes && (
              <button
                type="button"
                onClick={() => setShowNotes((s) => !s)}
                className="font-mono text-[11px] text-fg-tertiary hover:text-accent transition-colors flex items-center gap-1"
              >
                <StickyNote size={11} aria-hidden />
                {noteText ? "notes ✓" : "add note"}
              </button>
            )}
            {failed && (
              <span className="font-mono text-[11px] text-state-danger">
                ✗ sync failed — retry
              </span>
            )}
          </div>

          {allowNotes && showNotes && (
            <textarea
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              onBlur={() => void persist(checked, noteText)}
              rows={2}
              placeholder="notes, reference numbers, appointment dates..."
              className="w-full mt-2 px-3 py-2 no-print"
            />
          )}
        </div>
      </div>
    </li>
  );
}
