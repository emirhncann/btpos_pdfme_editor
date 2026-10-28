import type { Plugin, Schema } from '@pdfme/common';
import text from './text/index.js';
import multiVariableText from './multiVariableText/index.js';
import table from './tables/index.js';
import line from './shapes/line.js';
import { rectangle, ellipse } from './shapes/rectAndEllipse.js';
import image from './graphics/image.js';
import svg from './graphics/svg.js';
import barcodes from './barcodes/index.js';
import { createBtposBarcodeAutoPlugin } from './btposBarcodeAuto.js';
import dateTime from './date/dateTime.js';
import spacer from './spacer.js';
import productList from './productList/index.js';

/**
 * BTPOS editörü ve kasası AYNI listeyi kullanır.
 * Anahtar = editörde görünen ad. pdfme eşleştirmeyi defaultSchema.type ile yapar.
 * Yeni eleman eklenince hem editör hem kasa yeni paketle güncellenmeli.
 */
export const btposPlugins = {
  Metin: text,
  'Çok Değişkenli Metin': multiVariableText,
  'Ürün Listesi': productList,
  Tablo: table,
  Çizgi: line,
  Dikdörtgen: rectangle,
  Elips: ellipse,
  Resim: image,
  SVG: svg,
  'Tarih/Saat': dateTime,
  Boşluk: spacer,
  'QR Kod': barcodes.qrcode,
  'Barkod (otomatik)': createBtposBarcodeAutoPlugin({
    pdf: barcodes.ean13.pdf as Plugin<Schema>['pdf'],
    ui: barcodes.ean13.ui as Plugin<Schema>['ui'],
    icon: barcodes.ean13.icon,
  }),
  'EAN-13': barcodes.ean13,
  'EAN-8': barcodes.ean8,
  Code128: barcodes.code128,
  Code39: barcodes.code39,
};
