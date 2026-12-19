import { PDFRenderProps } from '@pdfme/common';
import { convertForPdfLayoutProps } from '../utils.js';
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

export const pdfRender = async (arg: PDFRenderProps<BarcodeSchema>) => {
  const { value, schema, pdfDoc, _cache } = arg;
  // Boş QR / barkod fişi düşürmez; alan boş kalır.
  if (!value) return;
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
