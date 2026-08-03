"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, ChevronsUpDown, Map, Plus } from "lucide-react";
import type { Roadmap } from "@/lib/db/schema";
import { cn } from "@/lib/utils";

export function RoadmapSwitcher({
  roadmaps,
  activeId,
}: {
  roadmaps: Roadmap[];
  activeId: string;
}) {
  const [open, setOpen] = useState(false);
  const [switching, setSwitching] = useState<string | null>(null);
  const router = useRouter();

  const active = roadmaps.find((r) => r.id === activeId) ?? roadmaps[0];

  const activate = async (id: string) => {
    if (id === activeId) {
      setOpen(false);
      return;
    }

    setSwitching(id);
    const res = await fetch(`/api/roadmaps/${id}/activate`, { method: "POST" });
    setSwitching(null);
    setOpen(false);

    if (res.ok) router.refresh();
  };

  return (
    <div className="relative no-print">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="listbox"
        className="w-full flex items-center gap-2 px-2.5 py-2 rounded border border-line bg-bg-primary hover:border-fg-tertiary transition-colors text-left"
      >
        <Map size={14} className="text-accent shrink-0" aria-hidden />
        <span className="min-w-0 flex-1">
          <span className="font-mono text-xs text-fg-primary block truncate">
            {active?.name ?? "No roadmap"}
          </span>
          <span className="font-mono text-[11px] text-fg-tertiary block truncate">
            {active
              ? `${active.originCountry} → ${active.destinationCountry} · ${active.visaType}`
              : ""}
          </span>
        </span>
        <ChevronsUpDown size={13} className="text-fg-tertiary shrink-0" aria-hidden />
      </button>

      {open && (
        <>
          <div
            className="fixed inset-0 z-30"
            onClick={() => setOpen(false)}
            aria-hidden
          />
          <ul
            role="listbox"
            className="absolute z-40 left-0 right-0 mt-1 bg-bg-secondary border border-line rounded shadow-xl overflow-hidden"
          >
            {roadmaps.map((roadmap) => (
              <li key={roadmap.id}>
                <button
                  type="button"
                  role="option"
                  aria-selected={roadmap.id === activeId}
                  onClick={() => activate(roadmap.id)}
                  disabled={switching !== null}
                  className={cn(
                    "w-full flex items-center gap-2 px-2.5 py-2 text-left transition-colors",
                    roadmap.id === activeId ? "bg-accent/10" : "hover:bg-bg-tertiary"
                  )}
                >
                  <Check
                    size={13}
                    aria-hidden
                    className={cn(
                      "shrink-0 text-accent",
                      roadmap.id === activeId ? "opacity-100" : "opacity-0"
                    )}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="font-mono text-xs text-fg-primary block truncate">
                      {roadmap.name}
                    </span>
                    <span className="font-mono text-[11px] text-fg-tertiary block truncate">
                      {roadmap.originCountry} → {roadmap.destinationCountry} · {roadmap.visaType}
                    </span>
                  </span>
                  {switching === roadmap.id && (
                    <span className="font-mono text-[11px] text-fg-tertiary">…</span>
                  )}
                </button>
              </li>
            ))}

            <li className="border-t border-line">
              <Link
                href="/roadmaps"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2 px-2.5 py-2 font-mono text-xs text-fg-secondary hover:text-accent hover:bg-bg-tertiary transition-colors"
              >
                <Plus size={13} aria-hidden />
                manage roadmaps
              </Link>
            </li>
          </ul>
        </>
      )}
    </div>
  );
}
