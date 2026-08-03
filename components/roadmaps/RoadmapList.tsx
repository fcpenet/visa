"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Pencil, Trash2 } from "lucide-react";
import type { Roadmap } from "@/lib/db/schema";
import type { RoadmapAllowance } from "@/lib/entitlements";
import { Badge } from "@/components/ui/Badge";
import { formatDate, formatEur, toEur } from "@/lib/utils";

export function RoadmapList({
  roadmaps,
  activeId,
  allowance,
}: {
  roadmaps: Roadmap[];
  activeId: string | null;
  allowance: RoadmapAllowance;
}) {
  const [busy, setBusy] = useState<string | null>(null);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [draftName, setDraftName] = useState("");
  const [confirming, setConfirming] = useState<string | null>(null);
  const router = useRouter();

  const activate = async (id: string) => {
    setBusy(id);
    await fetch(`/api/roadmaps/${id}/activate`, { method: "POST" });
    setBusy(null);
    router.refresh();
  };

  const rename = async (id: string) => {
    const name = draftName.trim();
    if (!name) {
      setRenaming(null);
      return;
    }

    setBusy(id);
    await fetch(`/api/roadmaps/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    setBusy(null);
    setRenaming(null);
    router.refresh();
  };

  const remove = async (id: string) => {
    setBusy(id);
    await fetch(`/api/roadmaps/${id}`, { method: "DELETE" });
    setBusy(null);
    setConfirming(null);
    router.refresh();
  };

  return (
    <ul className="space-y-3">
      {roadmaps.map((roadmap) => {
        const isActive = roadmap.id === activeId;
        const savedEur = toEur(roadmap.currentSavingsLocal, roadmap.eurLocalRate);

        return (
          <li key={roadmap.id} className="terminal-card p-4">
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <div className="min-w-0">
                {renaming === roadmap.id ? (
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={draftName}
                      onChange={(e) => setDraftName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") rename(roadmap.id);
                        if (e.key === "Escape") setRenaming(null);
                      }}
                      maxLength={60}
                      autoFocus
                      aria-label="Roadmap name"
                      className="px-2 py-1 text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => rename(roadmap.id)}
                      className="font-mono text-xs text-accent hover:underline"
                    >
                      save
                    </button>
                    <button
                      type="button"
                      onClick={() => setRenaming(null)}
                      className="font-mono text-xs text-fg-tertiary hover:text-fg-secondary"
                    >
                      cancel
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="font-mono text-sm text-fg-primary">{roadmap.name}</h2>
                    {isActive && <Badge label="ACTIVE" tone="ACTIVE" />}
                    <button
                      type="button"
                      onClick={() => {
                        setRenaming(roadmap.id);
                        setDraftName(roadmap.name);
                      }}
                      aria-label={`Rename ${roadmap.name}`}
                      className="no-print text-fg-tertiary hover:text-accent transition-colors"
                    >
                      <Pencil size={12} aria-hidden />
                    </button>
                  </div>
                )}

                <p className="font-mono text-xs text-fg-secondary mt-1">
                  {roadmap.originCountry} → {roadmap.destinationCity}, {roadmap.destinationCountry}{" "}
                  · {roadmap.visaType} · {roadmap.applicantType}
                  {roadmap.hasPets && ` · ${roadmap.petCount} pet${roadmap.petCount === 1 ? "" : "s"}`}
                </p>

                <p className="font-mono text-xs text-fg-tertiary mt-1">
                  saved {formatEur(savedEur)} · apply {formatDate(roadmap.visaApplicationDate)} ·
                  move {formatDate(roadmap.finalMoveDate)}
                </p>
              </div>

              <div className="flex items-center gap-3 shrink-0 no-print">
                {!isActive && (
                  <button
                    type="button"
                    onClick={() => activate(roadmap.id)}
                    disabled={busy !== null}
                    className="flex items-center gap-1.5 px-3 py-1.5 border border-line rounded font-mono text-xs text-fg-secondary hover:border-accent hover:text-accent transition-colors disabled:opacity-40"
                  >
                    <Check size={12} aria-hidden />
                    {busy === roadmap.id ? "switching..." : "switch to"}
                  </button>
                )}

                {confirming === roadmap.id ? (
                  <span className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => remove(roadmap.id)}
                      disabled={busy !== null}
                      className="font-mono text-xs text-state-danger hover:underline disabled:opacity-40"
                    >
                      delete for good
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirming(null)}
                      className="font-mono text-xs text-fg-tertiary hover:text-fg-secondary"
                    >
                      cancel
                    </button>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirming(roadmap.id)}
                    aria-label={`Delete ${roadmap.name}`}
                    className="text-fg-tertiary hover:text-state-danger transition-colors"
                  >
                    <Trash2 size={14} aria-hidden />
                  </button>
                )}
              </div>
            </div>

            {confirming === roadmap.id && (
              <p className="font-mono text-xs text-state-danger mt-3 pt-3 border-t border-line">
                ⚠ Deletes this roadmap with its task progress, deposits and obligations.
                Cannot be undone.
              </p>
            )}
          </li>
        );
      })}

      {!allowance.allowed && (
        <li className="terminal-card p-4 border-state-warning/30">
          <p className="font-mono text-xs text-state-warning">
            {allowance.reason} Upgrade to add more.
          </p>
        </li>
      )}
    </ul>
  );
}
