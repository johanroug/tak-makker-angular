import { afterNextRender, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AnalyticsConsent } from '../../core/analytics/analytics-consent.service';
import { LegalLinksComponent } from '../../shared/components/legal-links/legal-links.component';
import { PublicBrandComponent } from '../../shared/components/public-brand/public-brand.component';
import { WorkspaceIcon } from '../../shared/components/workspace-icon.component';
import { MarketingFaq } from '../../shared/marketing/marketing-faq.component';
import { MarketingHeader } from '../../shared/marketing/marketing-header.component';
import { OfferTemplateTracking } from '../../shared/marketing/offer-template-tracking.directive';
import { resetPublicPageScroll } from '../../shared/public-page-scroll';
import { TEMPLATE_FORMATS, TRADE_EXAMPLES } from '../offer-templates/offer-template-files';
import { calculateHourlyRate, DEFAULT_INPUT, parseDanishNumber, RateField, RateInput } from './hourly-rate';

const STORAGE_KEY = 'hps.hourly-rate.v1';
const fields = Object.keys(DEFAULT_INPUT) as RateField[];
const inputFormat = new Intl.NumberFormat('da-DK', { maximumSignificantDigits: 21 });
const displayFormat = new Intl.NumberFormat('da-DK', { maximumFractionDigits: 2 });
const moneyFormat = new Intl.NumberFormat('da-DK', {
  minimumFractionDigits: 2, maximumFractionDigits: 2,
});

function formatInput(values: RateInput): Record<RateField, string> {
  return Object.fromEntries(fields.map((key) => [key, inputFormat.format(values[key])])) as Record<RateField, string>;
}

@Component({
  selector: 'app-hourly-rate',
  imports: [RouterLink, MarketingHeader, MarketingFaq, LegalLinksComponent, PublicBrandComponent, WorkspaceIcon, OfferTemplateTracking],
  templateUrl: './hourly-rate.component.html',
  styleUrl: './hourly-rate.component.scss',
})
export class HourlyRateComponent {
  private readonly analytics = inject(AnalyticsConsent);
  private used = false;
  private editVersion = 0;
  readonly values = signal(formatInput(DEFAULT_INPUT));
  readonly feedback = signal('');
  readonly templates = TEMPLATE_FORMATS;
  readonly trades = TRADE_EXAMPLES;
  readonly number = (value: number) => displayFormat.format(value);
  readonly money = (value: number) =>
    (Number.isInteger(value) ? this.number(value) : moneyFormat.format(value)) + '\u00a0kr.';
  readonly costs = [
    { key: 'salary', label: 'Ønsket månedsløn før skat', help: 'I en enkeltmandsvirksomhed er det et budgetteret beløb til ejeren og ikke nødvendigvis en regnskabsmæssig lønomkostning.' },
    { key: 'pension', label: 'Pension' },
    { key: 'vehicle', label: 'Bil og transport' },
    { key: 'insurance', label: 'Forsikringer' },
    { key: 'tools', label: 'Værktøj og udstyr' },
    { key: 'otherCosts', label: 'Øvrige omkostninger', help: 'Fx bogføring, telefon, software, lokaler og markedsføring.' },
  ] as const;
  readonly time = [
    { key: 'weeklyHours', label: 'Arbejdstimer pr. uge', max: 168 },
    { key: 'workingWeeks', label: 'Arbejdsuger pr. år', max: 52 },
  ] as const;
  readonly questions = [
    { question: 'Hvordan beregner jeg min timepris som selvstændig?', answer: 'Dividér dine årlige omkostninger inklusive ønsket løn med antallet af fakturerbare timer. Justér derefter beløbet efter din ønskede overskudsgrad.' },
    { question: 'Hvad skal en håndværkers timepris dække?', answer: 'Din timepris skal blandt andet dække løn, pension, bil, forsikringer, værktøj, administration, øvrige driftsomkostninger og et eventuelt overskud.' },
    { question: 'Hvad er fakturerbare timer?', answer: 'Fakturerbare timer er den del af din arbejdstid, som du kan opkræve betaling for hos dine kunder.' },
    { question: 'Hvad er forskellen på timeløn og timepris?', answer: 'Timeløn er lønnen for arbejdet. Timeprisen er det beløb, virksomheden fakturerer kunden, og skal også dække virksomhedens øvrige omkostninger og overskud.' },
    { question: 'Er timeprisen med eller uden moms?', answer: 'Beregneren viser både timeprisen ekskl. moms og inkl. 25 % moms.' },
    { question: 'Hvad er forskellen på overskudsgrad og procenttillæg?', answer: 'Overskudsgrad beregnes som en andel af omsætningen, mens et procenttillæg beregnes som en andel af omkostningerne.' },
    { question: 'Er timeprisberegneren gratis?', answer: 'Ja. Du kan bruge beregneren gratis uden konto eller betalingsoplysninger.' },
    { question: 'Bliver mine økonomiske oplysninger gemt?', answer: 'Dine indtastede værdier gemmes lokalt i din browser, så du kan fortsætte næste gang. Beløbene sendes ikke til Hovedet på Sømmet eller Google Analytics.' },
  ];

