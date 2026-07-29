"use client";

import { useMemo, useState } from "react";
import type { ProjectionPoint } from "@/lib/finance";
import { formatEur } from "@/lib/utils";

// Series colors validated for the #1a1a1a card surface (lightness band, chroma,
// CVD separation, contrast). Actual is solid, projected is dashed — identity does
// not rest on hue alone.
const ACTUAL = "#0aa88c";
const PROJECTED = "#7b6ef0";

const W = 720;
const H = 260;
const M = { top: 18, right: 18, bottom: 30, left: 60 };
const PLOT_W = W - M.left - M.right;
const PLOT_H = H - M.top - M.bottom;

export type Milestone = { month: string; label: string };

export function SavingsChart({
  points,
  targetEur,
  hitMonth,
  milestones = [],
}: {
  points: ProjectionPoint[];
  targetEur: number;
  hitMonth: string | null;
  milestones?: Milestone[];
}) {
  const [hover, setHover] = useState<number | null>(null);
  const [showTable, setShowTable] = useState(false);

  const max = useMemo(() => {
    const values = points.flatMap((p) => [p.projectedEur, p.actualEur ?? 0]);
    return Math.max(targetEur, ...values, 1) * 1.12;
  }, [points, targetEur]);

  if (points.length === 0) return null;

  const x = (i: number) => M.left + (i / Math.max(1, points.length - 1)) * PLOT_W;
  const y = (v: number) => M.top + PLOT_H - (v / max) * PLOT_H;

  const projectedPath = points.map((p, i) => `${i === 0 ? "M" : "L"}${x(i)},${y(p.projectedEur)}`).join(" ");

  const actualPoints = points
    .map((p, i) => ({ ...p, i }))
    .filter((p): p is ProjectionPoint & { i: number; actualEur: number } => p.actualEur !== null);
  const actualPath = actualPoints.map((p, n) => `${n === 0 ? "M" : "L"}${x(p.i)},${y(p.actualEur)}`).join(" ");

  const gridValues = [0, 0.25, 0.5, 0.75, 1].map((f) => f * max);
  const labelEvery = Math.max(1, Math.ceil(points.length / 8));
  const active = hover !== null ? points[hover] : null;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-4 font-mono text-xs">
          <span className="flex items-center gap-1.5 text-fg-secondary">
            <svg width="16" height="8" aria-hidden>
              <line x1="0" y1="4" x2="16" y2="4" stroke={ACTUAL} strokeWidth="2" />
            </svg>
            recorded
          </span>
          <span className="flex items-center gap-1.5 text-fg-secondary">
            <svg width="16" height="8" aria-hidden>
              <line
                x1="0"
                y1="4"
                x2="16"
                y2="4"
                stroke={PROJECTED}
                strokeWidth="2"
                strokeDasharray="4 3"
              />
            </svg>
            projected
          </span>
        </div>
        <button
          type="button"
          onClick={() => setShowTable((s) => !s)}
          className="no-print font-mono text-xs text-fg-tertiary hover:text-accent transition-colors"
        >
          {showTable ? "hide table" : "view as table"}
        </button>
      </div>

      <div className="relative overflow-x-auto">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full min-w-[520px] h-auto"
          role="img"
          aria-label={`Savings projection. Target ${formatEur(targetEur)}${
            hitMonth ? `, reached ${hitMonth}` : ""
          }.`}
          onMouseLeave={() => setHover(null)}
          onMouseMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const px = ((e.clientX - rect.left) / rect.width) * W;
            const ratio = (px - M.left) / PLOT_W;
            const i = Math.round(ratio * (points.length - 1));
            setHover(i >= 0 && i < points.length ? i : null);
          }}
        >
          {/* grid — recessive */}
          {gridValues.map((v) => (
            <g key={v}>
              <line x1={M.left} y1={y(v)} x2={W - M.right} y2={y(v)} stroke="#2a2a2a" strokeWidth="1" />
              <text
                x={M.left - 8}
                y={y(v) + 4}
                textAnchor="end"
                fill="#555555"
                fontSize="11"
                fontFamily="ui-monospace, monospace"
              >
                {formatEur(v)}
              </text>
            </g>
          ))}

          {/* target reference */}
          <line
            x1={M.left}
            y1={y(targetEur)}
            x2={W - M.right}
            y2={y(targetEur)}
            stroke="#888888"
            strokeWidth="1.5"
            strokeDasharray="6 4"
          />
          <text
            x={W - M.right}
            y={y(targetEur) - 6}
            textAnchor="end"
            fill="#888888"
            fontSize="11"
            fontFamily="ui-monospace, monospace"
          >
            target {formatEur(targetEur)}
          </text>

          {/* milestone markers */}
          {milestones.map((m) => {
            const i = points.findIndex((p) => p.month === m.month);
            if (i < 0) return null;
            return (
              <g key={m.label}>
                <line
                  x1={x(i)}
                  y1={M.top}
                  x2={x(i)}
                  y2={M.top + PLOT_H}
                  stroke="#555555"
                  strokeWidth="1"
                  strokeDasharray="3 4"
                />
                <text
                  x={x(i) + 4}
                  y={M.top + 10}
                  fill="#888888"
                  fontSize="10"
                  fontFamily="ui-monospace, monospace"
                >
                  {m.label}
                </text>
              </g>
            );
          })}

          <path d={projectedPath} fill="none" stroke={PROJECTED} strokeWidth="2" strokeDasharray="5 4" />
          {actualPath && <path d={actualPath} fill="none" stroke={ACTUAL} strokeWidth="2" />}

          {actualPoints.map((p) => (
            <circle key={p.month} cx={x(p.i)} cy={y(p.actualEur)} r="4" fill={ACTUAL} stroke="#1a1a1a" strokeWidth="2" />
          ))}

          {/* x labels */}
          {points.map((p, i) =>
            i % labelEvery === 0 ? (
              <text
                key={p.month}
                x={x(i)}
                y={H - 10}
                textAnchor="middle"
                fill="#555555"
                fontSize="11"
                fontFamily="ui-monospace, monospace"
              >
                {p.month.slice(2)}
              </text>
            ) : null
          )}

          {/* hover crosshair */}
          {hover !== null && active && (
            <g>
              <line
                x1={x(hover)}
                y1={M.top}
                x2={x(hover)}
                y2={M.top + PLOT_H}
                stroke="#888888"
                strokeWidth="1"
              />
              <circle
                cx={x(hover)}
                cy={y(active.projectedEur)}
                r="5"
                fill={PROJECTED}
                stroke="#1a1a1a"
                strokeWidth="2"
              />
            </g>
          )}
        </svg>

        {hover !== null && active && (
          <div
            className="pointer-events-none absolute top-2 bg-bg-primary border border-line rounded px-3 py-2 font-mono text-xs"
            style={{
              left: `min(calc(${(x(hover) / W) * 100}% + 12px), calc(100% - 160px))`,
            }}
          >
            <p className="text-fg-secondary mb-1">{active.month}</p>
            <p className="text-fg-primary">
              <span style={{ color: PROJECTED }}>■</span> projected{" "}
              {formatEur(active.projectedEur)}
            </p>
            {active.actualEur !== null && (
              <p className="text-fg-primary">
                <span style={{ color: ACTUAL }}>■</span> recorded {formatEur(active.actualEur)}
              </p>
            )}
          </div>
        )}
      </div>

      <p className="font-mono text-xs text-fg-secondary">
        {hitMonth
          ? `on track to cover one-time costs by ${hitMonth}`
          : "target not reached within 24 months at the current savings rate"}
      </p>

      {showTable && (
        <div className="overflow-x-auto border border-line rounded">
          <table className="w-full font-mono text-xs">
            <thead>
              <tr className="border-b border-line text-fg-secondary">
                <th className="text-left px-3 py-2 font-normal">month</th>
                <th className="text-right px-3 py-2 font-normal">recorded</th>
                <th className="text-right px-3 py-2 font-normal">projected</th>
              </tr>
            </thead>
            <tbody>
              {points.map((p) => (
                <tr key={p.month} className="border-b border-line/50 last:border-0">
                  <td className="px-3 py-1.5 text-fg-secondary">{p.month}</td>
                  <td className="px-3 py-1.5 text-right text-fg-primary tabular-nums">
                    {p.actualEur === null ? "—" : formatEur(p.actualEur)}
                  </td>
                  <td className="px-3 py-1.5 text-right text-fg-primary tabular-nums">
                    {formatEur(p.projectedEur)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
