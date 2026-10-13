import type { Template } from '@pdfme/common';
import { checkTemplate } from '@pdfme/common';
import { BTPOS_FONTS } from '@pdfme/schemas';

export const TEMPLATE_FILE_FORMAT = 'btpos-template';
export const TEMPLATE_FILE_VERSION = 1;

export type TemplateFile = {
  format: typeof TEMPLATE_FILE_FORMAT;
  version: number;
  exported_at: string;
  name: string;
  template_type: 'thermal' | 'pdf' | 'label';
  trigger_type: string;
  template: Template;
};

export function exportTemplateFile(
  template: Template,
  meta: { name: string; templateType: TemplateFile['template_type']; triggerType?: string },
) {
  const file: TemplateFile = {
    format: TEMPLATE_FILE_FORMAT,
    version: TEMPLATE_FILE_VERSION,
    exported_at: new Date().toISOString(),
    name: meta.name,
    template_type: meta.templateType,
    trigger_type: meta.triggerType ?? 'manuel',
    template: JSON.parse(JSON.stringify(template)) as Template,
  };
  const safe =
    meta.name
      .replace(/[^\p{L}\p{N}_-]+/gu, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '') || 'sablon';
  const url = URL.createObjectURL(new Blob([JSON.stringify(file, null, 2)], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `${safe}.btpos-sablon.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

/** BTPOS dosyası veya düz pdfme JSON'u kabul eder. */
export function parseTemplateFile(text: string, knownTypes: string[]): { template: Template; warnings: string[] } {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error('Dosya okunamadı: geçerli bir JSON değil.');
  }
  if (!raw || typeof raw !== 'object') {
    throw new Error('Dosya okunamadı: geçerli bir JSON değil.');
  }
  const record = raw as Record<string, unknown>;
  const template = (record.format === TEMPLATE_FILE_FORMAT ? record.template : raw) as Template;
  if (record.format === TEMPLATE_FILE_FORMAT && Number(record.version ?? 0) > TEMPLATE_FILE_VERSION) {
    throw new Error('Dosya daha yeni bir sürümle oluşturulmuş; önce editörü güncelleyin.');
  }
  checkTemplate(template);

  const fields = template.schemas.flat() as Array<{ type?: string; fontName?: string }>;
  const fontNames = BTPOS_FONTS.map((f) => f.name as string);
  const warnings: string[] = [];
  const badTypes = [
    ...new Set(fields.map((f) => f.type).filter((t): t is string => !!t && !knownTypes.includes(t))),
  ];
  if (badTypes.length) warnings.push(`Tanınmayan alan türleri: ${badTypes.join(', ')}`);
  const badFonts = [
    ...new Set(fields.map((f) => f.fontName).filter((n): n is string => !!n && !fontNames.includes(n))),
  ];
  if (badFonts.length) warnings.push(`Bilinmeyen yazı tipleri: ${badFonts.join(', ')} (Roboto ile basılacak)`);
  return { template, warnings };
}
