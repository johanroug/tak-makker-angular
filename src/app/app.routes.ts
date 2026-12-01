import { PRODUCT_PAGES } from './features/product/product-pages';
import { activityGuard } from './core/activity/activity.guard';
import { Routes } from '@angular/router';
import { authGuard } from './core/auth/auth-guard';
import { TRADE_PAGES } from './features/trades/trade-pages';
import { LEGAL_PAGES } from './features/legal/legal-pages';
import { OFFER_TEMPLATES } from './features/offer-templates/offer-template-files';
import { HOURLY_RATE_PAGE } from './features/hourly-rate/hourly-rate';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Tilbudsprogram til håndværkere med AI | Hovedet på sømmet',
    data: {
      seo: {
        path: '/',
        description:
          'Få AI-forslag til opgaver og materialer ud fra tekst og billeder. Brug dine egne priser, og hent tilbuddet som PDF med dit logo. Prøv demoen uden login.',
      },
    },
    loadComponent: () =>
      import('./features/landing/landing.component').then((m) => m.LandingComponent),
  },
  {
    path: 'demo',
    title: 'Prøv AI-demo | Hovedet på sømmet',
    loadComponent: () => import('./features/ai-demo/ai-demo.component').then((m) => m.AiDemo),
  },
  {
    path: OFFER_TEMPLATES.slug,
    title: OFFER_TEMPLATES.title,
    data: { seo: { path: '/' + OFFER_TEMPLATES.slug, description: OFFER_TEMPLATES.description } },
    loadComponent: () =>
      import('./features/offer-templates/offer-templates.component').then((m) => m.OfferTemplatesComponent),
  },
  {
    path: HOURLY_RATE_PAGE.slug,
    title: HOURLY_RATE_PAGE.title,
    data: { seo: { path: '/' + HOURLY_RATE_PAGE.slug, description: HOURLY_RATE_PAGE.description } },
    loadComponent: () =>
      import('./features/hourly-rate/hourly-rate.component').then((m) => m.HourlyRateComponent),
  },
  ...PRODUCT_PAGES.map((page) => ({
    path: page.slug, title: page.title,
    data: { product: page, seo: { path: '/' + page.slug, description: page.description } },
    loadComponent: () => import('./features/product/product.component').then((m) => m.ProductComponent),
  })),
  ...TRADE_PAGES.map((page) => ({
    path: page.slug,
    title: page.title,
    data: { page, seo: { path: '/' + page.slug, description: page.description } },
    loadComponent: () => import('./features/trades/trade.component').then((m) => m.TradeComponent),
  })),
  ...LEGAL_PAGES.map((page) => ({
    path: page.slug,
    title: `${page.title} | Hovedet på sømmet`,
    data: { legal: page, seo: { path: '/' + page.slug, description: page.description } },
    loadComponent: () => import('./features/legal/legal.component').then((m) => m.LegalComponent),
  })),
  {
    path: 'login',
    title: 'Log ind | Hovedet på sømmet',
    loadComponent: () => import('./features/login/login').then((m) => m.Login),
  },
  {
    path: 'register',
    title: 'Opret konto | Hovedet på sømmet',
    loadComponent: () => import('./features/login/login').then((m) => m.Login),
    data: { register: true },
  },
  {
    path: 'forgot-password',
    title: 'Glemt adgangskode | Hovedet på sømmet',
    loadComponent: () =>
      import('./features/login/password-recovery').then((m) => m.PasswordRecovery),
  },
  {
    path: 'reset-password',
    title: 'Ny adgangskode | Hovedet på sømmet',
    loadComponent: () =>
      import('./features/login/password-recovery').then((m) => m.PasswordRecovery),
    data: { resetPassword: true },
  },
  {
    path: '',
    loadComponent: () =>
      import('./shared/components/app-shell/app-shell.component').then((m) => m.AppShell),
    canActivateChild: [authGuard],
    children: [
      { path: 'customers', title: 'Kunder | Hovedet på sømmet', loadComponent: () => import('./features/customers/customers.component').then(m => m.CustomersComponent) },
      { path: 'customers/:customerId', title: 'Kunde | Hovedet på sømmet', loadComponent: () => import('./features/customers/customers.component').then(m => m.CustomersComponent) },
      {
        path: 'projects',
        children: [
          {
            path: '',
            pathMatch: 'full',
            loadComponent: () =>
              import('./features/projects/projects').then((m) => m.Projects),
          },
          {
            path: ':projectId',
            loadComponent: () =>
              import('./features/project-detail/project-detail.component').then(
                (m) => m.ProjectDetail,
              ),
          },
        ],
      },
      {
        path: 'offers/:offerId',
        loadComponent: () =>
          import('./features/offer-detail/offer-detail.component').then((m) => m.OfferDetail),
      },
      {
        path: 'activity',
        canActivate: [activityGuard],
        loadComponent: () =>
          import('./features/activity/activity.component').then((m) => m.ActivityComponent),
      },
      {
        path: 'users',
        canActivate: [activityGuard],
        loadComponent: () =>
          import('./features/users/users.component').then((m) => m.UsersComponent),
      },
      {
        path: 'company-profile',
        loadComponent: () =>
          import('./features/company-profile/company-profile').then(
            (m) => m.CompanyProfileComponent,
          ),
      },
      { path: '', redirectTo: 'projects', pathMatch: 'full' },
    ],
  },
  {
    path: '**',
    title: 'Siden blev ikke fundet | Hovedet på sømmet',
    loadComponent: () =>
      import('./features/not-found/not-found.component').then((m) => m.NotFoundComponent),
  },
];
