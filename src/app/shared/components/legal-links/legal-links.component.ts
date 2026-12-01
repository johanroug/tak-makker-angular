import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AnalyticsConsent } from '../../../core/analytics/analytics-consent.service';

@Component({
  selector: 'app-legal-links',
  imports: [RouterLink],
  templateUrl: './legal-links.component.html',
  styleUrl: './legal-links.component.scss',
})
export class LegalLinksComponent {
  protected readonly consent = inject(AnalyticsConsent);
}
