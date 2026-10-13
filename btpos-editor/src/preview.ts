import {
  getInputFromTemplate,
  isBlankPdf,
  isThermalRollPdf,
  type Font,
  type Template,
} from '@pdfme/common';
import { generate } from '@pdfme/generator';
import { btposPlugins } from '@pdfme/schemas';
import { buildSampleData } from './lib/sampleData';

export const previewPdf = async (template: Template, font: Font) => {
  const [input] = getInputFromTemplate(template);
  const pdf = await generate({
    template,
    inputs: [{ ...input, ...buildSampleData() }],
    plugins: btposPlugins,
    options: {
      font,
      lang: 'tr',
      title: 'BTPOS önizleme',
      dynamicHeight: isBlankPdf(template.basePdf) && isThermalRollPdf(template.basePdf),
    },
  });
  const blob = new Blob([pdf.buffer], { type: 'application/pdf' });
  window.open(URL.createObjectURL(blob));
};
