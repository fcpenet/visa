// Catalogs the onboarding wizard offers. Only routes present in countryConfigs
// are selectable — everything else renders as "coming soon".

export const ORIGIN_COUNTRIES = [
  { code: "PH", label: "Philippines", currency: "PHP", eurRate: 70.5 },
  { code: "US", label: "United States", currency: "USD", eurRate: 1.08 },
  { code: "UK", label: "United Kingdom", currency: "GBP", eurRate: 0.85 },
  { code: "BR", label: "Brazil", currency: "BRL", eurRate: 6.1 },
  { code: "AU", label: "Australia", currency: "AUD", eurRate: 1.62 },
  { code: "CA", label: "Canada", currency: "CAD", eurRate: 1.47 },
];

export const DESTINATION_COUNTRIES = [
  { code: "ES", label: "Spain", cities: ["Valencia", "Alicante", "Malaga", "Seville", "Madrid", "Barcelona"] },
  { code: "PT", label: "Portugal", cities: ["Lisbon", "Porto"] },
  { code: "IT", label: "Italy", cities: ["Rome", "Milan"] },
  { code: "GR", label: "Greece", cities: ["Athens", "Thessaloniki"] },
];

export const VISA_TYPES = [
  { code: "DNV", label: "Digital Nomad Visa", destinations: ["ES"] },
  { code: "D8", label: "D8 Digital Nomad Visa", destinations: ["PT"] },
  { code: "entrepreneur", label: "Entrepreneur Visa", destinations: ["ES", "IT"] },
];

export const APPLICANT_TYPES = [
  { code: "single", label: "Single", detail: "Just me" },
  { code: "couple", label: "Couple", detail: "Me + partner as dependent" },
  { code: "family", label: "Family", detail: "Me + partner + children" },
];

export function originByCode(code: string) {
  return ORIGIN_COUNTRIES.find((c) => c.code === code) ?? ORIGIN_COUNTRIES[0];
}

export function destinationByCode(code: string) {
  return DESTINATION_COUNTRIES.find((c) => c.code === code) ?? DESTINATION_COUNTRIES[0];
}