  readonly input = computed(() => Object.fromEntries(fields.map((key) =>
    [key, parseDanishNumber(this.values()[key])]
  )) as RateInput);
  readonly result = computed(() => calculateHourlyRate(this.input()));
  readonly monthlyTotal = computed(() => {
    const total = this.costs.reduce((sum, { key }) => sum + this.input()[key], 0);
    return Number.isFinite(total) ? this.money(total) : '—';
  });
  readonly slices = computed(() => {
    const result = this.result();
    const rate = result?.hourlyRateExVat ?? 0;
    return [
      { label: 'Din løn', color: 'var(--color-chart-salary)', value: result?.salaryPerHour },
      { label: 'Øvrige omkostninger inkl. pension', color: 'var(--color-chart-costs)', value: result?.otherCostsPerHour },
      { label: 'Overskud', color: 'var(--color-chart-profit)', value: result?.profitPerHour },
    ].map((slice) => ({ ...slice, percentage: rate ? ((slice.value ?? 0) / rate) * 100 : 0 }));
  });
  readonly chart = computed(() => {
    const [salary, costs, profit] = this.slices();
    if (!this.result()?.hourlyRateExVat) return '';
    const split = salary.percentage + costs.percentage;
    return `conic-gradient(${salary.color} 0 ${salary.percentage}%, ${costs.color} ${salary.percentage}% ${split}%, ${profit.color} ${split}% 100%)`;
  });

  constructor() {
    resetPublicPageScroll();
    afterNextRender(() => {
      try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as RateInput | null;
        if (saved && calculateHourlyRate(saved)) this.values.set(formatInput(saved));
      } catch {
        // Defaults remain available if stored data cannot be read.
      }
    });
  }

  invalid(key: RateField, max = Infinity): boolean {
    const value = this.input()[key];
    return !Number.isFinite(value) || value > max || (max < Infinity && value <= 0);
  }

  update(key: RateField, value: string): void {
    if (this.values()[key] === value) return;
    this.values.update((current) => ({ ...current, [key]: value }));
    this.editVersion++;
    this.feedback.set('');
    if (!this.result()) return;
    this.save();
    if (!this.used) {
      this.used = true;
      this.analytics.track('hourly_rate_calculator_used', {});
    }
  }

  reset(): void {
    this.values.set(formatInput(DEFAULT_INPUT));
    this.editVersion++;
    this.feedback.set('Beregningen er nulstillet.');
    this.save();
    this.analytics.track('hourly_rate_reset', {});
  }

  async copy(): Promise<void> {
    const result = this.result();
    if (!result) return;
    const version = this.editVersion;
    try {
      await navigator.clipboard.writeText(
        `${this.money(result.hourlyRateExVat)} ekskl. moms / ${this.money(result.hourlyRateInclVat)} inkl. moms`
      );
      if (version === this.editVersion) this.feedback.set('Timeprisen er kopieret.');
      this.analytics.track('hourly_rate_copy', {});
    } catch {
      if (version === this.editVersion) this.feedback.set('Timeprisen kunne ikke kopieres. Du kan markere og kopiere beløbene direkte.');
    }
  }

  private save(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.input()));
    } catch {
      // The calculation stays available when local storage is blocked.
    }
  }
}
