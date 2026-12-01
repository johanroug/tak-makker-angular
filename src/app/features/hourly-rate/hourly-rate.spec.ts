import { describe, expect, it } from 'vitest';
import { calculateHourlyRate, DEFAULT_INPUT, parseDanishNumber, RateInput } from './hourly-rate';

describe('calculateHourlyRate', () => {
  it('calculates the default budget and rates at full precision', () => {
    const result = calculateHourlyRate(DEFAULT_INPUT)!;
    expect(result.monthlyCosts).toBe(50_000);
    expect(result.annualCosts).toBe(600_000);
    expect(result.annualWorkingHours).toBe(1628);
    expect(result.annualBillableHours).toBeCloseTo(1139.6, 8);
    expect(result.minimumHourlyRate).toBeCloseTo(526.50, 2);
    expect(result.hourlyRateExVat).toBeCloseTo(619.412384118, 8);
    expect(result.hourlyRateInclVat).toBeCloseTo(774.27, 2);
    expect(result.annualRevenue).toBeCloseTo(705882.35, 2);
    expect(result.annualProfit).toBeCloseTo(105882.35, 2);
    expect(result.salaryPerHour + result.otherCostsPerHour + result.profitPerHour)
      .toBeCloseTo(result.hourlyRateExVat, 8);
    expect(result.profitPerHour / result.hourlyRateExVat).toBeCloseTo(.15, 8);
  });

  it('handles zero margin and fully billable hours', () => {
    const result = calculateHourlyRate({ ...DEFAULT_INPUT, profitMargin: 0, billablePercentage: 100 })!;
    expect(result.hourlyRateExVat).toBe(result.minimumHourlyRate);
    expect(result.annualProfit).toBeCloseTo(0, 8);
    expect(result.annualBillableHours).toBe(1628);
  });

  it('returns a valid zero price when all costs are zero', () => {
    const result = calculateHourlyRate({
      ...DEFAULT_INPUT, salary: 0, pension: 0, vehicle: 0, insurance: 0, tools: 0, otherCosts: 0,
    })!;
    expect(result.hourlyRateExVat).toBe(0);
    expect(result.annualProfit).toBe(0);
  });

  it('uses decimal values without intermediate rounding', () => {
    const result = calculateHourlyRate({ ...DEFAULT_INPUT, salary: 35000.15, weeklyHours: 37.5 })!;
    expect(result.monthlyCosts).toBeCloseTo(50000.15, 8);
    expect(result.annualBillableHours).toBeCloseTo(1155, 8);
    expect(result.minimumHourlyRate).toBeCloseTo(50000.15 * 12 / 1155, 8);
  });

  it.each<Partial<RateInput>>([
    { salary: -1 }, { salary: Infinity }, { pension: Number.MAX_VALUE }, { salary: parseDanishNumber('') },
    { otherCosts: parseDanishNumber('abc') }, { weeklyHours: 0 }, { workingWeeks: 0 },
    { weeklyHours: 169 }, { workingWeeks: 53 }, { weeklyHours: Number.MIN_VALUE, workingWeeks: Number.MIN_VALUE },
    { billablePercentage: 25 }, { billablePercentage: 72 }, { billablePercentage: 105 },
    { profitMargin: -1 }, { profitMargin: 41 }, { profitMargin: 100 },
  ])('rejects invalid or non-finite results for %o', (values) => {
    expect(calculateHourlyRate({ ...DEFAULT_INPUT, ...values })).toBeNull();
  });
});

describe('parseDanishNumber', () => {
  it.each([['35.000,25', 35000.25], ['37,5', 37.5], ['37.5', 37.5], [' 0 ', 0], ['1.234.567', 1234567]])(
    'parses %s as %s', (raw, expected) => expect(parseDanishNumber(raw)).toBe(expected),
  );
  it.each(['', ' ', '30abc', '1e3', '-1', '1,234.50', 'Infinity'])(
    'rejects %j', (raw) => expect(parseDanishNumber(raw)).toBeNaN(),
  );
});
