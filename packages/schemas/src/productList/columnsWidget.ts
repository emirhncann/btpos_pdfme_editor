import type { PropPanelWidgetProps } from '@pdfme/common';
import {
  DEFAULT_PRODUCT_COLUMNS,
  type ProductColumn,
  type ProductColumnAlign,
  type ProductListSchema,
} from './toTableCompatible.js';

const inputStyle = (disabled: boolean): Partial<CSSStyleDeclaration> => ({
  padding: '2px 4px',
  border: '1px solid #d9d9d9',
  borderRadius: '3px',
  fontSize: '12px',
  width: '100%',
  boxSizing: 'border-box',
  opacity: disabled ? '0.6' : '1',
});

/**
 * Kolon editörü. Prop panel her çağrıda rootElement'i temizleyip yeniden çizer.
 */
export const renderColumnsWidget = (props: PropPanelWidgetProps) => {
  const { rootElement, activeSchema, changeSchemas } = props;
  const schema = activeSchema as ProductListSchema;
  const columns: ProductColumn[] = schema.columns ?? DEFAULT_PRODUCT_COLUMNS;

  const update = (index: number, patch: Partial<ProductColumn>) => {
    const next = columns.map((column, i) => (i === index ? { ...column, ...patch } : column));
    changeSchemas([{ key: 'columns', value: next, schemaId: activeSchema.id }]);
  };

  const totalPct = columns.filter((column) => column.visible).reduce((sum, column) => sum + column.widthPct, 0);

  const root = document.createElement('div');
  root.style.fontFamily = 'sans-serif';
  root.style.fontSize = '12px';

  const header = document.createElement('div');
  Object.assign(header.style, {
    display: 'grid',
    gridTemplateColumns: '20px 1fr 52px 64px',
    gap: '2px 6px',
    alignItems: 'center',
    marginBottom: '4px',
    color: '#888',
    fontSize: '11px',
    padding: '0 2px',
  });
  for (const label of ['', 'Başlık', 'Genişlik', 'Hizalama']) {
    const span = document.createElement('span');
    span.textContent = label;
    header.appendChild(span);
  }
  root.appendChild(header);

  columns.forEach((column, index) => {
    const row = document.createElement('div');
    Object.assign(row.style, {
      display: 'grid',
      gridTemplateColumns: '20px 1fr 52px 64px',
      gap: '2px 6px',
      alignItems: 'center',
      marginBottom: '4px',
      opacity: column.visible ? '1' : '0.45',
    });

    const visible = document.createElement('input');
    visible.type = 'checkbox';
    visible.checked = column.visible;
    visible.style.cursor = 'pointer';
    visible.style.margin = '0';
    visible.addEventListener('change', () => update(index, { visible: visible.checked }));

    const title = document.createElement('input');
    title.type = 'text';
    title.value = column.label;
    title.disabled = !column.visible;
    Object.assign(title.style, inputStyle(!column.visible));
    title.addEventListener('change', () => update(index, { label: title.value }));

    const width = document.createElement('input');
    width.type = 'number';
    width.value = String(column.widthPct);
    width.min = '5';
    width.max = '80';
    width.disabled = !column.visible;
    Object.assign(width.style, inputStyle(!column.visible));
    width.addEventListener('change', () => update(index, { widthPct: Number(width.value) }));

    const align = document.createElement('select');
    align.disabled = !column.visible;
    Object.assign(align.style, { ...inputStyle(!column.visible), fontSize: '11px' });
    for (const [value, label] of [
      ['left', 'Sol'],
      ['center', 'Orta'],
      ['right', 'Sağ'],
    ] as const) {
      const option = document.createElement('option');
      option.value = value;
      option.textContent = label;
      align.appendChild(option);
    }
    align.value = column.align;
    align.addEventListener('change', () =>
      update(index, { align: align.value as ProductColumnAlign }),
    );

    row.append(visible, title, width, align);
    root.appendChild(row);
  });

  const total = document.createElement('div');
  const off = Math.abs(totalPct - 100) > 1;
  Object.assign(total.style, {
    marginTop: '6px',
    fontSize: '11px',
    color: off ? '#e53e3e' : '#38a169',
    fontWeight: '600',
  });
  total.textContent = `Toplam: ${totalPct}%${off ? ' ⚠ 100% olmalı' : ' ✓'}`;
  root.appendChild(total);

  rootElement.appendChild(root);
};
