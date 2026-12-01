import { Component, inject } from '@angular/core';
import { LegalLinksComponent } from '../../shared/components/legal-links/legal-links.component';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TradePage } from './trade-pages';
import { TradeLinksComponent } from './trade-links.component';
import { PublicBrandComponent } from '../../shared/components/public-brand/public-brand.component';
import { resetPublicPageScroll } from '../../shared/public-page-scroll';
import { MarketingHeader } from '../../shared/marketing/marketing-header.component';
import { MarketingCustomers } from '../../shared/marketing/marketing-customers.component';
import { TEMPLATE_DIRECTORY, TRADE_EXAMPLES } from '../offer-templates/offer-template-files';
import { OfferTemplateTracking } from '../../shared/marketing/offer-template-tracking.directive';

@Component({
  selector: 'app-trade',
  imports: [RouterLink, TradeLinksComponent, PublicBrandComponent, MarketingHeader, MarketingCustomers, LegalLinksComponent, OfferTemplateTracking],
  templateUrl: './trade.component.html',
  styleUrl: './trade.component.scss',
})
export class TradeComponent {
  constructor() {
    resetPublicPageScroll();
  }
  // Read current route data when Angular reuses this component for another trade.
  private readonly route = inject(ActivatedRoute);
  readonly templateDirectory = TEMPLATE_DIRECTORY;
  get templateExample() {
    return TRADE_EXAMPLES.find((example) => example.slug === this.page.slug);
  }
  get page(): TradePage {
    return this.route.snapshot.data['page'];
  }
}
