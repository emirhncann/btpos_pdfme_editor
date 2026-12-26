import QRCode from 'qrcode';
import type { BarcodeSchema } from './types.js';

export type QrEcc = 'L' | 'M' | 'Q' | 'H';

export type QrCenterLayout = {
  /** Beyaz bırakılan karenin kenarı (modül), tek sayı. */
  outer: number;
  /** Resmin oturduğu karenin kenarı (modül). */
  inner: number;
  pad: number;
  /** Beyaz karenin sol/üst başlangıcı. */
  start: number;
  shrunk: boolean;
};

const FINDER_CLEARANCE = 8;

export function qrEccOf(schema: Pick<BarcodeSchema, 'centerImage' | 'errorCorrection'>): QrEcc {
  if (schema.centerImage) return 'H';
  const ecc = schema.errorCorrection;
  if (ecc === 'L' || ecc === 'M' || ecc === 'Q' || ecc === 'H') return ecc;
  return 'M';
}

export function clampCenterSize(value: unknown): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return 20;
  return Math.min(25, Math.max(10, n));
}

export function clampCenterPadding(value: unknown): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return 1;
  return Math.min(4, Math.max(0, Math.round(n)));
}

/**
 * Orta kare: kenar = round(modül * boyut/100) + 2*padding, tek sayı.
 * Alan toplamın %20'sini aşarsa ve köşe desenlerine (8 modül) taşarsa küçülür.
 */
export function qrCenterLayout(
  moduleCount: number,
  sizePct: unknown,
  padding: unknown,
): QrCenterLayout {
  const pct = clampCenterSize(sizePct);
  const pad = clampCenterPadding(padding);
  let inner = Math.max(1, Math.round((moduleCount * pct) / 100));
  let outer = inner + 2 * pad;
  if (outer % 2 === 0) outer += 1;

  const maxByArea = Math.floor(Math.sqrt(moduleCount * moduleCount * 0.2));
  const maxByFinder = moduleCount - FINDER_CLEARANCE * 2;
  let maxOuter = Math.min(maxByArea, maxByFinder);
  if (maxOuter % 2 === 0) maxOuter -= 1;
  maxOuter = Math.max(1, maxOuter);

  let shrunk = false;
  if (outer > maxOuter) {
    outer = maxOuter;
    shrunk = true;
  }
  inner = Math.max(1, outer - 2 * pad);
  const start = (moduleCount - outer) / 2;
  return { outer, inner, pad, start, shrunk };
}

export function createQrMatrix(value: string, ecc: QrEcc) {
  return QRCode.create(value, { errorCorrectionLevel: ecc });
}

export function centerHole(layout: QrCenterLayout): { start: number; size: number } {
  return { start: layout.start, size: layout.outer };
}
