import {
  PAYMENT_LIST_COLUMNS,
  PAYMENT_LIST_SAMPLE,
  VAT_GROUP_COLUMNS,
  VAT_GROUP_SAMPLE,
} from '@pdfme/schemas';

/**
 * Metin yer tutucuları pdfme ifadesi olarak çözülür.
 * `{sales.receipt_no}` için girdi `{ sales: { receipt_no: "000123" } }` olmalıdır.
 * Düz anahtar `"sales.receipt_no"` çözülmez.
 */
export type VariableKind = 'text' | 'table';

export type VariableEntry = {
  key: string;
  label: string;
  kind: VariableKind;
  example?: string;
  columns?: readonly string[];
  hint?: string;
  sample?: string[][];
  /** Panelde "QR olarak ekle" kısayolu. */
  qrShortcut?: boolean;
};

export type VariableGroup = {
  table: string;
  label: string;
  variables: VariableEntry[];
};

const PAYMENT_LINES_HINT =
  'Ad solda, tutar sağda görünsün isterseniz iki metin alanını aynı hizada yan yana koyun. Alanları tek satır yüksekliğinde bırakın; kasa satır sayısına göre uzatır ve alttaki öğeleri kaydırır.';

export const BTPOS_VARIABLES: VariableGroup[] = [
  {
    table: 'sales',
    label: 'Satış — Genel',
    variables: [
      { key: 'sales.receipt_no',       label: 'Fiş No',              kind: 'text', example: '000123' },
      { key: 'sales.created_at',       label: 'Tarih / Saat',        kind: 'text', example: '04.06.2026 14:30' },
      { key: 'sales.payment_type',     label: 'Ödeme Tipi',          kind: 'text', example: 'Nakit' },
      { key: 'sales.cashier_name',     label: 'Kasiyer Adı',         kind: 'text', example: 'Ali Veli' },
      { key: 'sales.customer_name',    label: 'Müşteri Adı',         kind: 'text', example: 'Ahmet Yılmaz' },
      { key: 'sales.customer_code',    label: 'Müşteri Kodu',        kind: 'text', example: 'C001' },
    ],
  },
  {
    table: 'sales_pavo',
    label: 'Satış — Pavo',
    variables: [
      {
        key: 'sales.pavo_link',
        label: 'Pavo satış sorgulama linki (QR için)',
        kind: 'text',
        example: 'https://pdemo.overtech.com.tr/Fmbv6jHhqA',
        hint: 'QR alanı ekleyin ve alanın adını sales.pavo_link yapın.',
        qrShortcut: true,
      },
      { key: 'sales.pavo_sale_number', label: 'Pavo satış no', kind: 'text', example: 'Fmbv6jHhqA' },
      { key: 'sales.pavo_invoice_no', label: 'e-Arşiv / e-Fatura no', kind: 'text', example: 'UXI2026000000870' },
      { key: 'sales.pavo_document_type', label: 'Belge türü', kind: 'text', example: 'E-Arşiv' },
    ],
  },
  {
    table: 'sales_amounts',
    label: 'Satış — Tutarlar',
    variables: [
      { key: 'sales.subtotal',         label: 'Ara Toplam (KDV hariç)', kind: 'text', example: '93.64' },
      { key: 'sales.vat_amount',       label: 'Toplam KDV',           kind: 'text', example: '16.86' },
      { key: 'sales.total_amount',     label: 'Genel Toplam',         kind: 'text', example: '110.50' },
      { key: 'sales.discount_rate',    label: 'İskonto Oranı (%)',    kind: 'text', example: '5' },
      { key: 'sales.discount_amount',  label: 'İskonto Tutarı',       kind: 'text', example: '5.82' },
      { key: 'sales.net_amount',       label: 'Net Ödenecek',         kind: 'text', example: '104.68' },
      { key: 'sales.cash_amount',      label: 'Nakit',                kind: 'text', example: '104.68' },
      { key: 'sales.card_amount',      label: 'Kart',                 kind: 'text', example: '0.00' },
    ],
  },
  {
    table: 'sale_items',
    label: 'Ürün Listesi (Tablo)',
    variables: [
      {
        key: 'sale_items',
        label: 'Ürünler — 2D JSON dizisi',
        kind: 'table',
        example: '[["Elma","2","5.00","0","10.00","1","Adet"],...]',
      },
    ],
  },
  {
    table: 'vat_groups',
    label: 'KDV Grupları (Tablo)',
    variables: [
      {
        key: 'vat_groups',
        label: 'KDV grupları (matrah)',
        kind: 'table',
        columns: VAT_GROUP_COLUMNS,
        hint: 'Tablo alanının adı "vat_groups" ile başlamalı.',
        sample: VAT_GROUP_SAMPLE,
        example: JSON.stringify(VAT_GROUP_SAMPLE),
      },
    ],
  },
  {
    table: 'sale_vat',
    label: 'KDV kırılımı',
    variables: [
      { key: 'sale_vat.base_20', label: '%20 grubu matrah', kind: 'text', example: '250,00' },
      { key: 'sale_vat.rate_20', label: '%20 grubu KDV', kind: 'text', example: '50,00' },
      { key: 'sale_vat.total', label: 'Toplam KDV', kind: 'text', example: '60,50' },
      { key: 'sale_vat.total_20', label: '%20 grubu toplam (KDV dahil)', kind: 'text', example: '300,00' },
      { key: 'sale_vat.total_10', label: '%10 grubu toplam', kind: 'text', example: '110,00' },
      { key: 'sale_vat.total_1', label: '%1 grubu toplam', kind: 'text', example: '50,50' },
      { key: 'sale_vat.total_0', label: '%0 grubu toplam', kind: 'text', example: '100,00' },
      { key: 'sale_vat.base_total', label: 'Toplam matrah', kind: 'text', example: '400,00' },
    ],
  },
  {
    table: 'sale_payments',
    label: 'Ödemeler (Tablo)',
    variables: [
      {
        key: 'payment_list',
        label: 'Ödeme yöntemleri',
        kind: 'table',
        columns: PAYMENT_LIST_COLUMNS,
        hint: 'Tablo alanının adı "payment_list" ile başlamalı.',
        sample: PAYMENT_LIST_SAMPLE,
        example: JSON.stringify(PAYMENT_LIST_SAMPLE),
      },
      {
        key: 'sale_payments_table',
        label: 'Ödeme yöntemleri listesi',
        kind: 'table',
        example: '[["Nakit","50.00"],["Kart","54.68"]]',
      },
      { key: 'sale_payments.method',        label: 'Ödeme Yöntemi (tek)', kind: 'text', example: 'Kredi Kartı' },
      { key: 'sale_payments.amount',        label: 'Ödeme Tutarı (tek)',  kind: 'text', example: '104.68' },
      { key: 'sale_payments.acquirer_name', label: 'Banka Adı',           kind: 'text', example: 'Akbank' },
      { key: 'sale_payments.cash_amount',   label: 'Nakit (satış kaydı)', kind: 'text', example: '100,00' },
      { key: 'sale_payments.card_amount',   label: 'Kart (satış kaydı)',  kind: 'text', example: '200,00' },
      { key: 'sale_payments.cash_total',    label: 'Nakit toplamı',       kind: 'text', example: '100,00' },
      { key: 'sale_payments.card_total',    label: 'Kart toplamı',        kind: 'text', example: '200,00' },
      { key: 'sale_payments.other_amount',  label: 'Diğer ödemeler (yemek kartı vb.)', kind: 'text', example: '60,00' },
      { key: 'sale_payments.open_account_amount', label: 'Açık hesap',    kind: 'text', example: '150,00' },
      { key: 'sale_payments.payment_count', label: 'Ödeme satırı sayısı', kind: 'text', example: '4' },
      {
        key: 'sale_payments.list',
        label: 'Ödemeler (alt alta)',
        kind: 'text',
        example: 'Nakit: 100,00\nKart (Ziraat): 200,00\nAçık Hesap: 150,00',
        hint: PAYMENT_LINES_HINT,
      },
      {
        key: 'sale_payments.list_names',
        label: 'Ödeme adları (alt alta)',
        kind: 'text',
        example: 'Nakit\nKart (Ziraat)\nAçık Hesap',
        hint: PAYMENT_LINES_HINT,
      },
      {
        key: 'sale_payments.list_amounts',
        label: 'Ödeme tutarları (alt alta)',
        kind: 'text',
        example: '100,00\n200,00\n150,00',
        hint: PAYMENT_LINES_HINT,
      },
    ],
  },
  {
    table: 'customers',
    label: 'Müşteri',
    variables: [
      { key: 'customers.name',        label: 'Ad Soyad',     kind: 'text', example: 'Ahmet Yılmaz' },
      { key: 'customers.phone',       label: 'Telefon',      kind: 'text', example: '0532 000 00 00' },
      { key: 'customers.tax_no',      label: 'Vergi No',     kind: 'text', example: '1234567890' },
      { key: 'customers.address',     label: 'Adres',        kind: 'text', example: 'Atatürk Cad. No:1' },
      { key: 'customers.city',        label: 'Şehir',        kind: 'text', example: 'İstanbul' },
      { key: 'customers.district',    label: 'İlçe',         kind: 'text', example: 'Kadıköy' },
      { key: 'customers.email',       label: 'E-Posta',      kind: 'text', example: 'ahmet@mail.com' },
      { key: 'customers.balance',     label: 'Bakiye',       kind: 'text', example: '-50.00' },
    ],
  },
  {
    table: 'customer',
    label: 'Cari',
    // Yön kasa basımında yazılır: pozitif Borç, negatif Alacak (mutlak tutar), 0 → "0,00 ₺".
    // balance eski şablonlar içindir ve balance_after ile aynı değeri taşır.
    // balance_note merkezden gelince boş, gelmezse uyarı metnidir.
    variables: [
      { key: 'customer.balance_before',      label: 'Satıştan önceki bakiye',     kind: 'text', example: '1.250,00 ₺' },
      { key: 'customer.balance_after',       label: 'Satıştan sonraki bakiye',    kind: 'text', example: '1.510,00 ₺' },
      { key: 'customer.balance_before_text', label: 'Önceki bakiye + yön',        kind: 'text', example: '1.250,00 ₺ Borç' },
      { key: 'customer.balance_after_text',  label: 'Sonraki bakiye + yön',       kind: 'text', example: '1.510,00 ₺ Borç' },
      { key: 'customer.balance_at',          label: 'Bakiyenin ait olduğu an',    kind: 'text', example: '13.10.2026 16:25' },
      { key: 'customer.balance_note',        label: 'Bakiye uyarısı',             kind: 'text', example: '(kasa kaydı, güncel olmayabilir)' },
      { key: 'customer.balance',             label: 'Bakiye (sonraki ile aynı)',  kind: 'text', example: '1.510,00 ₺' },
    ],
  },
  {
    table: 'cashiers',
    label: 'Kasiyer',
    variables: [
      { key: 'cashiers.full_name',     label: 'Ad Soyad',      kind: 'text', example: 'Ali Veli' },
      { key: 'cashiers.cashier_code',  label: 'Kasiyer Kodu',  kind: 'text', example: 'K01' },
    ],
  },
  {
    table: 'activation',
    label: 'Terminal',
    variables: [
      { key: 'activation.terminal_id', label: 'Terminal ID', kind: 'text', example: 'T001' },
      { key: 'activation.company_id',  label: 'Firma ID',    kind: 'text', example: 'F001' },
      { key: 'activation.plan_name',   label: 'Plan',        kind: 'text', example: 'Pro' },
    ],
  },
  {
    table: 'label_product',
    label: 'Etiket — Ürün',
    variables: [
      { key: 'product.name',      label: 'Ürün Adı',                    kind: 'text', example: 'Çikolatalı Gofret 40g' },
      { key: 'product.code',      label: 'Stok Kodu',                   kind: 'text', example: 'URN001' },
      { key: 'product.barcode',   label: 'Barkod (barkod alanının ADI)', kind: 'text', example: '8690000000012' },
      { key: 'product.price',     label: 'Fiyat (KDV dahil)',           kind: 'text', example: '1.249,90' },
      { key: 'product.price_int', label: 'Fiyat — lira kısmı',          kind: 'text', example: '1.249' },
      { key: 'product.price_dec', label: 'Fiyat — kuruş kısmı',         kind: 'text', example: '90' },
      { key: 'product.currency',  label: 'Para birimi',                 kind: 'text', example: '₺' },
      { key: 'product.unit',      label: 'Birim',                       kind: 'text', example: 'Adet' },
      { key: 'product.vat_rate',  label: 'KDV %',                       kind: 'text', example: '20' },
      { key: 'product.category',  label: 'Kategori',                    kind: 'text', example: 'Atıştırmalık' },
      { key: 'product.brand',     label: 'Marka',                       kind: 'text', example: 'Ülker' },
    ],
  },
  {
    table: 'label_print',
    label: 'Etiket — Basım',
    variables: [
      { key: 'print.date', label: 'Basım tarihi',    kind: 'text', example: '12.10.2026' },
      { key: 'print.user', label: 'Basan kullanıcı', kind: 'text', example: 'Merkez Şube' },
    ],
  },
];
