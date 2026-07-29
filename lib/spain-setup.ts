// Post-arrival milestone tracker. Items are stored as tasks with a `setup:` key
// prefix so they share the same completion table as the phase checklist.

export type SetupItem = {
  taskKey: string;
  label: string;
  critical?: boolean;
  requiresPets?: boolean;
  requiresPartner?: boolean;
};

export type SetupMilestone = { id: string; title: string; items: SetupItem[] };

export const SETUP_MILESTONES: SetupMilestone[] = [
  {
    id: "week-1",
    title: "Week 1",
    items: [
      { taskKey: "setup:tie-fingerprints", label: "TIE fingerprint appointment attended (Policía Nacional)" },
      { taskKey: "setup:empadronamiento", label: "Empadronamiento completed (city hall)" },
      { taskKey: "setup:bank-activated", label: "Spanish bank account activated" },
      { taskKey: "setup:fiber", label: "Fiber internet connected" },
      { taskKey: "setup:sim", label: "Spanish SIM cards activated (Digi)" },
      { taskKey: "setup:vet-registered", label: "Cats registered with local vet", requiresPets: true },
      { taskKey: "setup:feliway", label: "Feliway diffusers installed", requiresPets: true },
    ],
  },
  {
    id: "month-1",
    title: "Month 1",
    items: [
      { taskKey: "setup:modelo-149", label: "🚨 Modelo 149 filed (Beckham Law — CRITICAL)", critical: true },
      { taskKey: "setup:reta", label: "RETA autónomo Social Security registration complete" },
      { taskKey: "setup:agencia-tributaria", label: "Agencia Tributaria registration complete" },
      { taskKey: "setup:tie-collected", label: "TIE cards collected (30–45 days after fingerprints)" },
      { taskKey: "setup:nie-confirmed", label: "NIE numbers confirmed" },
      { taskKey: "setup:partner-applications", label: "Partner begins tourism job applications", requiresPartner: true },
      { taskKey: "setup:gestor", label: "Gestor engaged for ongoing quarterly compliance" },
    ],
  },
  {
    id: "months-2-3",
    title: "Months 2–3",
    items: [
      { taskKey: "setup:partner-first-job", label: "Partner secures first local hospitality job", requiresPartner: true },
      { taskKey: "setup:first-wise-transfer", label: "First Wise → Spanish bank transfer confirmed" },
      { taskKey: "setup:budget-review", label: "Monthly budget reviewed against actual spending" },
      { taskKey: "setup:pension", label: "Spanish private pension plan opened (€1,500/year deductible)" },
      { taskKey: "setup:beckham-confirmed", label: "Beckham Law status confirmed active with gestor" },
    ],
  },
  {
    id: "year-1",
    title: "Year 1 Milestones",
    items: [
      { taskKey: "setup:dnv-anniversary", label: "DNV first anniversary — gestor confirms conditions still met" },
      { taskKey: "setup:spanish-b1", label: "Spanish conversational level (target B1 by month 12)" },
      { taskKey: "setup:partner-income-stable", label: "Partner income stable and growing", requiresPartner: true },
      { taskKey: "setup:modelo-151", label: "Modelo 151 annual Beckham Law return filed" },
      { taskKey: "setup:final-bir", label: "PH final transition year BIR return filed (last Philippine filing)" },
      { taskKey: "setup:absence-days", label: "Absence days tracked (no extended gaps outside Spain)" },
    ],
  },
  {
    id: "year-2",
    title: "Year 2 — Citizenship Preparation",
    items: [
      { taskKey: "setup:dele-a2", label: "DELE A2 Spanish exam booked and passed" },
      { taskKey: "setup:ccse", label: "CCSE civics exam booked and passed" },
      { taskKey: "setup:residency-2yr", label: "2-year continuous residency confirmed" },
      { taskKey: "setup:antecedentes", label: "Clean Spanish criminal record (Antecedentes Penales) obtained" },
      { taskKey: "setup:citizenship-submitted", label: "Citizenship application (naturalización por residencia) submitted" },
      { taskKey: "setup:eu-passport", label: "🎉 EU passport received" },
    ],
  },
];

export function filterSetupMilestones(profile: {
  hasPets: boolean;
  applicantType: string;
}): SetupMilestone[] {
  return SETUP_MILESTONES.map((milestone) => ({
    ...milestone,
    items: milestone.items.filter((item) => {
      if (item.requiresPets && !profile.hasPets) return false;
      if (item.requiresPartner && profile.applicantType === "single") return false;
      return true;
    }),
  }));
}
