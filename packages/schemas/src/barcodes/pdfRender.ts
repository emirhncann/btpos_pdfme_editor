import { PDFRenderProps } from '@pdfme/common';
import type QRCode from 'qrcode';
import { convertForPdfLayoutProps, hex2PrintingColor } from '../utils.js';
import { centerHole, createQrMatrix, qrCenterLayout, qrEccOf } from './qrCenter.js';
import { DEFAULT_BARCODE_COLOR } from './constants.js';
import type { BarcodeSchema } from './types.js';
import { createBarCode, validateBarcodeInput } from './helper.js';
import { PDFImage } from '@pdfme/pdf-lib';
import {
  forcedSymbologyOf,
  isResolvedBarcodeType,
  logUnencodableBarcode,
  narrowBarcodeWarning,
  pushBarcodeWarning,
  resolveSymbology,
} from '../btposBarcodeAuto.js';
import type { BarcodeTypes } from './types.js';

const getBarcodeCacheKey = (schema: BarcodeSchema, value: string) => {
  return `${schema.type}${schema.backgroundColor}${schema.barColor}${schema.textColor}${value}${schema.includetext}`;
};

const drawImage = (
  arg: PDFRenderProps<BarcodeSchema>,
  image: PDFImage,
) => {
  const { schema, page } = arg;
  const pageHeight = page.getHeight();
  const {
    width,
    height,
    rotate,
    position: { x, y },
    opacity,
  } = convertForPdfLayoutProps({ schema, pageHeight });
  page.drawImage(image, { x, y, rotate, width, height, opacity });
};

const drawResolvedPdf = async (arg: PDFRenderProps<BarcodeSchema>) => {
  const { value, schema, pdfDoc, _cache } = arg;
  const picked = resolveSymbology(value, forcedSymbologyOf(schema));
  if (!picked) {
    const text = (value ?? '').trim();
    if (text) logUnencodableBarcode(text);
    return;
  }
  const warning = await narrowBarcodeWarning(picked.bcid, picked.text, schema.width);
  if (warning) pushBarcodeWarning(_cache, warning);

  const includetext = String(schema.type) === 'btposBarcodeAuto' ? true : schema.includetext !== false;
  const cacheKey = `resolved:${picked.bcid}:${picked.text}:${schema.width}:${schema.height}:${includetext}:${schema.barColor}:${schema.backgroundColor}`;
  let image = _cache.get(cacheKey) as PDFImage | undefined;
  if (!image) {
    const imageBuf = await createBarCode({
      ...schema,
      type: picked.bcid as BarcodeTypes,
      input: picked.text,
      includetext,
    });
    image = await pdfDoc.embedPng(imageBuf);
    _cache.set(cacheKey, image);
  }
  drawImage(arg, image);
};

/**
 * QR: modül matrisi (qrcode, hata düzeltme M — bwip-js varsayılanı) vektör olarak çizilir.
 * PNG üretme/gömme/çözme yok. Bitişik modüller satır bazında birleşir; tamamı tek dolgu
 * (ayrı dikdörtgenler rasterde satır aralarında ince boşluk bırakabiliyor).
 * Görünüş bwip-js PNG'si ile aynı: kenar boşluğu yok, alan genişlik × yükseklik doldurulur.
 * `yUp`: bu pdf-lib'in drawSvgPath'i y eksenini çevirmez; PDF için satırlar alttan yukarı yazılır.
 */
export const qrVectorPath = (
  modules: { size: number; get: (row: number, col: number) => unknown },
  width: number,
  height: number,
  yUp = false,
  hole?: { start: number; size: number },
): string => {
  const n = modules.size;
  const mw = width / n;
  const mh = height / n;
  const f = (v: number) => Number(v.toFixed(3));
  const parts: string[] = [];
  const dark = (r: number, c: number) => {
    if (
      hole &&
      r >= hole.start &&
      r < hole.start + hole.size &&
      c >= hole.start &&
      c < hole.start + hole.size
    ) {
      return false;
    }
    return Boolean(modules.get(r, c));
  };
  for (let r = 0; r < n; r += 1) {
    let c = 0;
    while (c < n) {
      if (!dark(r, c)) {
        c += 1;
        continue;
      }
      const start = c;
      while (c < n && dark(r, c)) c += 1;
      const x0 = f(start * mw);
      const x1 = f(c * mw);
      const y0 = f(yUp ? height - (r + 1) * mh : r * mh);
      const y1 = f(yUp ? height - r * mh : (r + 1) * mh);
      parts.push(`M${x0} ${y0}H${x1}V${y1}H${x0}Z`);
    }
  }
  return parts.join('');
};

