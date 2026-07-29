import { AlertTriangle, CalendarClock, Info } from "lucide-react";
import type { Deadline } from "@/lib/deadlines";
import { formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";

const TONE = {
  critical: {
    border: "border-l-state-danger",
    bg: "bg-state-danger/5",
    text: "text-state-danger",
    Icon: AlertTriangle,
    badge: "CRITICAL",
    badgeTone: "DANGER",
  },
  warning: {
    border: "border-l-state-warning",
    bg: "bg-state-warning/5",
    text: "text-state-warning",
    Icon: CalendarClock,
    badge: "IMPORTANT",
    badgeTone: "CRITICAL",
  },
  info: {
    border: "border-l-line",
    bg: "",
    text: "text-fg-secondary",
    Icon: Info,
    badge: "ROUTINE",
    badgeTone: "PENDING",
  },
} as const;

export function DeadlineCard({ deadline }: { deadline: Deadline }) {
  const tone = TONE[deadline.severity];
  const { Icon } = tone;
  const past = deadline.daysLeft !== null && deadline.daysLeft < 0;

  return (
    <article
      className={`terminal-card border-l-2 ${tone.border} ${tone.bg} p-4 ${past ? "opacity-60" : ""}`}
    >
      <div className="flex items-start gap-3">
        <Icon size={16} className={`${tone.text} mt-0.5 shrink-0`} aria-hidden />

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <h3 className="font-mono text-sm text-fg-primary">{deadline.label}</h3>
            <Badge label={tone.badge} tone={tone.badgeTone} />
          </div>

          <p className="font-mono text-xs text-fg-secondary mt-1.5 leading-relaxed">
            {deadline.detail}
          </p>

          <div className="flex items-center gap-4 mt-3 font-mono text-xs">
            <span className="text-fg-tertiary">{deadline.window}</span>
            <span className={tone.text}>
              {deadline.date === null
                ? "date not set"
                : past
                  ? `passed · ${formatDate(deadline.date)}`
                  : `${deadline.daysLeft}d · ${formatDate(deadline.date)}`}
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}
