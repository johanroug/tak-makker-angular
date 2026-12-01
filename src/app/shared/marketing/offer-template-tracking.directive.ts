import { Directive, inject, input } from '@angular/core';
import { AnalyticsConsent } from '../../core/analytics/analytics-consent.service';

@Directive({
  selector: 'a[appTrackTemplate]',
  host: {
    '(click)': 'track()',
    '(auxclick)': 'trackMiddleClick($event)',
  },
})
export class OfferTemplateTracking {
  readonly event = input.required<'template_download' | 'demo_click' | 'register_click' | null>({
    alias: 'appTrackTemplate',
  });
  readonly parameters = input<Record<string, string>>({});

  private readonly analytics = inject(AnalyticsConsent);

  track(): void {
    const event = this.event();
    if (event) this.analytics.track(event, this.parameters());
  }

  trackMiddleClick(event: MouseEvent): void {
    if (event.button === 1) this.track();
  }
}
