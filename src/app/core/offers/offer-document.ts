import type { OfferService } from './offer.service';

export type OfferDocumentData = Awaited<ReturnType<OfferService['getOffer']>>;

export function separateWorkAddress(offer: OfferDocumentData['offer']): string | null {
  const address = offer.project_work_address?.trim();
  const normalize = (value: string) =>
    value
      .replace(/[,\s]+/g, ' ')
      .trim()
      .toLocaleLowerCase('da-DK');
  return address && normalize(address) !== normalize(offer.customer_address ?? '') ? address : null;
}

export function groupOfferWorkItems(workItems: OfferDocumentData['workItems']) {
  const groups = new Map<string, { trade: string; items: OfferDocumentData['workItems'] }>();
  for (const item of workItems) {
    const trade = item.trade?.trim() || 'Øvrigt arbejde';
    const key = trade.toLocaleLowerCase('da-DK');
    const group = groups.get(key) ?? { trade, items: [] };
    group.items.push(item);
    groups.set(key, group);
  }
  return [...groups.values()];
}
