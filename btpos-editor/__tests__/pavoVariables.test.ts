import { describe, expect, it } from 'vitest';
import { BTPOS_VARIABLES } from '../src/btposVariables';
import { buildSampleData } from '../src/lib/sampleData';

describe('Pavo değişkenleri', () => {
  const group = BTPOS_VARIABLES.find((g) => g.table === 'sales_pavo');

  it('dört Pavo anahtarı ve QR ipucu listede', () => {
    expect(group?.label).toBe('Satış — Pavo');
    const keys = group?.variables.map((v) => v.key);
    expect(keys).toEqual([
      'sales.pavo_link',
      'sales.pavo_sale_number',
      'sales.pavo_invoice_no',
      'sales.pavo_document_type',
    ]);
    const link = group?.variables.find((v) => v.key === 'sales.pavo_link');
    expect(link?.example).toBe('https://pdemo.overtech.com.tr/Fmbv6jHhqA');
    expect(link?.hint).toBe('QR alanı ekleyin ve alanın adını sales.pavo_link yapın.');
    expect(link?.qrShortcut).toBe(true);
  });

  it('örnek veri QR alanının adına göre linki verir', () => {
    const sample = buildSampleData({});
    expect(sample.sales?.pavo_link).toBe('https://pdemo.overtech.com.tr/Fmbv6jHhqA');
    expect(sample.sales?.pavo_sale_number).toBe('Fmbv6jHhqA');
  });
});
