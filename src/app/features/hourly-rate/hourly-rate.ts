export const HOURLY_RATE_PAGE = {
  slug: 'timeprisberegner',
  heading: 'Gratis timeprisberegner til håndværkere',
  title: 'Gratis timeprisberegner til håndværkere | Hovedet på Sømmet',
  description: 'Beregn din timepris som selvstændig håndværker. Indtast løn, omkostninger og fakturerbare timer, og find din timepris med vores gratis beregner.',
};

export const DEFAULT_INPUT = {
  salary: 35000, pension: 3500, vehicle: 4500, insurance: 1500, tools: 2000,
  otherCosts: 3500, weeklyHours: 37, workingWeeks: 44, billablePercentage: 70, profitMargin: 15,
};

export type RateInput = typeof DEFAULT_INPUT;
export type RateField = keyof RateInput;

export function parseDanishNumber(raw: string): number {
  const value = raw.trim();
  if (/^\d{1,3}(?:\.\d{3})+(?:,\d+)?$/.test(value)) {
    return Number(value.replaceAll('.', '').replace(',', '.'));
  }
  if (/^\d+(?:[,.]\d+)?$/.test(value)) return Number(value.replace(',', '.'));
  return NaN;
}

export function calculateHourlyRate(input: RateInput) {
  const { salary, pension, vehicle, insurance, tools, otherCosts, weeklyHours,
    workingWeeks, billablePercentage, profitMargin } = input;
  if (!(Object.keys(DEFAULT_INPUT) as RateField[]).every((key) =>
    Number.isFinite(input[key]) && input[key] >= 0
  ) || weeklyHours <= 0 || weeklyHours > 168 || workingWeeks <= 0 || workingWeeks > 52
    || billablePercentage < 30 || billablePercentage > 100 || billablePercentage % 5 !== 0
    || profitMargin > 40 || !Number.isInteger(profitMargin)) return null;

  const monthlyCosts = salary + pension + vehicle + insurance + tools + otherCosts;
  const annualCosts = monthlyCosts * 12;
  const annualWorkingHours = weeklyHours * workingWeeks;
  const annualBillableHours = annualWorkingHours * (billablePercentage / 100);
  if (annualBillableHours <= 0) return null;

  const minimumHourlyRate = annualCosts / annualBillableHours;
  const hourlyRateExVat = minimumHourlyRate / (1 - profitMargin / 100);
  const hourlyRateInclVat = hourlyRateExVat * 1.25;
  const annualRevenue = hourlyRateExVat * annualBillableHours;
  const annualProfit = annualRevenue - annualCosts;
  const salaryPerHour = salary * 12 / annualBillableHours;
  const otherCostsPerHour = (annualCosts - salary * 12) / annualBillableHours;
  const profitPerHour = hourlyRateExVat - minimumHourlyRate;
  const result = { monthlyCosts, annualCosts, annualWorkingHours, annualBillableHours,
    minimumHourlyRate, hourlyRateExVat, hourlyRateInclVat, annualRevenue, annualProfit,
    salaryPerHour, otherCostsPerHour, profitPerHour };
  return Object.values(result).every(Number.isFinite) ? result : null;
}
