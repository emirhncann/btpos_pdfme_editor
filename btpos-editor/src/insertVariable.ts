// Değişkenler panelinden tıklanan değişkeni tasarıma yeni bir öğe olarak ekler.
// Saf fonksiyon: şablonu alır, yeni şablon döndürür.

type Mm = number;

export interface BtposVariable {
  key: string;
  label: string;
  kind: 'text' | 'table' | string;
  example?: string;
  columns?: readonly string[];
  hint?: string;
  sample?: string[][];
  insertAs?: 'qr';
}

type SchemaLike = {
  name: string;
  type: string;
  position: { x: Mm; y: Mm };
  width: Mm;
  height: Mm;
};

type TemplateLike = {
  schemas: SchemaLike[][];
  basePdf: unknown;
};

type PluginLike = { propPanel?: { defaultSchema?: Record<string, unknown> } };
type PluginsLike = Record<string, PluginLike | undefined>;

const TABLE_HEADS: Record<string, string[]> = {
  vat_groups: ['KDV %', 'Matrah', 'KDV', 'Toplam'],
  payment_list: ['Ödeme', 'Tutar', 'Banka'],
  sale_payments_table: ['Ödeme', 'Tutar'],
};

const AUTO_BARCODE_PLUGIN = 'Barkod (otomatik)';
const PRODUCT_LIST_PLUGIN = 'Ürün Listesi';

function clone<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T;
}

function defaultByType(plugins: PluginsLike, type: string): Record<string, unknown> | null {
  for (const p of Object.values(plugins)) {
    const d = p?.propPanel?.defaultSchema;
    if (d && d.type === type) return clone(d);
  }
  return null;
}

function defaultByLabel(plugins: PluginsLike, label: string): Record<string, unknown> | null {
  const d = plugins[label]?.propPanel?.defaultSchema;
  return d ? clone(d) : null;
}

function pageBox(basePdf: unknown): { width: Mm; height: Mm; top: Mm; right: Mm; bottom: Mm; left: Mm } {
  if (basePdf && typeof basePdf === 'object' && 'width' in basePdf) {
    const b = basePdf as { width: number; height: number; padding?: number[] };
    const [top = 0, right = 0, bottom = 0, left = 0] = Array.isArray(b.padding) ? b.padding : [];
    return { width: b.width, height: b.height, top, right, bottom, left };
  }
  return { width: 210, height: 297, top: 10, right: 10, bottom: 10, left: 10 };
}

function uniqueName(template: TemplateLike, base: string): string {
  const names = new Set(template.schemas.flat().map((s) => s.name));
  if (!names.has(base)) return base;
  for (let i = 2; ; i++) {
    const n = `${base}_${i}`;
    if (!names.has(n)) return n;
  }
}

function placeBelow(template: TemplateLike, pageIndex: number, height: Mm): { x: Mm; y: Mm } {
  const box = pageBox(template.basePdf);
  const page = template.schemas[pageIndex] ?? [];
  const bottom = page.reduce((m, s) => Math.max(m, (s.position?.y ?? 0) + (s.height ?? 0)), box.top);
  const y = page.length ? bottom + 1 : box.top;
  const maxY = Math.max(box.top, box.height - box.bottom - height);
  return { x: box.left, y: Math.min(y, maxY) };
}

export function buildVariableSchema(
  template: TemplateLike,
  v: BtposVariable,
  plugins: PluginsLike,
  pageIndex = 0,
): SchemaLike {
  const box = pageBox(template.basePdf);
  const contentWidth = Math.max(10, box.width - box.left - box.right);

  if (v.insertAs === 'qr') {
    const base = defaultByType(plugins, 'qrcode') ?? { type: 'qrcode' };
    const size = 25;
    return {
      ...base,
      type: 'qrcode',
      name: uniqueName(template, v.key),
      content: v.example || '',
      position: placeBelow(template, pageIndex, size),
      width: size,
      height: size,
    } as SchemaLike;
  }

  if (v.key === 'product.barcode') {
    const base = defaultByLabel(plugins, AUTO_BARCODE_PLUGIN) ?? defaultByType(plugins, 'ean13') ?? { type: 'ean13' };
    const width = Math.min(contentWidth, 40);
    const height = Math.min(15, Math.max(8, box.height / 3));
    return {
      ...base,
      type: String(base.type ?? 'ean13'),
      name: uniqueName(template, v.key),
      content: v.example || '8690000000012',
      position: placeBelow(template, pageIndex, height),
      width,
      height,
    } as SchemaLike;
  }

  if (v.kind === 'table') {
    if (v.key === 'sale_items') {
      const base =
        defaultByLabel(plugins, PRODUCT_LIST_PLUGIN) ?? defaultByType(plugins, 'product-list') ?? { type: 'product-list' };
      const height = Number(base.height) || 24;
      return {
        ...base,
        type: String(base.type ?? 'product-list'),
        name: uniqueName(template, 'sale_items'),
        position: placeBelow(template, pageIndex, height),
        width: contentWidth,
        height,
      } as SchemaLike;
    }
    const base = defaultByType(plugins, 'table') ?? { type: 'table' };
    let rows: unknown = Array.isArray(v.sample) ? v.sample : [];
    if (!Array.isArray(v.sample)) {
      try {
        rows = JSON.parse(String(v.example ?? '[]').replace(/,\s*\.\.\.\s*]$/, ']'));
      } catch {
        rows = [];
      }
    }
    const firstRow = Array.isArray(rows) && Array.isArray(rows[0]) ? (rows[0] as unknown[]) : [];
    const head = v.columns?.length ? [...v.columns] : TABLE_HEADS[v.key] ?? firstRow.map((_, i) => `Sütun ${i + 1}`);
    const cols = Math.max(1, head.length);
    const pct = Math.floor(1000 / cols) / 10;
    const rowCount = Array.isArray(rows) ? rows.length : 1;
    const height = Math.max(12, 6 + rowCount * 4);
    return {
      ...base,
      type: 'table',
      name: uniqueName(template, v.key),
      head,
      headWidthPercentages: head.map((_, i) =>
        i === cols - 1 ? Math.round((100 - pct * (cols - 1)) * 10) / 10 : pct,
      ),
      content: JSON.stringify(Array.isArray(rows) ? rows : []),
      position: placeBelow(template, pageIndex, height),
      width: contentWidth,
      height,
    } as SchemaLike;
  }

  const base = defaultByType(plugins, 'text') ?? { type: 'text' };
  const height = 6;
  return {
    ...base,
    type: 'text',
    name: uniqueName(template, v.key.replace(/\./g, '_')),
    content: `{${v.key}}`,
    readOnly: true,
    position: placeBelow(template, pageIndex, height),
    width: Math.min(contentWidth, 60),
    height,
    fontSize: 9,
    fontName: 'Roboto',
    alignment: 'left',
    verticalAlignment: 'middle',
  } as SchemaLike;
}

export function insertVariable<T extends TemplateLike>(
  template: T,
  v: BtposVariable,
  plugins: object,
  pageIndex = 0,
): { template: T; name: string } {
  const next = clone(template);
  if (!Array.isArray(next.schemas) || next.schemas.length === 0) {
    next.schemas = [[]] as T['schemas'];
  }
  const page = Math.min(Math.max(0, pageIndex), next.schemas.length - 1);
  const schema = buildVariableSchema(next, v, plugins as PluginsLike, page);
  const pageSchemas = [...(next.schemas[page] ?? []), schema];
  next.schemas[page] = pageSchemas as T['schemas'][number];
  return { template: next, name: schema.name };
}
