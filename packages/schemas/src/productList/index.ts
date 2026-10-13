import type { PDFRenderProps, Plugin, UIRenderProps } from '@pdfme/common';
import table from '../tables/index.js';
import { renderColumnsWidget } from './columnsWidget.js';
import {
  DEFAULT_PRODUCT_COLUMNS,
  toTableCompatible,
  type ProductListSchema,
} from './toTableCompatible.js';

const DEFAULT_CONTENT = JSON.stringify([
  ['Elma', '2', '5.00', '0', '10.00', '1', 'Adet'],
  ['Ekmek', '1', '15.00', '0', '15.00', '10', 'Adet'],
  ['Su (1.5L)', '3', '10.00', '0', '30.00', '20', 'Adet'],
]);

const pdf = async (arg: PDFRenderProps<ProductListSchema>) => {
  const { tableSchema, filteredContent } = toTableCompatible(arg.schema, arg.value);
  return table.pdf({
    ...arg,
    value: filteredContent,
    schema: tableSchema,
  } as Parameters<typeof table.pdf>[0]);
};

const ui = async (arg: UIRenderProps<ProductListSchema>) => {
  const { tableSchema, filteredContent } = toTableCompatible(arg.schema, arg.value);
  return table.ui({
    ...arg,
    value: filteredContent,
    schema: tableSchema,
  } as Parameters<typeof table.ui>[0]);
};

const productList: Plugin<ProductListSchema> = {
  pdf,
  ui,
  propPanel: {
    schema: () => ({
      columns: {
        title: 'Sütunlar',
        type: 'string',
        widget: 'ProductColumns',
        span: 24,
      },
      showHead: {
        title: 'Başlık Satırı Göster',
        type: 'boolean',
        widget: 'checkbox',
        span: 12,
      },
      fontSize: {
        title: 'Yazı Boyutu (pt)',
        type: 'number',
        widget: 'inputNumber',
        props: { min: 6, max: 20 },
        span: 12,
      },
    }),
    widgets: {
      ProductColumns: renderColumnsWidget,
    },
    defaultSchema: {
      name: 'sale_items',
      type: 'product-list',
      content: DEFAULT_CONTENT,
      position: { x: 0, y: 0 },
      width: 80,
      height: 24,
      columns: DEFAULT_PRODUCT_COLUMNS.map((column) => ({ ...column })),
      fontSize: 8,
      showHead: true,
    },
  },
  icon: table.icon,
};

export default productList;
export {
  DEFAULT_PRODUCT_COLUMNS,
  toTableCompatible,
  type ProductColumn,
  type ProductColumnAlign,
  type ProductListSchema,
} from './toTableCompatible.js';