const embedCenterImage = async (
  pdfDoc: PDFRenderProps<BarcodeSchema>['pdfDoc'],
  cache: Map<string | number, unknown>,
  dataUrl: string,
): Promise<PDFImage | null> => {
  const key = `qr-center:${dataUrl}`;
  const cached = cache.get(key) as PDFImage | undefined;
  if (cached) return cached;
  try {
    const image = dataUrl.startsWith('data:image/jpeg') || dataUrl.startsWith('data:image/jpg')
      ? await pdfDoc.embedJpg(dataUrl)
      : await pdfDoc.embedPng(dataUrl);
    cache.set(key, image);
    return image;
  } catch (err) {
    console.warn('[@pdfme/schemas] QR ortası resmi gömülemedi', err);
    return null;
  }
};

const drawVectorQr = async (arg: PDFRenderProps<BarcodeSchema>): Promise<boolean> => {
  const { value, schema, page, options, pdfDoc, _cache } = arg;
  if (schema.rotate && !schema.centerImage) return false;
  const ecc = qrEccOf(schema);
  const cacheKey = `qr-modules:${ecc}:${value}`;
  let qr = _cache.get(cacheKey) as ReturnType<typeof QRCode.create> | undefined;
  if (!qr) {
    try {
      qr = createQrMatrix(value, ecc);
    } catch {
      return false;
    }
    _cache.set(cacheKey, qr);
  }
  const pageHeight = page.getHeight();
  const {
    width,
    height,
    position: { x, y },
    opacity,
  } = convertForPdfLayoutProps({ schema, pageHeight });
  const { colorType } = options;
  if (schema.backgroundColor) {
    page.drawRectangle({
      x,
      y,
      width,
      height,
      color: hex2PrintingColor(schema.backgroundColor, colorType),
      opacity,
    });
  }
  const layout = schema.centerImage
    ? qrCenterLayout(qr.modules.size, schema.centerImageSize, schema.centerImagePadding)
    : null;
  page.drawSvgPath(qrVectorPath(qr.modules, width, height, true, layout ? centerHole(layout) : undefined), {
    x,
    y,
    color: hex2PrintingColor(schema.barColor || DEFAULT_BARCODE_COLOR, colorType),
    opacity,
  });
  if (layout && schema.centerImage) {
    const image = await embedCenterImage(pdfDoc, _cache, schema.centerImage);
    if (image) {
      const n = qr.modules.size;
      const mw = width / n;
      const mh = height / n;
      const box = layout.inner;
      const boxW = box * mw;
      const boxH = box * mh;
      const scale = Math.min(boxW / image.width, boxH / image.height);
      const dw = image.width * scale;
      const dh = image.height * scale;
      const origin = layout.start + layout.pad;
      page.drawImage(image, {
        x: x + origin * mw + (boxW - dw) / 2,
        y: y + (n - origin - box) * mh + (boxH - dh) / 2,
        width: dw,
        height: dh,
        opacity,
      });
    }
  }
  return true;
};

export const pdfRender = async (arg: PDFRenderProps<BarcodeSchema>) => {
  const { value, schema, pdfDoc, _cache } = arg;
  // Boş QR / barkod fişi düşürmez; alan boş kalır.
  if (!value) return;
  if (schema.type === 'qrcode' && validateBarcodeInput(schema.type, value) && (await drawVectorQr(arg))) return;
  if (isResolvedBarcodeType(schema.type)) {
    await drawResolvedPdf(arg);
    return;
  }
  if (!validateBarcodeInput(schema.type, value)) return;

  const inputBarcodeCacheKey = getBarcodeCacheKey(schema, value);
  let image = _cache.get(inputBarcodeCacheKey) as PDFImage | undefined;
  if (!image) {
    const imageBuf = await createBarCode({
      ...schema,
      type: schema.type,
      input: value,
    });
    image = await pdfDoc.embedPng(imageBuf);
    _cache.set(inputBarcodeCacheKey, image);
  }

  drawImage(arg, image);
};
