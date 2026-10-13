import { BTPOS_VARIABLES } from '../btposVariables';

const KEY = 'btpos_editor_sample';
export type SampleOverrides = Record<string, string>;

export function readSampleOverrides(): SampleOverrides {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '{}') as SampleOverrides;
  } catch {
    return {};
  }
}

export function writeSampleOverrides(o: SampleOverrides) {
  try {
    localStorage.setItem(KEY, JSON.stringify(o));
  } catch {
    /* yok say */
  }
}

/** BTPOS_VARIABLES örneklerinden iç içe nesne: { product: { name, price, ... }, sales: {...} } */
export function buildSampleData(overrides: SampleOverrides = readSampleOverrides()) {
  const out: Record<string, Record<string, string>> = {};
  for (const g of BTPOS_VARIABLES) {
    for (const v of g.variables) {
      if (v.kind !== 'text' || !v.key.includes('.')) continue;
      const dot = v.key.indexOf('.');
      const group = v.key.slice(0, dot);
      const field = v.key.slice(dot + 1);
      (out[group] ??= {})[field] = overrides[v.key] ?? v.example ?? '';
    }
  }
  return out;
}
