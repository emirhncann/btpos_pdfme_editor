import type { Font } from '@pdfme/common';
import { BTPOS_FONTS } from '@pdfme/schemas';

let cache: Promise<Font> | null = null;

export function loadBtposFonts(): Promise<Font> {
  if (!cache) {
    const base = import.meta.env.BASE_URL;
    cache = Promise.all(
      BTPOS_FONTS.map(async (f) => {
        const res = await fetch(`${base}fonts/${f.file}`);
        if (!res.ok) throw new Error(`Yazı tipi yüklenemedi: ${f.file}`);
        return [f.name, { data: await res.arrayBuffer(), fallback: f.fallback }] as const;
      }),
    ).then((e) => Object.fromEntries(e) as Font);
  }
  return cache;
}
