import { describe, expect, test, vi } from 'vitest';
import {
  barcodeFitWarning,
  gtinCheckOk,
  logUnencodableBarcode,
  narrowBarcodeWarning,
  pickSymbology,
  resolveSymbology,
} from '../src/btposBarcodeAuto.js';

const withCheck = (body: string) => {
  const digits = body.split('').map(Number);
  const sum = [...digits].reverse().reduce((s, n, i) => s + n * (i % 2 === 0 ? 3 : 1), 0);
  return `${body}${(10 - (sum % 10)) % 10}`;
};

describe('pickSymbology', () => {
  test('geçerli GTIN türlerini seçer', () => {
    expect(pickSymbology('8690526085159')).toEqual({ bcid: 'ean13', text: '8690526085159' });
    expect(pickSymbology('96385074')).toEqual({ bcid: 'ean8', text: '96385074' });
    expect(pickSymbology('036000291452')).toEqual({ bcid: 'upca', text: '036000291452' });
    expect(gtinCheckOk('8690526085159')).toBe(true);
    expect(gtinCheckOk('96385074')).toBe(true);
    expect(gtinCheckOk('036000291452')).toBe(true);
  });

  test('check hanesi hatalı, harfli ve 14 haneli değer Code128 olur', () => {
    expect(pickSymbology('8690526085150').bcid).toBe('code128');
    expect(pickSymbology('P00008')).toEqual({ bcid: 'code128', text: 'P00008' });
    expect(pickSymbology('12345678901234').bcid).toBe('code128');
  });

  test('27/28/29 ile başlayan geçerli 13 hane EAN-13 kalır', () => {
    for (const prefix of ['27', '28', '29']) {
      const code = withCheck(`${prefix}1234500500`);
      expect(code).toHaveLength(13);
      expect(pickSymbology(code)).toEqual({ bcid: 'ean13', text: code });
    }
  });

  test('boş değer çizilmez, Türkçe karakter Code128 olmaz', () => {
    expect(resolveSymbology('   ')).toBeNull();
    expect(resolveSymbology('çiğköfte')).toBeNull();
    expect(resolveSymbology('P00008', 'code128')).toEqual({ bcid: 'code128', text: 'P00008' });
  });

  test('zorlanan tür değere uymazsa otomatik seçime düşer', () => {
    expect(resolveSymbology('P00008', 'ean13')).toEqual({ bcid: 'code128', text: 'P00008' });
    expect(resolveSymbology('8690526085159', 'code128')).toEqual({
      bcid: 'code128',
      text: '8690526085159',
    });
  });

  test('uzun Code128 dar alanda uyarı verir, kısa kod vermez', async () => {
    const long = await narrowBarcodeWarning('code128', 'A'.repeat(40), 30);
    expect(long).toBe(barcodeFitWarning('A'.repeat(40)));
    const short = await narrowBarcodeWarning('code128', 'P00008', 40);
    expect(short).toBeNull();
  });

  test('Türkçe karakter loglanır ve çizilmez', () => {
    const spy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(resolveSymbology('şeker')).toBeNull();
    logUnencodableBarcode('şeker');
    expect(spy).toHaveBeenCalled();
    spy.mockRestore();
  });
});
