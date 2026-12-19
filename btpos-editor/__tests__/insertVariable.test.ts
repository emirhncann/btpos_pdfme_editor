import { describe, expect, test } from 'vitest';
import { insertVariable, type BtposVariable } from '../src/insertVariable';

const plugins = {
  Metin: {
    propPanel: {
      defaultSchema: {
        type: 'text',
        name: '',
        content: 'Type Something...',
        position: { x: 0, y: 0 },
        width: 45,
        height: 10,
        fontSize: 13,
      },
    },
  },
  'Barkod (otomatik)': {
    propPanel: {
      defaultSchema: {
        type: 'btposBarcodeAuto',
        name: 'product.barcode',
        content: '8690000000012',
        position: { x: 0, y: 0 },
        width: 40,
        height: 16,
      },
    },
  },
  'QR Kod': {
    propPanel: {
      defaultSchema: {
        type: 'qrcode',
        name: '',
        content: 'https://pdfme.com/',
        position: { x: 0, y: 0 },
        width: 30,
        height: 30,
      },
    },
  },
  'EAN-13': {
    propPanel: {
      defaultSchema: {
        type: 'ean13',
        name: '',
        position: { x: 0, y: 0 },
        width: 40,
        height: 20,
      },
    },
  },
  'Ürün Listesi': {
    propPanel: {
      defaultSchema: {
        type: 'product-list',
        name: 'sale_items',
        position: { x: 0, y: 0 },
        width: 80,
        height: 24,
      },
    },
  },
  Tablo: {
    propPanel: {
      defaultSchema: {
        type: 'table',
        name: '',
        position: { x: 0, y: 0 },
        width: 150,
        height: 20,
        head: ['Name'],
      },
    },
  },
};

const blank = (extra: Record<string, unknown> = {}) => ({
  basePdf: { width: 80, height: 120, padding: [2, 4, 3, 5] },
  schemas: [
    [
      {
        name: 'mevcut',
        type: 'text',
        position: { x: 5, y: 10 },
        width: 20,
        height: 8,
      },
    ],
  ],
  ...extra,
});

const textVar = (key: string): BtposVariable => ({
  key,
  label: key,
  kind: 'text',
  example: 'örnek',
});

