import type { BlankPdf, Template } from '@pdfme/common';
import type { TemplateType } from './protocol';

const blank = (basePdf: BlankPdf): Template => ({
  schemas: [[]],
  basePdf,
});

export const blankTemplate = (templateType: TemplateType): Template => {
  if (templateType === 'pdf') {
    return blank({ width: 210, height: 297, padding: [10, 10, 10, 10] });
  }
  if (templateType === 'label') {
    return blank({ width: 50, height: 30, padding: [0, 0, 0, 0] });
  }
  return blank({ width: 80, height: 297, padding: [0, 4, 0, 4] });
};
