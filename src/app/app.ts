import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AppInstallComponent } from './shared/components/app-install/app-install.component';
import { CookieConsentComponent } from './shared/components/cookie-consent/cookie-consent.component';

@Component({
  imports: [RouterOutlet, AppInstallComponent, CookieConsentComponent],
  selector: 'app-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App {
  protected readonly title = signal('hovedet-paa-soemmet-angular');
}
