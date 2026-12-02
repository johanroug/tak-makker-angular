import { Component } from '@angular/core';
import { PublicBrandComponent } from '../components/public-brand/public-brand.component';
import { WorkspaceIcon } from '../components/workspace-icon.component';

@Component({
  selector: 'app-marketing-phone',
  imports: [PublicBrandComponent, WorkspaceIcon],
  template: `
    <div class="marketing-phone" aria-label="Illustrativt eksempel på arbejdsopgaver på mobil">
      <div class="phone-status"><b>09.41</b><span>● ▰</span></div>
      <div class="phone-island" aria-hidden="true"></div>
      <app-public-brand [tagline]="false" />
      <div class="phone-project"><app-workspace-icon name="projects" />2026-0026 · Renovering af badeværelse</div>
      <div class="phone-tabs"><span><app-workspace-icon name="chat" />Samtale</span><span class="selected"><app-workspace-icon name="tasks" />Opgaver</span><span><app-workspace-icon name="materials" />Materialer</span><span><app-workspace-icon name="offers" />Tilbud</span></div>
      <div class="phone-heading">Arbejdsopgaver <small>✓ 3 af 5</small></div>
      <div class="phone-trade"><app-workspace-icon name="wrench" />Badeværelse <small>5 opgaver</small></div>
      @for (item of items; track item.title) {
        <article><span class="phone-approved">✓ Godkendt</span><p class="phone-task-title">{{ item.title }}</p><div class="phone-amount"><span>Din tid</span><b>Din pris</b><span class="phone-reject">Afvis</span></div></article>
      }
    </div>
  `,
  styleUrl: './marketing-phone.component.scss',
})
export class MarketingPhone {
  readonly items = [
    { title: 'Nedtagning af eksisterende sanitet' },
    { title: 'Montering af bruseniche' },
    { title: 'Tilpasning af rør og installationer' },
  ];
}
