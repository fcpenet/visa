// Reference links, filtered by the user's journey profile.

export type Resource = {
  label: string;
  url: string;
  note?: string;
  origin?: string; // shown only to users from this origin country
  destination?: string; // shown only to users heading to this destination
  requiresPets?: boolean;
  requiresPartner?: boolean;
};

export type ResourceCategory = { id: string; title: string; items: Resource[] };

export const RESOURCE_CATEGORIES: ResourceCategory[] = [
  {
    id: "immigration",
    title: "Immigration",
    items: [
      { label: "LAKBYTE", url: "https://lakbyte.com", note: "Spain DNV specialists (immigration lawyer)", destination: "ES" },
      { label: "UGE-CE", url: "https://www.inclusion.gob.es/web/unidadgrandesempresas", note: "Unidad de Grandes Empresas — official DNV processing unit", destination: "ES" },
      { label: "Spainguru", url: "https://spainguru.es", note: "Community + guides", destination: "ES" },
      { label: "Mercurio portal", url: "https://sede.administracionespublicas.gob.es", note: "Online UGE submission platform", destination: "ES" },
    ],
  },
  {
    id: "tax-origin",
    title: "Tax — Philippines",
    items: [
      { label: "BIR eFPS / eBIRForms", url: "https://www.bir.gov.ph", note: "Online filing", origin: "PH" },
      { label: "Taxumo", url: "https://www.taxumo.com", note: "BIR-accredited electronic tax platform", origin: "PH" },
      { label: "BIR Form 1901", url: "https://www.bir.gov.ph/index.php/bir-forms/application-forms.html", note: "Self-employed registration", origin: "PH" },
      { label: "BIR Form 1701Q", url: "https://www.bir.gov.ph/index.php/bir-forms/income-tax-return.html", note: "Quarterly income tax return", origin: "PH" },
      { label: "BIR Form 1701", url: "https://www.bir.gov.ph/index.php/bir-forms/income-tax-return.html", note: "Annual income tax return", origin: "PH" },
      { label: "BIR Form 1905", url: "https://www.bir.gov.ph/index.php/bir-forms/application-forms.html", note: "Update RDO / non-resident status", origin: "PH" },
      { label: "BIR Form 0901", url: "https://www.bir.gov.ph/index.php/bir-forms/application-forms.html", note: "Tax treaty relief application", origin: "PH" },
    ],
  },
  {
    id: "tax-destination",
    title: "Tax — Spain",
    items: [
      { label: "Declarando", url: "https://declarando.es", note: "Affordable online gestor (€25–€50/month)", destination: "ES" },
      { label: "Agencia Tributaria", url: "https://sede.agenciatributaria.gob.es", note: "Spanish tax authority", destination: "ES" },
      { label: "Modelo 149", url: "https://sede.agenciatributaria.gob.es", note: "Beckham Law election — file within 6 months of SS registration", destination: "ES" },
      { label: "Modelo 151", url: "https://sede.agenciatributaria.gob.es", note: "Annual Beckham Law tax return", destination: "ES" },
    ],
  },
  {
    id: "banking",
    title: "Banking & Money Transfer",
    items: [
      { label: "Wise", url: "https://wise.com", note: "PHP → EUR at ~0.6% fee vs ~10% bank rate" },
      { label: "BPI", url: "https://www.bpi.com.ph", note: "Philippine salary account — request ₱250,000+ daily limit", origin: "PH" },
      { label: "N26", url: "https://n26.com/es-es", note: "Spanish bank — English app, free account", destination: "ES" },
      { label: "BBVA", url: "https://www.bbva.es", note: "Alternative Spanish bank", destination: "ES" },
    ],
  },
  {
    id: "pets",
    title: "Pet Relocation",
    items: [
      { label: "PetTransPRO Philippines", url: "https://pettranspro.com", origin: "PH", requiresPets: true },
      { label: "Asia Relocation Philippines", url: "https://asia-relocation.com", origin: "PH", requiresPets: true },
      { label: "BAI (Bureau of Animal Industry)", url: "https://www.bai.gov.ph", note: "PH export permit", origin: "PH", requiresPets: true },
      { label: "KLM", url: "https://www.klm.com", note: "In-cabin pets MNL→AMS→VLC", requiresPets: true },
      { label: "Air France", url: "https://wwws.airfrance.fr", note: "In-cabin pets MNL→CDG→VLC", requiresPets: true },
    ],
  },
  {
    id: "housing",
    title: "Housing",
    items: [
      { label: "Idealista", url: "https://www.idealista.com", destination: "ES" },
      { label: "Fotocasa", url: "https://www.fotocasa.es", destination: "ES" },
      { label: "Spotahome", url: "https://www.spotahome.com", note: "Furnished monthly rentals", destination: "ES" },
      { label: 'Facebook: "Filipinos in Valencia"', url: "https://www.facebook.com/search/groups?q=filipinos%20in%20valencia", origin: "PH", destination: "ES" },
      { label: 'Facebook: "Alquiler Valencia Particulares"', url: "https://www.facebook.com/search/groups?q=alquiler%20valencia%20particulares", destination: "ES" },
    ],
  },
  {
    id: "jobs",
    title: "Jobs (Partner — Tourism)",
    items: [
      { label: "Turijobs", url: "https://www.turijobs.com", destination: "ES", requiresPartner: true },
      { label: "InfoJobs", url: "https://www.infojobs.net", destination: "ES", requiresPartner: true },
      { label: "Englishjobs.es", url: "https://englishjobs.es", destination: "ES", requiresPartner: true },
      { label: "Adecco Spain", url: "https://www.adecco.es", destination: "ES", requiresPartner: true },
      { label: "Randstad Spain", url: "https://www.randstad.es", destination: "ES", requiresPartner: true },
    ],
  },
  {
    id: "language",
    title: "Language (Citizenship Prep)",
    items: [
      { label: "Instituto Cervantes", url: "https://examenes.cervantes.es", note: "DELE A2 exam", destination: "ES" },
      { label: "CCSE exam", url: "https://examenes.cervantes.es/es/ccse", note: "Spanish civics test", destination: "ES" },
      { label: "Duolingo", url: "https://www.duolingo.com" },
      { label: "Babbel", url: "https://www.babbel.com" },
      { label: "Tandem", url: "https://www.tandem.net" },
      { label: "HelloTalk", url: "https://www.hellotalk.com" },
    ],
  },
];

export function filterResources(profile: {
  originCountry: string;
  destinationCountry: string;
  hasPets: boolean;
  applicantType: string;
}): ResourceCategory[] {
  return RESOURCE_CATEGORIES.map((category) => ({
    ...category,
    items: category.items.filter((item) => {
      if (item.origin && item.origin !== profile.originCountry) return false;
      if (item.destination && item.destination !== profile.destinationCountry) return false;
      if (item.requiresPets && !profile.hasPets) return false;
      if (item.requiresPartner && profile.applicantType === "single") return false;
      return true;
    }),
  })).filter((category) => category.items.length > 0);
}
