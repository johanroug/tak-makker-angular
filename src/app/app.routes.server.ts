import { PRODUCT_PAGES } from './features/product/product-pages';
import { RenderMode, ServerRoute } from '@angular/ssr';
import { TRADE_PAGES } from './features/trades/trade-pages';
import { LEGAL_PAGES } from './features/legal/legal-pages';
import { OFFER_TEMPLATES } from './features/offer-templates/offer-template-files';
import { HOURLY_RATE_PAGE } from './features/hourly-rate/hourly-rate';

export const serverRoutes: ServerRoute[] = [
  { path: '', renderMode: RenderMode.Prerender },
  { path: 'demo', renderMode: RenderMode.Prerender },
  { path: OFFER_TEMPLATES.slug, renderMode: RenderMode.Prerender },
  { path: HOURLY_RATE_PAGE.slug, renderMode: RenderMode.Prerender },
  ...LEGAL_PAGES.map<ServerRoute>((page) => ({ path: page.slug, renderMode: RenderMode.Prerender })),
  ...PRODUCT_PAGES.map<ServerRoute>((page) => ({ path: page.slug, renderMode: RenderMode.Prerender })),
  ...TRADE_PAGES.map<ServerRoute>((page) => ({
    path: page.slug,
    renderMode: RenderMode.Prerender,
  })),
  { path: '**', renderMode: RenderMode.Client },
];
