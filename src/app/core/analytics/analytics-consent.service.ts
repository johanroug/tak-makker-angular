import { DOCUMENT } from '@angular/common';
import { Injectable, inject, signal } from '@angular/core';

const TAG_ID = 'GTM-W8TQPVBD';
const MEASUREMENT_ID = 'G-DMNVVPTY65';
const DISABLE_KEY = `ga-disable-${MEASUREMENT_ID}` as const;
const STORAGE_KEY = 'hps.analytics-consent.v1';

const denied = {
  analytics_storage: 'denied',
  ad_storage: 'denied',
  ad_user_data: 'denied',
  ad_personalization: 'denied',
};
const granted = { ...denied, analytics_storage: 'granted' };

type Choice = 'accepted' | 'rejected';
type AnalyticsEvent = 'template_download' | 'demo_click' | 'register_click'
  | 'hourly_rate_calculator_used' | 'hourly_rate_copy' | 'hourly_rate_reset';
type AnalyticsWindow = Window & {
  [DISABLE_KEY]?: boolean;
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
};

function readChoice(value: string | null): Choice | null {
  return value === 'accepted' || value === 'rejected' ? value : null;
}

@Injectable({ providedIn: 'root' })
export class AnalyticsConsent {
  private readonly document = inject(DOCUMENT);
  private readonly choiceState = signal<Choice | null>(null);
  private readonly visibleState = signal(false);
  private tag: HTMLScriptElement | undefined;
  private trigger: HTMLElement | undefined;

  readonly choice = this.choiceState.asReadonly();
  readonly visible = this.visibleState.asReadonly();
  readonly settingsRequested = signal(0);

  initialize(): void {
    const browser = this.document.defaultView;
    if (!browser) return;
    let choice: Choice | null = null;
    try {
      choice = readChoice(browser.localStorage.getItem(STORAGE_KEY));
    } catch {
      // The visitor may still choose for the current page when storage is blocked.
    }
    this.apply(choice);
    this.visibleState.set(choice === null);

    browser.addEventListener('storage', (event) => {
      if (event.key !== STORAGE_KEY && event.key !== null) return;
      const updated = readChoice(event.newValue);
      this.apply(updated);
      if (updated === null) this.visibleState.set(true);
    });
  }

  openSettings(trigger: HTMLElement): void {
    this.trigger = trigger;
    this.visibleState.set(true);
    this.settingsRequested.update((count) => count + 1);
  }

  closeSettings(): void {
    this.visibleState.set(false);
    this.trigger?.focus();
    this.trigger = undefined;
  }

  select(choice: Choice): void {
    this.apply(choice);
    try {
      this.document.defaultView?.localStorage.setItem(STORAGE_KEY, choice);
    } catch {
      // Consent still applies in memory for the current page.
    }
    this.closeSettings();
  }

  track(event: AnalyticsEvent, parameters: Record<string, string>): void {
    const browser = this.document.defaultView as AnalyticsWindow | null;
    if (this.choice() !== 'accepted' || !browser?.gtag || browser[DISABLE_KEY]) return;
    try {
      browser.gtag('event', event, {
        ...parameters,
        source_page: browser.location.pathname,
        send_to: MEASUREMENT_ID,
      });
    } catch {
      // Measurement must never interfere with a link's default action.
    }
  }

  private apply(choice: Choice | null): void {
    const browser = this.document.defaultView as AnalyticsWindow | null;
    if (!browser) return;
    this.choiceState.set(choice);
    browser[DISABLE_KEY] = choice !== 'accepted';
    if (choice !== 'accepted') {
      this.removeAnalyticsCookies(browser);
      return;
    }
    if (this.tag) return;

    browser.dataLayer ??= [];
    browser.gtag = function () {
      browser.dataLayer?.push(arguments);
    };
    browser.gtag('consent', 'default', denied);
    browser.gtag('consent', 'update', granted);
    browser.gtag('js', new Date());
    const script = this.document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtm.js?id=${TAG_ID}`;
    script.addEventListener('error', () => {
      script.remove();
      this.tag = undefined;
    });
    this.tag = script;
    this.document.head.appendChild(script);
  }

  private removeAnalyticsCookies(browser: Window): void {
    const names = this.document.cookie.split(';')
      .map((cookie) => cookie.split('=', 1)[0].trim())
      .filter((name) => /^_ga(?:_[\w]+)?$/.test(name) || name === '_gid' || /^_gat(?:_[\w-]+)?$/.test(name));
    const hostParts = browser.location.hostname.split('.');
    const domains = hostParts.map((_, index) => hostParts.slice(index).join('.'));
    for (const name of new Set(names)) {
      const expiration = `${name}=; Max-Age=0; Path=/`;
      this.document.cookie = expiration;
      for (const domain of domains) this.document.cookie = `${expiration}; Domain=${domain}`;
    }
  }
}
