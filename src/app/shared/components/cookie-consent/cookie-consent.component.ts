import { Component, afterNextRender, effect, inject, viewChild, ElementRef } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AnalyticsConsent } from '../../../core/analytics/analytics-consent.service';

@Component({
  selector: 'app-cookie-consent',
  imports: [RouterLink],
  templateUrl: './cookie-consent.component.html',
  styleUrl: './cookie-consent.component.scss',
})
export class CookieConsentComponent {
  protected readonly consent = inject(AnalyticsConsent);
  private readonly panelTitle = viewChild<ElementRef<HTMLElement>>('panelTitle');

  constructor() {
    afterNextRender(() => this.consent.initialize());
    effect(() => {
      if (this.consent.settingsRequested()) this.panelTitle()?.nativeElement.focus();
    });
  }

  protected dismiss(): void {
    if (this.consent.choice()) this.consent.closeSettings();
  }
}
