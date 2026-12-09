import {
  cloneDeep,
  getInputFromTemplate,
  isBlankPdf,
  isThermalRollPdf,
  replacePlaceholders,
  type Font,
  type Template,
} from '@pdfme/common';
import { generate } from '@pdfme/generator';
import { btposPlugins, growMultilineTextFields, type GrowSchema } from '@pdfme/schemas';
import { buildSampleData } from './lib/sampleData';

export const previewPdf = async (template: Template, font: Font) => {
  const copy = cloneDeep(template);
  const sample = buildSampleData();
  const [input] = getInputFromTemplate(copy);
  const inputs: Record<string, unknown> = { ...input, ...sample };
  const roll = isBlankPdf(copy.basePdf) && isThermalRollPdf(copy.basePdf);
  if (roll) {
    for (const page of copy.schemas) {
      for (const field of page) {
        const type = field.type ?? 'text';
        if (type !== 'text' && type !== '') continue;
        const content = typeof field.content === 'string' ? field.content : '';
        if (!content.includes('{')) continue;
        inputs[field.name] = replacePlaceholders({
          content,
          variables: { ...inputs, totalPages: copy.schemas.length, currentPage: 1 },
          schemas: copy.schemas,
        });
      }
      growMultilineTextFields(page as unknown as GrowSchema[], inputs);
    }
  }
  const pdf = await generate({
    template: copy,
    inputs: [inputs],
    plugins: btposPlugins,
    options: {
      font,
      lang: 'tr',
      title: 'BTPOS önizleme',
      dynamicHeight: roll,
    },
  });
  const blob = new Blob([pdf.buffer], { type: 'application/pdf' });
  window.open(URL.createObjectURL(blob));
};
