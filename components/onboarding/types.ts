export type OnboardingData = {
  // Step 1
  destinationCountry: string;
  destinationCity: string;
  // Step 2
  visaType: string;
  // Step 3
  applicantType: string;
  hasPets: boolean;
  petCount: number;
  petWeightKg: number | null;
  isContractor: boolean;
  // Step 4
  originCountry: string;
  localCurrency: string;
  eurLocalRate: number;
  baseMonthlyLocal: number;
  hasNightDiff: boolean;
  nightDiffPercent: number;
  has13thMonth: boolean;
  hasSecondaryIncome: boolean;
  secondaryIncomeLocal: number;
  currentSavingsLocal: number;
  monthlySavingsLocal: number;
  hasCondoOrMortgage: boolean;
  condoAmortizationLocal: number;
  livingExpensesLocal: number;
  obligations: Array<{ label: string; amountLocal: number }>;
  // Step 5
  visaApplicationDate: string;
  finalMoveDate: string;
};

export type StepProps = {
  data: OnboardingData;
  update: (patch: Partial<OnboardingData>) => void;
};

export const INITIAL_DATA: OnboardingData = {
  destinationCountry: "ES",
  destinationCity: "Valencia",
  visaType: "DNV",
  applicantType: "couple",
  hasPets: false,
  petCount: 0,
  petWeightKg: null,
  isContractor: true,
  originCountry: "PH",
  localCurrency: "PHP",
  eurLocalRate: 70.5,
  baseMonthlyLocal: 0,
  hasNightDiff: false,
  nightDiffPercent: 0,
  has13thMonth: false,
  hasSecondaryIncome: false,
  secondaryIncomeLocal: 0,
  currentSavingsLocal: 0,
  monthlySavingsLocal: 0,
  hasCondoOrMortgage: false,
  condoAmortizationLocal: 0,
  livingExpensesLocal: 0,
  obligations: [],
  visaApplicationDate: "",
  finalMoveDate: "",
};
