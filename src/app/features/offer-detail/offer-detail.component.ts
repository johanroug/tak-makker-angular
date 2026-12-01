import { PageLoading } from '../../shared/components/page-loading/page-loading.component';
import { Component, computed, inject, LOCALE_ID, OnInit, signal } from '@angular/core';
import { DecimalPipe, DatePipe, registerLocaleData } from '@angular/common';
import localeDa from '@angular/common/locales/da';
import { ActivatedRoute, Router } from '@angular/router';

import { OfferService } from '../../core/offers/offer.service';
import { OfferPdfService } from '../../core/offers/offer-pdf.service';
import { OFFER_STATUSES, OfferStatus, offerStatusLabel } from '../../core/offers/offer-status';

import { groupOfferWorkItems, separateWorkAddress, type OfferDocumentData } from '../../core/offers/offer-document';

registerLocaleData(localeDa);

@Component({
  selector: 'app-offer-detail',
  imports: [PageLoading, DecimalPipe, DatePipe],
  providers: [{ provide: LOCALE_ID, useValue: 'da-DK' }],
  templateUrl: './offer-detail.component.html',
  styleUrl: './offer-detail.component.scss',
})
export class OfferDetail implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly offerService = inject(OfferService);
  private readonly offerPdfService = inject(OfferPdfService);

  readonly data = signal<OfferDocumentData | null>(null);
  readonly workGroups = computed(() => groupOfferWorkItems(this.data()?.workItems ?? []));
  readonly workAddress = computed(() => {
    const offer = this.data()?.offer;
    return offer ? separateWorkAddress(offer) : null;
  });
  readonly isLoading = signal(true);
  readonly errorMessage = signal('');
  readonly isDownloadingPdf = signal(false);
  readonly pdfError = signal('');
  readonly statusOptions = OFFER_STATUSES;
  readonly statusLabel = offerStatusLabel;
  readonly isSavingStatus = signal(false);
  readonly statusError = signal('');
  readonly statusMessage = signal('');

  async changeStatus(select: HTMLSelectElement): Promise<void> {
    const value = select.value;
    await this.updateStatus(value);
    select.value = this.data()?.offer.status ?? '';
  }

  async updateStatus(value: string): Promise<void> {
    const data = this.data();
    if (!data || this.isSavingStatus() || value === data.offer.status ||
      !OFFER_STATUSES.some((option) => option.value === value)) {
      return;
    }

    this.isSavingStatus.set(true);
    this.statusError.set('');
    this.statusMessage.set('');
    try {
      const offer = await this.offerService.updateStatus(data.offer.id, data.offer.status, value as OfferStatus);
      this.data.set({ ...data, offer });
      this.statusMessage.set(`Status gemt: ${offerStatusLabel(offer.status)}.`);
    } catch (error) {
      this.statusError.set(error instanceof Error ? error.message : 'Kunne ikke gemme status.');
    } finally {
      this.isSavingStatus.set(false);
    }
  }

  ngOnInit(): void {
    const offerId = this.route.snapshot.paramMap.get('offerId');

    if (!offerId) {
      this.errorMessage.set('Tilbuddet blev ikke fundet.');
      this.isLoading.set(false);
      return;
    }

    void this.loadOffer(offerId);
  }

  retryOffer(): void {
    const offerId = this.route.snapshot.paramMap.get('offerId');
    if (offerId && !this.isLoading()) void this.loadOffer(offerId);
  }

  async loadOffer(offerId: string): Promise<void> {
    this.isLoading.set(true);
    this.errorMessage.set('');

    try {
      const data = await this.offerService.getOffer(offerId);
      this.data.set(data);
    } catch (error) {
      console.error('Could not load offer:', error);
      this.errorMessage.set('Kunne ikke hente tilbuddet.');
    } finally {
      this.isLoading.set(false);
    }
  }

  async downloadPdf(): Promise<void> {
    const data = this.data();

    if (!data || this.isDownloadingPdf()) {
      return;
    }

    this.isDownloadingPdf.set(true);
    this.pdfError.set('');

    try {
      await this.offerPdfService.download(data);
    } catch (error) {
      console.error('Could not generate PDF:', error);
      this.pdfError.set('Kunne ikke generere PDF-filen.');
    } finally {
      this.isDownloadingPdf.set(false);
    }
  }

  backToProject(): void {
    const offer = this.data()?.offer;

    if (!offer?.project_id) {
      void this.router.navigate(['/projects']);
      return;
    }

    void this.router.navigate(['/projects', offer.project_id]);
  }
}
