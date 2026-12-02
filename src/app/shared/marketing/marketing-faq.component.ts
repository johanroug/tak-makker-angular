import { Component, input } from '@angular/core';

@Component({
  selector: 'app-marketing-faq',
  styles: ['summary { font-size: var(--type-body-rem-size); } p { max-width: 72ch; }'],
  template: `
    @for (item of questions(); track item.question) {
      <details>
        <summary>{{ item.question }}</summary>
        <p>{{ item.answer }}</p>
      </details>
    }
  `,
})
export class MarketingFaq {
  readonly questions = input.required<readonly { question: string; answer: string }[]>();
}
