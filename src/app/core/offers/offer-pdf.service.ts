import { ActivityService } from '../activity/activity.service';
import { Injectable, inject } from '@angular/core';
import type { Content, TableCell, TDocumentDefinitions } from 'pdfmake/interfaces';
import { pdfDocumentColors } from './document-palette.generated';
import { groupOfferWorkItems, separateWorkAddress, type OfferDocumentData } from './offer-document';

@Injectable({ providedIn: 'root' })
export class OfferPdfService {
  private readonly activity = inject(ActivityService);
  private readonly margin = 42;
  private readonly pageWidth = 595.28 - 2 * this.margin;

  async download(data: OfferDocumentData): Promise<void> {
    return this.activity.measure(
      'pdf_downloaded',
      async () => {
        const pdfMakeModule = await import('pdfmake/build/pdfmake');
        const pdfFontsModule = await import('pdfmake/build/vfs_fonts');
        const pdfMake = pdfMakeModule.default;
        pdfMake.addVirtualFileSystem(pdfFontsModule.default);
        await pdfMake
          .createPdf(this.createDocument(data))
          .download('Tilbud-' + (data.offer.offer_number ?? data.offer.id) + '.pdf');
      },
      { offerId: data.offer.id },
    );
  }

  private createDocument(data: OfferDocumentData): TDocumentDefinitions {
    const { offer, workItems, materials } = data;
    const content: Content[] = [this.letterhead(offer), this.intro(offer)];
    if (workItems.length) {
      const rows = groupOfferWorkItems(workItems).flatMap(({ trade, items }) =>
        items.map((item, index): TableCell[] => [
          index === 0 ? { text: trade, bold: true, color: pdfDocumentColors.green } : '',
          { text: item.description ?? '' },
          this.number(this.formatQuantity(item.estimated_hours)),
          this.number(this.formatMoney(item.total_price)),
        ]),
      );
      content.push(
        this.lineItems(
          '01',
          'Arbejdsopgaver',
          ['Fag', 'Opgave', 'Timer', 'Pris'],
          [70, '*', 40, 88],
          rows,
          'Arbejdsløn i alt',
          offer.pricing_labor,
          2,
          workItems.every((item) => this.isCompact(item.description) && this.isCompact(item.trade)),
        ),
      );
    }
    if (materials.length) {
      const rows = materials.map((item): TableCell[] => [
        { text: item.name ?? '' },
        this.number(this.formatQuantity(item.quantity) + (item.unit ? ' ' + item.unit : '')),
        this.number(this.formatMoney(item.unit_price)),
        this.number(this.formatMoney(item.total_price)),
      ]);
      content.push(
        this.lineItems(
          '02',
          'Materialer',
          ['Materiale', 'Antal', 'Enhedspris', 'Pris'],
          ['*', 64, 83, 88],
          rows,
          'Materialer i alt',
          offer.pricing_materials,
          1,
          materials.every((item) => this.isCompact(item.name) && this.isCompact(item.unit)),
        ),
      );
    }
    content.push(
      this.pricing(offer),
      this.heading('04', 'Betingelser og forbehold'),
      this.termsBlock('BETALING', offer.payment_terms || 'Ikke angivet'),
      this.termsBlock('FORBEHOLD', offer.reservations || 'Ingen angivet'),
      this.termsBlock('GYLDIGHED', this.validity(offer, ' dage fra tilbudsdato')),
    );

    return {
      pageSize: 'A4',
      pageMargins: [this.margin, 26, this.margin, 62],
      info: {
        title: 'Tilbud ' + (offer.offer_number ?? ''),
        author: offer.company_name ?? 'Hovedet på sømmet',
        subject: offer.project_title ?? 'Tilbud',
      },
      defaultStyle: { font: 'Roboto', fontSize: 9.5, color: pdfDocumentColors.graphite, lineHeight: 1.12 },
      styles: {
        label: { fontSize: 7.5, bold: true, color: pdfDocumentColors.muted },
        tableHeader: { fontSize: 8.5, bold: true, color: pdfDocumentColors.green },
      },
      content,
      pageBreakBefore: (node, queries) =>
        node.headlineLevel === 1 && queries.getFollowingNodesOnPage().length === 0,
      footer: (page, pages) => ({
        margin: [this.margin, 14, this.margin, 0],
        stack: [
          this.line(this.pageWidth, pdfDocumentColors.rule),
          {
            margin: [0, 6, 0, 0],
            fontSize: 7,
            color: pdfDocumentColors.muted,
            columnGap: 12,
            columns: [
              {
                width: '*',
                stack: [
                  {
                    text: [
                      offer.company_name,
                      offer.company_cvr ? 'CVR ' + offer.company_cvr : '',
                      offer.company_address,
                    ]
                      .filter(Boolean)
                      .join(' · ')
                      .replace(/\s+/g, ' '),
                  },
                  { text: [offer.company_phone, offer.company_email].filter(Boolean).join(' · ') },
                ],
              },
              {
                text: 'Tilbud ' + (offer.offer_number ?? '') + ' · Side ' + page + ' af ' + pages,
                width: 148,
                alignment: 'right',
              },
            ],
          },
        ],
      }),
    };
  }

