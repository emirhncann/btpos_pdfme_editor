import type { Template } from '@pdfme/common';

export type TemplateType = 'thermal' | 'pdf' | 'label';

export type ToEditor =
  | {
      type: 'btpos:load';
      template: Template | null;
      meta: { name: string; templateType: TemplateType; triggerType?: string };
    }
  | { type: 'btpos:get-template'; requestId?: string }
  | { type: 'btpos:undo' }
  | { type: 'btpos:redo' };

export type FromEditor =
  | { type: 'btpos:ready' }
  | { type: 'btpos:save'; template: Template; requestId?: string }
  | { type: 'btpos:dirty'; dirty: boolean }
  | { type: 'btpos:history'; undo: number; redo: number };

export const postToAdmin = (message: FromEditor) => {
  console.info('[btpos-editor]', message);
  if (window.parent !== window) {
    window.parent.postMessage(message, window.location.origin);
  }
};

export type LoadMessage = Extract<ToEditor, { type: 'btpos:load' }>;

export const isLoadMessage = (value: unknown): value is LoadMessage => {
  if (!value || typeof value !== 'object') return false;
  const message = value as Partial<ToEditor>;
  return message.type === 'btpos:load' && !!message.meta && typeof message.meta.templateType === 'string';
};
