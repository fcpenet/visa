// Deadlines derive from the user's target dates, so every user sees their own calendar.

import type { UserSettings } from "./db/schema";
import { addDays, addMonths, daysUntil } from "./utils";

export type Deadline = {
  key: string;
  label: string;
  detail: string;
  date: string | null;
  window: string;
  severity: "critical" | "warning" | "info";
  daysLeft: number | null;
};

export function getDeadlines(s: UserSettings): Deadline[] {
  const apply = s.visaApplicationDate;
  const move = s.finalMoveDate;
  const year = new Date().getFullYear();

  const raw: Array<Omit<Deadline, "daysLeft">> = [
    {
      key: "apostille-start",
      label: "Begin DFA apostille process",
      detail: "NBI clearance + certified translations take weeks. Start before the visa trip.",
      date: apply ? addMonths(apply, -3) : null,
      window: "3 months before visa trip",
      severity: "warning",
    },
    {
      key: "uge-submit",
      label: "Submit UGE application",
      detail: "Core objective of the application trip.",
      date: apply,
      window: "Target application date",
      severity: "critical",
    },
    {
      key: "tie-cita-previa",
      label: "Book TIE Cita Previa",
      detail: "Within 30 days of UGE approval. Valencia slots are backlogged weeks ahead.",
      date: apply ? addDays(apply, 30) : null,
      window: "Within 30 days of UGE approval",
      severity: "critical",
    },
    {
      key: "tie-collect",
      label: "Collect TIE card",
      detail: "Issued 30–45 days after the fingerprint appointment.",
      date: move ? addDays(move, 45) : null,
      window: "30–45 days after fingerprints",
      severity: "warning",
    },
    {
      key: "modelo-149",
      label: "File Modelo 149 — Beckham Law election",
      detail:
        "Miss the 6-month window from Social Security registration and the 24% flat rate is lost permanently.",
      date: move ? addMonths(move, 6) : null,
      window: "Within 6 months of SS registration",
      severity: "critical",
    },
    {
      key: "bir-annual",
      label: "PH BIR annual return (Form 1701)",
      detail: "Annual income tax return for the previous calendar year.",
      date: `${year + (new Date() > new Date(`${year}-04-15`) ? 1 : 0)}-04-15`,
      window: "April 15 annually",
      severity: "warning",
    },
    {
      key: "bir-quarterly",
      label: "BIR 1701Q quarterly filing",
      detail: "Quarterly income tax return — May 15, Aug 15, Nov 15.",
      date: nextQuarterlyBir(),
      window: "Quarterly",
      severity: "info",
    },
    {
      key: "dnv-renewal",
      label: "File DNV renewal",
      detail: "Renewal must be filed before the 3-year TIE expires.",
      date: move ? addDays(addMonths(move, 36), -60) : null,
      window: "60 days before TIE expiry (Year 3)",
      severity: "info",
    },
    {
      key: "citizenship-exams",
      label: "DELE A2 + CCSE exams",
      detail:
        "Required for naturalización por residencia. Filipino nationals qualify after 2 years of residency.",
      date: move ? addMonths(move, 24) : null,
      window: "Year 2 — citizenship prep",
      severity: "info",
    },
  ];

  if (s.hasPets) {
    raw.push({
      key: "pet-medical-start",
      label: "Start pet medical prep",
      detail:
        "Rabies titer test results take 2–4 weeks and the vaccination must precede travel by 21+ days.",
      date: move ? addMonths(move, -6) : null,
      window: "6 months before final move",
      severity: "critical",
    });
  }

  return raw
    .map((d) => ({ ...d, daysLeft: daysUntil(d.date) }))
    .sort((a, b) => {
      if (a.date === null) return 1;
      if (b.date === null) return -1;
      return a.date.localeCompare(b.date);
    });
}

function nextQuarterlyBir(): string {
  const today = new Date();
  const year = today.getFullYear();
  const dates = [`${year}-05-15`, `${year}-08-15`, `${year}-11-15`, `${year + 1}-05-15`];
  return dates.find((d) => new Date(`${d}T00:00:00`) >= today) ?? dates[dates.length - 1];
}

/** Deadlines worth interrupting the dashboard for. */
export function urgentDeadlines(deadlines: Deadline[]) {
  return deadlines.filter(
    (d) =>
      d.severity === "critical" &&
      d.daysLeft !== null &&
      d.daysLeft >= -30 &&
      d.daysLeft <= 120
  );
}
