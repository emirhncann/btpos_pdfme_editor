import multiVariableText from './multiVariableText/index.js';
import text from './text/index.js';
import list from './list/index.js';
import image from './graphics/image.js';
import signature from './graphics/signature.js';
import svg from './graphics/svg.js';
import barcodes from './barcodes/index.js';
import line from './shapes/line.js';
import table from './tables/index.js';
import { rectangle, ellipse } from './shapes/rectAndEllipse.js';
import dateTime from './date/dateTime.js';
import date from './date/date.js';
import time from './date/time.js';
import select from './select/index.js';
import radioGroup from './radioGroup/index.js';
import checkbox from './checkbox/index.js';
import spacer from './spacer.js';
export { builtInPlugins } from './builtins.js';

export {
  // schemas
  text,
  multiVariableText,
  list,
  image,
  signature,
  svg,
  table,
  barcodes,
  line,
  rectangle,
  ellipse,
  dateTime,
  date,
  time,
  select,
  radioGroup,
  checkbox,
  spacer,
};

// Export utility functions
export { getDynamicHeightsForTable, getDynamicLayoutForTable } from './tables.js';
export { default as productList } from './productList/index.js';
export { btposPlugins } from './btpos.js';
export {
  barcodeFitWarning,
  gtinCheckOk,
  pickSymbology,
  resolveSymbology,
  MIN_BAR_MM,
  BARCODE_WARNINGS_KEY,
} from './btposBarcodeAuto.js';
export { BTPOS_FONTS } from './btposFonts.js';
export {
  LIST_SOURCES,
  LIST_SOURCE_LABEL,
  VAT_GROUP_COLUMNS,
  VAT_GROUP_SAMPLE,
  PAYMENT_LIST_COLUMNS,
  PAYMENT_LIST_SAMPLE,
  SALE_ITEM_SAMPLE,
  listSourceOfField,
  sampleListContent,
  sampleRowsForList,
  type ListSource,
} from './btposListSources.js';
export {
  growMultilineTextFields,
  neededHeightMm,
  textLineCount,
  type GrowSchema,
} from './btposGrowText.js';
export {
  DEFAULT_PRODUCT_COLUMNS,
  toTableCompatible,
  type ProductColumn,
  type ProductColumnAlign,
  type ProductListSchema,
} from './productList/toTableCompatible.js';
export { getDynamicLayoutForList } from './lists.js';
export {
  BUILT_IN_DYNAMIC_LAYOUT_SPLIT_UNITS,
  LIST_ITEM_SPLIT_UNIT,
  TABLE_BODY_SPLIT_UNIT,
  TEXT_LINE_SPLIT_UNIT,
  createListItemSplitRange,
  createTableBodySplitRange,
  createTextLineSplitRange,
  getListItemRange,
  getTableBodyRange,
  getTextLineRange,
  type BuiltInDynamicLayoutSplitUnit,
} from './splitRange.js';
