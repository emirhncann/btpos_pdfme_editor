import type { Schema } from '@pdfme/common';

export type ProductColumnAlign = 'left' | 'right' | 'center';

export type ProductColumn = {
  key: string;
  label: string;
  widthPct: number;
  align: ProductColumnAlign;
  visible: boolean;
};

export type ProductListSchema = Schema & {
  type: 'product-list';
  columns?: ProductColumn[];
  fontSize?: number;
  showHead?: boolean;
};

export const DEFAULT_PRODUCT_COLUMNS: ProductColumn[] = [
  { key: 'name', label: 'Ürün', widthPct: 44, align: 'left', visible: true },
  { key: 'qty', label: 'Adet', widthPct: 12, align: 'right', visible: true },
  { key: 'price', label: 'Fiyat', widthPct: 14, align: 'right', visible: true },
  { key: 'discount', label: 'İsk%', widthPct: 10, align: 'right', visible: true },
  { key: 'total', label: 'Tutar', widthPct: 14, align: 'right', visible: true },
  { key: 'vat_rate', label: 'KDV%', widthPct: 10, align: 'right', visible: false },
  { key: 'unit', label: 'Birim', widthPct: 10, align: 'left', visible: false },
];

/**
 * product-list şemasını tablo çizimi ve dinamik yükseklik hesabının
 * aynı ölçüleri kullanması için table şemasına çevirir.
 */
export const toTableCompatible = (schema: ProductListSchema, value: string) => {
  const cols = schema.columns ?? DEFAULT_PRODUCT_COLUMNS;
  const visibleCols = cols.filter((c) => c.visible);
  const totalW = visibleCols.reduce((s, c) => s + c.widthPct, 0) || 100;

  let filteredContent: string;
  try {
    const rows = JSON.parse(value || '[]') as string[][];
    const visibleIndices = cols
      .map((c, i) => ({ c, i }))
      .filter(({ c }) => c.visible)
      .map(({ i }) => i);
    filteredContent = JSON.stringify(rows.map((row) => visibleIndices.map((i) => row[i] ?? '')));
  } catch {
    filteredContent = '[]';
  }

  const fontSize = schema.fontSize ?? 8;

  const tableSchema: Schema = {
    ...schema,
    type: 'table',
    content: filteredContent,
    head: visibleCols.map((c) => c.label),
    headWidthPercentages: visibleCols.map((c) => (c.widthPct / totalW) * 100),
    showHead: schema.showHead ?? true,
    repeatHead: false,
    tableStyles: { borderColor: '#000000', borderWidth: 0 },
    headStyles: {
      fontName: '',
      fontSize,
      characterSpacing: 0,
      alignment: 'left',
      verticalAlignment: 'middle',
      lineHeight: 1,
      fontColor: '#000000',
      backgroundColor: '',
      borderColor: '#000000',
      borderWidth: { top: 0.3, right: 0, bottom: 0.3, left: 0 },
      padding: { top: 2, right: 1, bottom: 2, left: 1 },
    },
    bodyStyles: {
      fontName: '',
      fontSize,
      characterSpacing: 0,
      alignment: 'left',
      verticalAlignment: 'middle',
      lineHeight: 1,
      fontColor: '#000000',
      backgroundColor: '',
      borderColor: '#000000',
      borderWidth: { top: 0, right: 0, bottom: 0, left: 0 },
      padding: { top: 1, right: 1, bottom: 1, left: 1 },
      alternateBackgroundColor: '',
    },
    columnStyles: {
      alignment: Object.fromEntries(
        visibleCols
          .map((c, i) => [String(i), c.align] as [string, string])
          .filter(([, a]) => a !== 'left'),
      ),
    },
  };

  return { tableSchema, filteredContent };
};
