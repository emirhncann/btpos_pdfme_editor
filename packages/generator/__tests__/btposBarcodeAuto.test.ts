import type { Template } from '@pdfme/common';
import { barcodes, btposPlugins } from '@pdfme/schemas';
import generate from '../src/generate.js';
import { barcodeWarningsOf } from '../src/index.js';

const label = (type: string, width: number): Template => ({
  basePdf: { width: 50, height: 30, padding: [0, 0, 0, 0] },
  schemas: [
    [
      {
        name: 'product.barcode',
        type,
        content: '',
        position: { x: 2, y: 2 },
        width,
        height: 10,
        backgroundColor: '#ffffff',
        barColor: '#000000',
        includetext: true,
        barcodeSymbology: 'auto',
      },
    ],
  ],
});

describe('otomatik barkod uyarıları', () => {
  test('uzun Code128 generate sonucuna warnings yazar', async () => {
    const collectWarnings: string[] = [];
    const value = 'ABC-12345-XYZ-ABC-12345-XYZ';
    const pdf = await generate({
      template: label('btposBarcodeAuto', 20),
      inputs: [{ 'product.barcode': value }],
      plugins: btposPlugins,
      options: { collectWarnings },
    });

    expect(pdf.length).toBeGreaterThan(1000);
    expect(barcodeWarningsOf(pdf)).toEqual([
      `Barkod '${value}' bu etikete sığmıyor, okunmayabilir.`,
    ]);
    expect(collectWarnings).toEqual(barcodeWarningsOf(pdf));
  });

  test('boş QR ve boş otomatik barkod hata fırlatmadan çizilmez', async () => {
    const qr = await generate({
      template: {
        basePdf: { width: 50, height: 30, padding: [0, 0, 0, 0] },
        schemas: [[{
          name: 'sales.pavo_link',
          type: 'qrcode',
          content: '',
          position: { x: 2, y: 2 },
          width: 25,
          height: 25,
          backgroundColor: '#ffffff',
          barColor: '#000000',
        }]],
      },
      inputs: [{ 'sales.pavo_link': '' }],
      plugins: btposPlugins,
    });
    const barcode = await generate({
      template: label('btposBarcodeAuto', 30),
      inputs: [{ 'product.barcode': '' }],
      plugins: btposPlugins,
    });
    expect(qr.length).toBeGreaterThan(100);
    expect(barcode.length).toBeGreaterThan(100);
  });

  test('eski ean13 alanında harfli kod Code128 olarak çizilir', async () => {
    const empty = await generate({
      template: label('ean13', 30),
      inputs: [{ 'product.barcode': '' }],
      plugins: { ean13: barcodes.ean13 },
    });
    const coded = await generate({
      template: label('ean13', 30),
      inputs: [{ 'product.barcode': 'P00008' }],
      plugins: { ean13: barcodes.ean13 },
    });
    expect(coded.length).toBeGreaterThan(empty.length + 200);
    expect(barcodeWarningsOf(coded)).toEqual([]);
  });
});
