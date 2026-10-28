import type * as CSS from 'csstype';
import { UIRenderProps } from '@pdfme/common';
import type { BarcodeSchema } from './types.js';
import { validateBarcodeInput, createBarCode } from './helper.js';
import { addAlphaToHex, isEditable, createErrorElm } from '../utils.js';
import {
  forcedSymbologyOf,
  isResolvedBarcodeType,
  logUnencodableBarcode,
  narrowBarcodeWarning,
  resolveSymbology,
} from '../btposBarcodeAuto.js';
import type { BarcodeTypes } from './types.js';

const fullSize = { width: '100%', height: '100%' };

const blobToDataURL = (blob: Blob): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });

const createBarcodeImage = async (schema: BarcodeSchema, value: string) => {
  const imageBuf = await createBarCode({
    ...schema,
    input: value,
  });
  const barcodeData = new Blob([new Uint8Array(imageBuf)], { type: 'image/png' });
  const barcodeDataURL = await blobToDataURL(barcodeData);
  return barcodeDataURL;
};

const createBarcodeImageElm = async (schema: BarcodeSchema, value: string) => {
  const barcodeDataURL = await createBarcodeImage(schema, value);
  const img = document.createElement('img');
  img.src = barcodeDataURL;
  const imgStyle: CSS.Properties = { ...fullSize, borderRadius: 0 };
  Object.assign(img.style, imgStyle);
  return img;
};

export const uiRender = async (arg: UIRenderProps<BarcodeSchema>) => {
  const { value, rootElement, mode, onChange, stopEditing, tabIndex, placeholder, schema, theme } =
    arg;

  const container = document.createElement('div');
  const containerStyle: CSS.Properties = {
    ...fullSize,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontFamily: "'Open Sans', sans-serif",
  };
  Object.assign(container.style, containerStyle);
  rootElement.appendChild(container);
  const editable = isEditable(mode, schema);
  if (editable) {
    const input = document.createElement('input');
    const inputStyle: CSS.Properties = {
      width: '100%',
      position: 'absolute',
      textAlign: 'center',
      fontSize: '12pt',
      fontWeight: 'bold',
      color: theme.colorWhite,
      backgroundColor: editable || value ? addAlphaToHex('#000000', 80) : 'none',
      border: 'none',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      overflow: 'auto',
    };
    Object.assign(input.style, inputStyle);
    input.value = value;
    input.placeholder = placeholder || '';
    input.tabIndex = tabIndex || 0;
    input.addEventListener('change', (e: Event) => {
      if (onChange) onChange({ key: 'content', value: (e.target as HTMLInputElement).value });
    });
    input.addEventListener('blur', () => {
      if (stopEditing) stopEditing();
    });
    container.appendChild(input);
    input.setSelectionRange(value.length, value.length);
    if (mode === 'designer') {
      input.focus();
    }
  }

  if (isResolvedBarcodeType(schema.type)) {
    await paintResolvedBarcode(container, schema, value, mode !== 'form');
    return;
  }

  if (!value) return;
  try {
    if (!validateBarcodeInput(schema.type, value))
      throw new Error('[@pdfme/schemas/barcodes] Invalid barcode input');
    const imgElm = await createBarcodeImageElm(schema, value);
    container.appendChild(imgElm);
  } catch (err) {
    console.error(`[@pdfme/ui] ${String(err)}`);
    container.appendChild(createErrorElm());
  }
};

const paintResolvedBarcode = async (
  container: HTMLDivElement,
  schema: BarcodeSchema,
  value: string,
  showFitWarning: boolean,
) => {
  const picked = resolveSymbology(value, forcedSymbologyOf(schema));
  if (!picked) {
    const text = (value ?? '').trim();
    if (text) logUnencodableBarcode(text);
    return;
  }
  const warning = await narrowBarcodeWarning(picked.bcid, picked.text, schema.width);
  try {
    const includetext = String(schema.type) === 'btposBarcodeAuto' ? true : schema.includetext !== false;
    const imgElm = await createBarcodeImageElm(
      { ...schema, type: picked.bcid as BarcodeTypes, includetext },
      picked.text,
    );
    container.appendChild(imgElm);
  } catch (err) {
    console.warn(`[@pdfme/schemas] Barkod çizilemedi: ${picked.text}`, err);
    return;
  }
  if (showFitWarning && warning) {
    const badge = document.createElement('div');
    badge.textContent = '⚠';
    badge.title = warning;
    const badgeStyle: CSS.Properties = {
      position: 'absolute',
      top: '0',
      right: '1px',
      zIndex: 2,
      color: '#dc2626',
      fontSize: '11px',
      lineHeight: '1',
      pointerEvents: 'none',
    };
    Object.assign(badge.style, badgeStyle);
    container.style.position = 'relative';
    container.appendChild(badge);
  }
};