  private letterhead(offer: OfferDocumentData['offer']): Content {
    return {
      columns: [
        { width: 20, stack: [this.line(20, pdfDocumentColors.copper, 3)], margin: [0, 20, 0, 0] },
        {
          width: '*',
          text: 'TILBUD / ' + (offer.offer_number ?? ''),
          bold: true,
          fontSize: 8.5,
          color: pdfDocumentColors.green,
          margin: [0, 15, 0, 0],
        },
        ...(offer.company_logo_data_url
          ? [{ image: offer.company_logo_data_url, fit: [92, 48], alignment: 'right' } as Content]
          : []),
      ],
      columnGap: 8,
      margin: [0, 0, 0, 28],
    };
  }

  private intro(offer: OfferDocumentData['offer']): Content {
    const workAddress = separateWorkAddress(offer);
    const company = [
      { text: offer.company_name || 'Afsender', bold: true },
      {
        text: [offer.company_contact_name, offer.company_cvr ? 'CVR ' + offer.company_cvr : '']
          .filter(Boolean)
          .join(' · '),
      },
      ...[offer.company_address].filter(Boolean).map((text) => ({ text: text! })),
    ];
    const customer = [
      { text: 'Kunde', bold: true },
      { text: offer.customer_name || 'Kunde ikke angivet' },
      { text: offer.customer_address || 'Adresse ikke angivet' },
      ...[offer.customer_email, offer.customer_phone]
        .filter(Boolean)
        .map((text) => ({ text: text! })),
      ...(workAddress ? [{ text: 'Arbejdsadresse: ' + workAddress }] : []),
    ];
    return {
      columns: [
        {
          width: '*',
          stack: [
            {
              text: offer.project_title || 'Tilbud',
              fontSize: 24,
              bold: true,
              color: pdfDocumentColors.green,
              margin: [0, 0, 0, 7],
            },
            ...(offer.offer_description?.trim()
              ? [{ text: offer.offer_description, margin: [0, 0, 0, 10] } as Content]
              : []),
            ...(offer.project_description?.trim()
              ? ([
                  { text: 'OM OPGAVEN', style: 'label', headlineLevel: 1, margin: [0, 0, 0, 4] },
                  { text: offer.project_description },
                ] as Content[])
              : []),
          ],
        },
        {
          width: 152,
          fontSize: 7.5,
          color: pdfDocumentColors.muted,
          stack: [
            { stack: company, margin: [0, 0, 0, 9] },
            { stack: customer, margin: [0, 0, 0, 9] },
            { text: 'Projekt: ' + (offer.project_number || 'Ikke angivet') },
            { text: 'Dato: ' + this.formatDate(offer.finalized_at) },
            ...(offer.validity_days == null
              ? []
              : [{ text: 'Gyldigt i ' + offer.validity_days + ' dage' }]),
          ],
        },
      ],
      columnGap: 28,
      margin: [0, 0, 0, 27],
    };
  }

  private heading(number: string, title: string): Content {
    return {
      headlineLevel: 1,
      text: [
        { text: number + '    ', color: pdfDocumentColors.copper, fontSize: 10 },
        { text: title, color: pdfDocumentColors.green, fontSize: 15 },
      ],
      bold: true,
      margin: [0, 0, 0, 8],
    };
  }

