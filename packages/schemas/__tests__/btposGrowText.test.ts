import { describe, expect, it } from 'vitest';
import {
  growMultilineTextFields,
  neededHeightMm,
  textLineCount,
  type GrowSchema,
} from '../src/btposGrowText.js';

const field = (name: string, y: number, h: number, extra: Partial<GrowSchema> = {}): GrowSchema => ({
  name,
  type: 'text',
  position: { x: 2, y },
  width: 40,
  height: h,
  fontSize: 10,
  lineHeight: 1,
  content: '',
  ...extra,
});

describe('çok satırlı metin alanı büyütme', () => {
  it('tek satırda hiçbir şey değişmez', () => {
    const page = [field('names', 50, 4), field('total', 60, 5)];
    const shifted = growMultilineTextFields(page, { names: 'Nakit', total: '100' });
    expect(shifted).toBe(0);
    expect(page[0].height).toBe(4);
    expect(page[1].position?.y).toBe(60);
  });

  it('4 satır: yan yana iki alan tek grup, alttakiler yalnızca bir kez kayar', () => {
    const page = [
      field('header', 10, 5),
      field('names', 50, 4),
      field('amounts', 50, 4),
      field('side', 50, 4),
      field('total', 60, 5),
      field('barcode', 70, 10),
    ];
    const four = 'a\nb\nc\nd';
    growMultilineTextFields(page, {
      names: four,
      amounts: four,
      side: 'x',
      header: 'H',
      total: 'T',
      barcode: 'B',
    });

    const need = neededHeightMm(4, 10, 1);
    const delta = need - 4;
    expect(page[1].height).toBeCloseTo(need, 5);
    expect(page[2].height).toBeCloseTo(need, 5);
    expect(page[0].position?.y).toBe(10);
    expect(page[3].position?.y).toBe(50);
    expect(page[4].position?.y).toBeCloseTo(60 + delta, 5);
    expect(page[5].position?.y).toBeCloseTo(70 + delta, 5);
    expect(textLineCount(four)).toBe(4);
  });

  it('yükseklik satır × font × satır aralığı × 0,3528 × 1,08 + 0,6 mm', () => {
    expect(neededHeightMm(3, 9, 1)).toBeCloseTo(3 * 9 * 0.3528 * 1.08 + 0.6, 5);
  });
});
