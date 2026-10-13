// playground/src/lib/btposVariables.ts (ve btpos-editor'deki kopyası)
// BTPOS_VARIABLES dizisinin SONUNA bu iki grubu ekleyin.
// Etiket şablonlarında kullanılır; Mağaza Paneli (store) bu değerleri doldurur.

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
      { key: 'print.date', label: 'Basım tarihi',          kind: 'text', example: '12.10.2026' },
      { key: 'print.user', label: 'Basan kullanıcı',       kind: 'text', example: 'Merkez Şube' },
    ],
  },