  private lineItems(
    number: string,
    title: string,
    labels: string[],
    widths: (number | '*')[],
    rows: TableCell[][],
    subtotalLabel: string,
    subtotal: number,
    numericStart: number,
    keepRowsTogether: boolean,
  ): Content {
    return {
      stack: [
        {
          table: {
            headerRows: 2,
            dontBreakRows: keepRowsTogether,
            keepWithHeaderRows: keepRowsTogether ? 1 : 0,
            widths,
            body: [
              [{ colSpan: 4, stack: [this.heading(number, title)] }, {}, {}, {}],
              labels.map((text, index): TableCell => ({
                text,
                style: 'tableHeader',
                fillColor: pdfDocumentColors.sage,
                alignment: index >= numericStart ? 'right' : 'left',
              })),
              ...rows,
              [
                { text: subtotalLabel, colSpan: 3, fontSize: 8.5, color: pdfDocumentColors.muted },
                {},
                {},
                { ...this.number(this.formatMoney(subtotal)), bold: true, color: pdfDocumentColors.green },
              ],
            ],
          },
          layout: {
            hLineWidth: (i) => (i > 2 && i < rows.length + 3 ? 0.45 : 0),
            hLineColor: () => pdfDocumentColors.rule,
            vLineWidth: () => 0,
            paddingTop: (i) => (i === 0 ? 0 : 4),
            paddingBottom: (i) => (i === 0 ? 0 : 4),
            paddingLeft: () => 7,
            paddingRight: () => 7,
          },
        },
      ],
      margin: [0, 0, 0, 22],
    };
  }

  private isCompact(text: string | null): boolean {
    // Let unusually large cells flow across pages. PDFMake applies this setting to the whole table.
    return !text || (text.length <= 280 && text.split('\n').length <= 12);
  }

  private pricing(offer: OfferDocumentData['offer']): Content {
    const amounts: [string, number][] = [
      ['Arbejdsløn', offer.pricing_labor],
      ['Materialer', offer.pricing_materials],
      ['Subtotal ekskl. moms', offer.pricing_subtotal],
      [
        'Moms (' + this.formatQuantity(offer.pricing_vat_rate * 100) + ' %)',
        offer.pricing_vat_amount,
      ],
    ];
    return {
      unbreakable: true,
      table: {
        widths: ['*', 205],
        body: [
          [{ colSpan: 2, stack: [this.heading('03', 'Prisoversigt')] }, {}],
          ...amounts.map(([text, value]) => [{ text }, this.number(this.formatMoney(value))]),
          [
            { text: 'I ALT INKL. MOMS', style: 'label', margin: [0, 7, 0, 0] },
            {
              ...this.number(this.formatMoney(offer.pricing_total)),
              fontSize: 23,
              bold: true,
              color: pdfDocumentColors.green,
            },
          ],
        ],
      },
      layout: {
        fillColor: () => pdfDocumentColors.sage,
        hLineWidth: (i) => (i === 0 ? 1.5 : i === 5 ? 0.6 : 0),
        hLineColor: (i) => (i === 0 ? pdfDocumentColors.green : pdfDocumentColors.rule),
        vLineWidth: () => 0,
        paddingLeft: () => 14,
        paddingRight: () => 14,
        paddingTop: (i) => (i === 0 ? 8 : 4),
        paddingBottom: (i) => (i === 5 ? 8 : 4),
      },
      margin: [0, 0, 0, 23],
    };
  }

  private termsBlock(title: string, text: string): Content {
    return {
      stack: [{ text: title, style: 'label', headlineLevel: 1, margin: [0, 0, 0, 3] }, { text }],
      margin: [0, 0, 0, 9],
    };
  }

  private line(width: number, color: string, lineWidth = 0.5): Content {
    return {
      canvas: [{ type: 'line', x1: 0, y1: 0, x2: width, y2: 0, lineWidth, lineColor: color }],
    };
  }

  private number(text: string): { text: string; alignment: 'right' } {
    return { text, alignment: 'right' };
  }

  private validity(offer: OfferDocumentData['offer'], suffix: string): string {
    return offer.validity_days == null ? 'Ikke angivet' : offer.validity_days + suffix;
  }

  private formatMoney(value: number | null): string {
    if (value == null) return 'Ikke angivet';
    return (
      new Intl.NumberFormat('da-DK', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(
        value,
      ) + '\u00a0kr.'
    );
  }

  private formatQuantity(value: number | null): string {
    if (value == null) return 'Ikke angivet';
    return new Intl.NumberFormat('da-DK', { maximumFractionDigits: 2 }).format(value);
  }

  private formatDate(value: string | null): string {
    if (!value) return 'Ikke angivet';
    return new Intl.DateTimeFormat('da-DK', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }).format(new Date(value));
  }
}