describe('insertVariable', () => {
  test('metni sol kenara, en alttaki öğenin 1 mm altına koyar', () => {
    const { template, name } = insertVariable(blank(), textVar('sales.receipt_no'), plugins);
    const added = template.schemas[0][1];
    expect(name).toBe('sales_receipt_no');
    expect(added).toMatchObject({
      type: 'text',
      name: 'sales_receipt_no',
      content: '{sales.receipt_no}',
      readOnly: true,
      position: { x: 5, y: 19 },
      width: 60,
      height: 6,
      fontSize: 9,
      fontName: 'Roboto',
      alignment: 'left',
      verticalAlignment: 'middle',
    });
  });

  test('boş PDF arka planında A4 kenar boşluğundan başlar', () => {
    const { template } = insertVariable(
      { basePdf: 'base64-pdf', schemas: [[]] },
      textVar('product.name'),
      plugins,
    );
    expect(template.schemas[0][0].position).toEqual({ x: 10, y: 10 });
    expect(template.schemas[0][0].name).toBe('product_name');
  });

  test('aynı değişken ikinci ve üçüncü eklemede _2 ve _3 alır', () => {
    const first = insertVariable(blank(), textVar('sales.receipt_no'), plugins);
    const second = insertVariable(first.template, textVar('sales.receipt_no'), plugins);
    const third = insertVariable(second.template, textVar('sales.receipt_no'), plugins);
    expect(first.name).toBe('sales_receipt_no');
    expect(second.name).toBe('sales_receipt_no_2');
    expect(third.name).toBe('sales_receipt_no_3');
    expect(second.template.schemas[0][2].position.y).toBe(19 + 6 + 1);
    expect(third.template.schemas[0][3].position.y).toBe(19 + 6 + 1 + 6 + 1);
  });

  test('sayfa doluysa öğe sayfanın dışına taşmaz', () => {
    const source = {
      basePdf: { width: 80, height: 30, padding: [0, 0, 0, 0] },
      schemas: [[{ name: 'dolu', type: 'text', position: { x: 0, y: 20 }, width: 10, height: 8 }]],
    };
    const { template } = insertVariable(source, textVar('sales.total_amount'), plugins);
    const added = template.schemas[0][1];
    expect(added.position).toEqual({ x: 0, y: 24 });
    expect(added.position.y + added.height).toBeLessThanOrEqual(30);
  });

  test('KDV tablosunun başlıkları KDV % / Matrah / KDV / Toplam olur', () => {
    const variable: BtposVariable = {
      key: 'vat_groups',
      label: 'KDV grupları (matrah)',
      kind: 'table',
      columns: ['KDV %', 'Matrah', 'KDV', 'Toplam'],
      sample: [
        ['%1', '50,00', '0,50', '50,50'],
        ['%10', '100,00', '10,00', '110,00'],
        ['%20', '250,00', '50,00', '300,00'],
      ],
    };
    const { template, name } = insertVariable(blank(), variable, plugins);
    const added = template.schemas[0][1] as typeof template.schemas[0][1] & {
      head: string[];
      headWidthPercentages: number[];
      content: string;
    };
    expect(name).toBe('vat_groups');
    expect(added.type).toBe('table');
    expect(added.head).toEqual(['KDV %', 'Matrah', 'KDV', 'Toplam']);
    expect(added.headWidthPercentages).toEqual([25, 25, 25, 25]);
    expect(JSON.parse(added.content)).toEqual(variable.sample);
    expect(added.width).toBe(71);
    expect(added.height).toBe(18);
  });

  test('ödeme listesinin adı payment_list olur ve çakışınca artar', () => {
    const variable: BtposVariable = {
      key: 'payment_list',
      label: 'Ödeme yöntemleri',
      kind: 'table',
      columns: ['Ödeme', 'Tutar', 'Banka'],
      sample: [
        ['Nakit', '100,00', ''],
        ['Kart', '200,00', 'Ziraat'],
      ],
    };
    const first = insertVariable(blank(), variable, plugins);
    const second = insertVariable(first.template, variable, plugins);
    const added = first.template.schemas[0][1] as typeof first.template.schemas[0][1] & { head: string[] };
    expect(first.name).toBe('payment_list');
    expect(second.name).toBe('payment_list_2');
    expect(added.head).toEqual(['Ödeme', 'Tutar', 'Banka']);
  });

  test('ödeme tablosunun başlıkları Ödeme / Tutar olur', () => {
    const variable: BtposVariable = {
      key: 'sale_payments_table',
      label: 'Ödemeler',
      kind: 'table',
      example: '[["Nakit","50.00"],["Kart","54.68"]]',
    };
    const { template } = insertVariable(blank(), variable, plugins);
    const added = template.schemas[0][1] as typeof template.schemas[0][1] & {
      head: string[];
      headWidthPercentages: number[];
    };
    expect(added.name).toBe('sale_payments_table');
    expect(added.head).toEqual(['Ödeme', 'Tutar']);
    expect(added.headWidthPercentages).toEqual([50, 50]);
    expect(added.height).toBe(14);
  });

  test('product.barcode öğesinin adı değişken anahtarı ve tipi otomatik barkod olur', () => {
    const variable: BtposVariable = {
      key: 'product.barcode',
      label: 'Barkod',
      kind: 'text',
      example: '8690000000012',
    };
    const { template, name } = insertVariable(blank(), variable, plugins);
    const added = template.schemas[0][1] as typeof template.schemas[0][1] & { content: string };
    expect(name).toBe('product.barcode');
    expect(added.type).toBe('btposBarcodeAuto');
    expect(added.content).toBe('8690000000012');
    expect(added.width).toBe(40);
    expect(added.position.x).toBe(5);
  });

  test('QR kısayolu 25 mm kare ve adı sales.pavo_link olan alan ekler', () => {
    const { template, name } = insertVariable(
      blank(),
      {
        key: 'sales.pavo_link',
        label: 'Pavo',
        kind: 'text',
        example: 'https://pdemo.overtech.com.tr/Fmbv6jHhqA',
        insertAs: 'qr',
      },
      plugins,
    );
    const added = template.schemas[0][1] as typeof template.schemas[0][1] & { content: string };
    expect(name).toBe('sales.pavo_link');
    expect(added.type).toBe('qrcode');
    expect(added.width).toBe(25);
    expect(added.height).toBe(25);
    expect(added.content).toBe('https://pdemo.overtech.com.tr/Fmbv6jHhqA');
  });

  test('orijinal şablonu değiştirmez', () => {
    const source = blank({ pdfmeVersion: '6.2.4' });
    const before = JSON.stringify(source);
    const schemas = source.schemas;
    const { template } = insertVariable(source, textVar('customers.name'), plugins);
    expect(JSON.stringify(source)).toBe(before);
    expect(source.schemas).toBe(schemas);
    expect(source.schemas[0]).toHaveLength(1);
    expect(template).not.toBe(source);
    expect(template.schemas[0]).toHaveLength(2);
    expect(template.pdfmeVersion).toBe('6.2.4');
  });

  test('sale_items ürün listesini içerik genişliğinde ekler', () => {
    const variable: BtposVariable = {
      key: 'sale_items',
      label: 'Ürünler',
      kind: 'table',
      example: '[["Elma","2"],...]',
    };
    const { template, name } = insertVariable(blank(), variable, plugins, 0);
    const added = template.schemas[0][1];
    expect(name).toBe('sale_items');
    expect(added.type).toBe('product-list');
    expect(added.width).toBe(71);
    expect(added.height).toBe(24);
    expect(added.position).toEqual({ x: 5, y: 19 });
  });
});
