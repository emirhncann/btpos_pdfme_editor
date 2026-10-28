import type { Plugin, Schema } from '@pdfme/common';
import { countBarcodeModules } from './barcodes/helper.js';
import { DEFAULT_OPACITY } from './constants.js';
import {
  DEFAULT_BARCODE_BG_COLOR,
  DEFAULT_BARCODE_COLOR,
  DEFAULT_BARCODE_INCLUDETEXT,
} from './barcodes/constants.js';

export type SymbologyId = 'ean13' | 'ean8' | 'upca' | 'code128';
export type BarcodeForce = 'auto' | SymbologyId;

export type BtposBarcodeAutoSchema = Schema & {
  type: 'btposBarcodeAuto';
  backgroundColor: string;
  barColor: string;
  textColor?: string;
  includetext?: boolean;
  barcodeSymbology?: BarcodeForce;
};

/** 203 dpi yazıcıda 2 nokta. Bunun altındaki çubuk okunmaz. */
export const MIN_BAR_MM = 0.25;

export const BARCODE_WARNINGS_KEY = 'btpos.barcodeWarnings';

const GTIN_LENGTH: Record<Exclude<SymbologyId, 'code128'>, number> = {
  ean13: 13,
  ean8: 8,
  upca: 12,
};

/**
 * GTIN kontrol hanesi (EAN-8/12/13 ortak): sağdan sola 3,1,3,1… ağırlık.
 */
export function gtinCheckOk(d: string): boolean {
  const digits = d.split('').map(Number);
  const check = digits.pop()!;
  const sum = digits.reverse().reduce((s, n, i) => s + n * (i % 2 === 0 ? 3 : 1), 0);
  return (10 - (sum % 10)) % 10 === check;
}

export function pickSymbology(raw: string): { bcid: SymbologyId; text: string } {
  const v = (raw ?? '').trim();
  if (/^\d{13}$/.test(v) && gtinCheckOk(v)) return { bcid: 'ean13', text: v };
  if (/^\d{8}$/.test(v) && gtinCheckOk(v)) return { bcid: 'ean8', text: v };
  if (/^\d{12}$/.test(v) && gtinCheckOk(v)) return { bcid: 'upca', text: v };
  return { bcid: 'code128', text: v };
}

/** Code128 ASCII dışını (ç, ş, ğ…) taşıyamaz. */
export function code128Encodable(text: string): boolean {
  return /^[\x00-\x7F]*$/.test(text);
}

const gtinMatches = (bcid: Exclude<SymbologyId, 'code128'>, text: string) =>
  new RegExp(`^\\d{${GTIN_LENGTH[bcid]}}$`).test(text) && gtinCheckOk(text);

/**
 * Boş değer çizilmez. Zorlanan GTIN değere uymazsa otomatik seçime düşer,
 * böylece etiket boş kalmaz. Code128 Türkçe karakterde `null` döner.
 */
export function resolveSymbology(
  raw: string,
  forced: BarcodeForce = 'auto',
): { bcid: SymbologyId; text: string } | null {
  const v = (raw ?? '').trim();
  if (!v) return null;

  if (forced === 'code128') {
    if (!code128Encodable(v)) return null;
    return { bcid: 'code128', text: v };
  }
  if (forced === 'ean13' || forced === 'ean8' || forced === 'upca') {
    if (gtinMatches(forced, v)) return { bcid: forced, text: v };
  }

  const picked = pickSymbology(v);
  if (picked.bcid === 'code128' && !code128Encodable(picked.text)) return null;
  return picked;
}

export function barcodeFitWarning(text: string): string {
  return `Barkod '${text}' bu etikete sığmıyor, okunmayabilir.`;
}

export function pushBarcodeWarning(
  cache: Map<string | number, unknown> | undefined,
  message: string,
) {
  if (!cache || !message) return;
  const current = cache.get(BARCODE_WARNINGS_KEY);
  const warnings = Array.isArray(current) ? (current as string[]) : [];
  if (!warnings.includes(message)) warnings.push(message);
  cache.set(BARCODE_WARNINGS_KEY, warnings);
}

export function readBarcodeWarnings(cache: Map<string | number, unknown> | undefined): string[] {
  const current = cache?.get(BARCODE_WARNINGS_KEY);
  return Array.isArray(current) ? (current as string[]).slice() : [];
}

export function logUnencodableBarcode(text: string) {
  console.warn(
    `[@pdfme/schemas] Barkod çizilemedi, Code128 Türkçe veya ASCII dışı karakter içeriyor: ${text}`,
  );
}

export async function narrowBarcodeWarning(
  bcid: string,
  text: string,
  widthMm: number,
): Promise<string | null> {
  if (!(widthMm > 0)) return null;
  try {
    const modules = await countBarcodeModules(bcid, text);
    if (!(modules > 0) || !Number.isFinite(modules)) return null;
    if (widthMm / modules < MIN_BAR_MM) return barcodeFitWarning(text);
  } catch (err) {
    console.warn('[@pdfme/schemas] Barkod çubuk kalınlığı hesaplanamadı', err);
  }
  return null;
}

export function isResolvedBarcodeType(type: string | undefined): boolean {
  return type === 'ean13' || type === 'btposBarcodeAuto';
}

export function forcedSymbologyOf(schema: { type?: string; barcodeSymbology?: unknown }): BarcodeForce {
  if (schema.type !== 'btposBarcodeAuto') return 'auto';
  const value = schema.barcodeSymbology;
  if (value === 'ean13' || value === 'ean8' || value === 'upca' || value === 'code128') return value;
  return 'auto';
}

const SYMBOLOGY_OPTIONS = [
  { label: 'Otomatik', value: 'auto' },
  { label: 'EAN-13', value: 'ean13' },
  { label: 'EAN-8', value: 'ean8' },
  { label: 'UPC-A', value: 'upca' },
  { label: 'Code128', value: 'code128' },
];

export function createBtposBarcodeAutoPlugin(render: {
  pdf: Plugin<BtposBarcodeAutoSchema>['pdf'];
  ui: Plugin<BtposBarcodeAutoSchema>['ui'];
  icon?: string;
}): Plugin<BtposBarcodeAutoSchema> {
  return {
    pdf: render.pdf,
    ui: render.ui,
    icon: render.icon,
    propPanel: {
      schema: () => ({
        barcodeSymbology: {
          title: 'Tür',
          type: 'string',
          widget: 'select',
          default: 'auto',
          props: { options: SYMBOLOGY_OPTIONS },
        },
        barColor: {
          title: 'Çubuk rengi',
          type: 'string',
          widget: 'color',
          props: { disabledAlpha: true },
        },
        backgroundColor: {
          title: 'Zemin rengi',
          type: 'string',
          widget: 'color',
          props: { disabledAlpha: true },
        },
      }),
      defaultSchema: {
        name: 'product.barcode',
        type: 'btposBarcodeAuto',
        content: '8690000000012',
        position: { x: 0, y: 0 },
        width: 40,
        height: 16,
        rotate: 0,
        opacity: DEFAULT_OPACITY,
        backgroundColor: DEFAULT_BARCODE_BG_COLOR,
        barColor: DEFAULT_BARCODE_COLOR,
        textColor: DEFAULT_BARCODE_COLOR,
        includetext: DEFAULT_BARCODE_INCLUDETEXT,
        barcodeSymbology: 'auto',
      },
    },
  };
}
