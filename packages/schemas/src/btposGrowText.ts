/**
 * Rulo fiş: çok satırlı metin alanlarını satır sayısı kadar uzatır, altındaki öğeleri kaydırır.
 * Kasa `src/lib/growTextFields.ts` ile aynı kural. Kayıtlı şablonu değiştirmez; çağıran kopya üzerinde çalışır.
 *
 * Yükseklik = satır sayısı × fontSize × lineHeight × 0,3528 × 1,08 + 0,6 mm.
 * Alan hiçbir zaman küçülmez. Yan yana (aynı yükseklik aralığında) büyüyen alanlar tek gruptur;
 * alttaki öğeler grup için yalnızca bir kez kayar.
 */

export interface GrowSchema {
  name?: string;
  type?: string;
  position?: { x: number; y: number };
  width?: number;
  height?: number;
  fontSize?: number;
  lineHeight?: number;
  content?: string;
  text?: string;
  [key: string]: unknown;
}

/** 1 pt ≈ 0,3528 mm. 1,08 satır kutusu payı; +0,6 mm alt boşluk. */
const PT_TO_MM = 0.3528;
const LINE_BOX = 1.08;
const HEIGHT_PAD_MM = 0.6;
const BELOW_TOLERANCE_MM = 0.5;

function resolveVariables(template: string, flat: Record<string, unknown>): string {
  return template.replace(/\{([^{}]+)\}/g, (_m, key: string) => {
    const v = flat[key.trim()];
    return v == null ? '' : String(v);
  });
}

function resolvedTextOf(field: GrowSchema, inputs: Record<string, unknown>): string | null {
  const type = field.type ?? 'text';
  const name = field.name ?? '';
  if (!name) return null;
  const value = inputs[name];
  if (type === 'text' || type === '') {
    return typeof value === 'string' ? value : null;
  }
  if (type === 'multiVariableText') {
    const tpl = field.content ?? field.text ?? '';
    if (typeof value !== 'string' || !tpl) return null;
    try {
      const flat = JSON.parse(value) as Record<string, unknown>;
      return resolveVariables(tpl, flat);
    } catch {
      return null;
    }
  }
  return null;
}

export function textLineCount(text: string): number {
  return Math.max(1, text.split(/\r?\n/).length);
}

export function neededHeightMm(lines: number, fontSizePt: number, lineHeight: number): number {
  return lines * fontSizePt * (lineHeight > 0 ? lineHeight : 1) * PT_TO_MM * LINE_BOX + HEIGHT_PAD_MM;
}

interface GrowItem {
  index: number;
  y: number;
  h: number;
  grow: number;
}

/** Sayfadaki çok satırlı metin alanlarını yerinde büyütür. Dönen değer: toplam kayma (mm). */
export function growMultilineTextFields(page: GrowSchema[], inputs: Record<string, unknown>): number {
  const items: GrowItem[] = [];
  page.forEach((field, index) => {
    const text = resolvedTextOf(field, inputs);
    if (text == null) return;
    const lines = textLineCount(text);
    if (lines <= 1) return;
    const h = Number(field.height) || 0;
    const y = Number(field.position?.y) || 0;
    const fontSize = Number(field.fontSize) || 10;
    const lineHeight = Number(field.lineHeight) || 1;
    const needed = neededHeightMm(lines, fontSize, lineHeight);
    const grow = Math.max(0, needed - h);
    if (grow > 0.01) items.push({ index, y, h, grow });
  });
  if (items.length === 0) return 0;

  items.sort((a, b) => a.y - b.y);
  interface Group {
    members: Set<number>;
    bottom: number;
    delta: number;
  }
  const groups: Group[] = [];
  for (const item of items) {
    const last = groups[groups.length - 1];
    if (last && item.y < last.bottom - 0.01) {
      last.members.add(item.index);
      last.bottom = Math.max(last.bottom, item.y + item.h);
      last.delta = Math.max(last.delta, item.grow);
    } else {
      groups.push({ members: new Set([item.index]), bottom: item.y + item.h, delta: item.grow });
    }
  }

  const originalY = page.map((f) => Number(f.position?.y) || 0);
  const shifts = page.map((_f, index) => {
    let shift = 0;
    for (const g of groups) {
      if (g.members.has(index)) continue;
      if (originalY[index] >= g.bottom - BELOW_TOLERANCE_MM) shift += g.delta;
    }
    return shift;
  });

  const growByIndex = new Map(items.map((i) => [i.index, i]));
  page.forEach((field, index) => {
    const shift = shifts[index];
    if (shift > 0 && field.position) field.position = { ...field.position, y: originalY[index] + shift };
    const grown = growByIndex.get(index);
    if (grown) field.height = grown.h + grown.grow;
  });

  return groups.reduce((s, g) => s + g.delta, 0);
}
