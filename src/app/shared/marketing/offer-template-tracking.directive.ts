import { DOCUMENT } from '@angular/common';
import { Directive, inject, input } from '@angular/core';

type TrackingWindow = Window & { dataLayer?: Record<string, string>[] };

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

  private readonly document = inject(DOCUMENT);

  track(): void {
    const event = this.event();
    if (!event) return;
    const window = this.document.defaultView as TrackingWindow | null;
    // The existing GTM container owns consent and GA4 tag dispatch.
    window?.dataLayer?.push({
      ...this.parameters(),
      event,
      source_page: window.location.pathname,
    });
  }

  trackMiddleClick(event: MouseEvent): void {
    if (event.button === 1) this.track();
  }
}
