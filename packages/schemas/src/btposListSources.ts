/**
 * Tablo / ürün listesi alanının adı hangi listeyi bastırır.
 * Kasa (`listSourceOfField`) ile aynı önek kuralı.
 */
export const LIST_SOURCES = ['vat_groups', 'payment_list', 'sale_items'] as const;
export type ListSource = (typeof LIST_SOURCES)[number];

export function listSourceOfField(fieldName: string | undefined): ListSource {
  const n = String(fieldName ?? '').trim().toLowerCase();
  if (n.startsWith('vat_groups') || n.startsWith('kdv_grup')) return 'vat_groups';
  if (n.startsWith('payment_list') || n.startsWith('odeme_list')) return 'payment_list';
  return 'sale_items';
}

export const LIST_SOURCE_LABEL: Record<ListSource, string> = {
  vat_groups: 'KDV grupları',
  payment_list: 'Ödeme yöntemleri',
  sale_items: 'Ürünler',
};

export const VAT_GROUP_COLUMNS = ['KDV %', 'Matrah', 'KDV', 'Toplam'] as const;
export const PAYMENT_LIST_COLUMNS = ['Ödeme', 'Tutar', 'Banka'] as const;

/** KDV %, matrah, KDV tutarı, KDV dahil toplam. */
export const VAT_GROUP_SAMPLE: string[][] = [
  ['%1', '50,00', '0,50', '50,50'],
  ['%10', '100,00', '10,00', '110,00'],
  ['%20', '250,00', '50,00', '300,00'],
];

/** Ödeme adı, tutar, banka. */
export const PAYMENT_LIST_SAMPLE: string[][] = [
  ['Nakit', '100,00', ''],
  ['Kart', '200,00', 'Ziraat'],
  ['Multinet', '60,00', ''],
  ['Açık Hesap', '150,00', ''],
];

/** product-list varsayılan satırları: ad, adet, fiyat, isk%, tutar, KDV%, birim. */
export const SALE_ITEM_SAMPLE: string[][] = [
  ['Elma', '2', '5.00', '0', '10.00', '1', 'Adet'],
  ['Ekmek', '1', '15.00', '0', '15.00', '10', 'Adet'],
  ['Su (1.5L)', '3', '10.00', '0', '30.00', '20', 'Adet'],
];

export function sampleRowsForList(source: ListSource): string[][] {
  if (source === 'vat_groups') return VAT_GROUP_SAMPLE;
  if (source === 'payment_list') return PAYMENT_LIST_SAMPLE;
  return SALE_ITEM_SAMPLE;
}

export function sampleListContent(fieldName: string | undefined): string {
  return JSON.stringify(sampleRowsForList(listSourceOfField(fieldName)));
}
