import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LegalLinksComponent } from '../../shared/components/legal-links/legal-links.component';
import { PublicBrandComponent } from '../../shared/components/public-brand/public-brand.component';
import { WorkspaceIcon } from '../../shared/components/workspace-icon.component';
import { MarketingHeader } from '../../shared/marketing/marketing-header.component';
import { MarketingFaq } from '../../shared/marketing/marketing-faq.component';
import { resetPublicPageScroll } from '../../shared/public-page-scroll';
import { TEMPLATE_DIRECTORY, TEMPLATE_FORMATS, TRADE_EXAMPLES } from './offer-template-files';
import { OfferTemplateTracking } from '../../shared/marketing/offer-template-tracking.directive';

@Component({
  selector: 'app-offer-templates',
  imports: [RouterLink, MarketingHeader, MarketingFaq, LegalLinksComponent, PublicBrandComponent, WorkspaceIcon, OfferTemplateTracking],
  templateUrl: './offer-templates.component.html',
  styleUrl: './offer-templates.component.scss',
})
export class OfferTemplatesComponent {
  readonly directory = TEMPLATE_DIRECTORY;
  readonly formats = TEMPLATE_FORMATS;
  readonly examples = TRADE_EXAMPLES;
  readonly preview = TRADE_EXAMPLES[0];

  readonly steps = [
    { title: 'Indsæt dine oplysninger', text: 'Tilføj dit firmalogo, virksomhedens kontaktoplysninger, CVR-nummer og kundens oplysninger.' },
    { title: 'Beskriv arbejdet', text: 'Beskriv arbejdsopgaverne, forventet tidsforbrug og nødvendige materialer, så kunden ved, hvad tilbuddet omfatter.' },
    { title: 'Beregn prisen', text: 'Medtag arbejdsløn, materialer, moms og eventuelle forbehold. Excel-skabelonen hjælper med beregningerne.' },
    { title: 'Send tilbuddet', text: 'Kontrollér oplysningerne, angiv tilbuddets gyldighed og betalingsbetingelser, og gem dokumentet som PDF.' },
  ];

  readonly questions = [
    { question: 'Er tilbudsskabelonerne helt gratis?', answer: 'Ja. Du kan downloade og bruge vores Word- og Excel-skabeloner gratis uden at oprette en konto.' },
    { question: 'Skal jeg have Microsoft Office?', answer: 'Nej. Skabelonerne kan også anvendes med de gratis onlineversioner af Microsoft Word og Excel.' },
    { question: 'Kan jeg indsætte mit eget logo?', answer: 'Ja. Du kan tilpasse skabelonerne med dit eget firmalogo og virksomhedens oplysninger.' },
    { question: 'Beregner skabelonen automatisk moms?', answer: 'Excel-skabelonen beregner automatisk arbejdsløn, materialer, moms og den samlede tilbudspris. I Word-skabelonen indtaster du selv beløbene.' },
    { question: 'Hvad skal et håndværkertilbud indeholde?', answer: 'Et professionelt tilbud bør indeholde virksomhedens og kundens oplysninger, en beskrivelse af arbejdet, priser, moms, betalingsbetingelser, eventuelle forbehold og tilbuddets gyldighed.' },
    { question: 'Hvad er forskellen på en tilbudsskabelon og et tilbudsprogram?', answer: 'En tilbudsskabelon er et dokument, som du selv udfylder. Et tilbudsprogram hjælper med at strukturere, beregne, administrere og udarbejde tilbud. Hovedet på Sømmet anvender desuden AI til at foreslå arbejdsopgaver og materialer.' },
  ];

  constructor() {
    resetPublicPageScroll();
  }
}
