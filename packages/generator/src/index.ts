import generate from './generate.js';
import generateForm from './generateForm.js';
export type { GenerateFormProps } from './generateForm.js';

export function barcodeWarningsOf(pdf: Uint8Array): string[] {
  const warnings = (pdf as Uint8Array & { warnings?: unknown }).warnings;
  return Array.isArray(warnings) ? warnings.filter((item): item is string => typeof item === 'string') : [];
}

export { generate, generateForm };
