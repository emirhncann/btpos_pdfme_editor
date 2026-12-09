import { describe, expect, test } from 'vitest';
import {
  listSourceOfField,
  sampleListContent,
  sampleRowsForList,
} from '../src/btposListSources.js';

describe('listSourceOfField', () => {
  test('KDV ve ödeme öneklerini büyük/küçük harf duyarsız tanır', () => {
    expect(listSourceOfField('vat_groups')).toBe('vat_groups');
    expect(listSourceOfField('VAT_GROUPS_2')).toBe('vat_groups');
    expect(listSourceOfField('kdv_grup')).toBe('vat_groups');
    expect(listSourceOfField('payment_list_1')).toBe('payment_list');
    expect(listSourceOfField('odeme_list')).toBe('payment_list');
    expect(listSourceOfField('urunler')).toBe('sale_items');
    expect(listSourceOfField('sale_items')).toBe('sale_items');
    expect(listSourceOfField(undefined)).toBe('sale_items');
    expect(listSourceOfField('  ')).toBe('sale_items');
  });

  test('örnek satırlar kaynağa göre değişir', () => {
    expect(sampleRowsForList('vat_groups')[0]).toEqual(['%1', '50,00', '0,50', '50,50']);
    expect(sampleRowsForList('payment_list')[1]).toEqual(['Kart', '200,00', 'Ziraat']);
    expect(JSON.parse(sampleListContent('payment_list_1'))).toHaveLength(4);
    expect(JSON.parse(sampleListContent('urunler'))[0][0]).toBe('Elma');
  });
});
