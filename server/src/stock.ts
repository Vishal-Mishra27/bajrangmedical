import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import * as XLSX from 'xlsx';
import { stockItemSchema, type StockItemSchemaInput } from './schemas.js';
import type { PublishedItemRecord, StockItemRecord } from './store/types.js';

const MAX_IMPORT_ROWS = 10_000;
const MAX_IMPORT_BYTES = 5 * 1024 * 1024;

export interface ImportRowError {
  row: number;
  message: string;
}

export interface ImportPreview {
  headers: string[];
  totalRows: number;
  validRows: StockItemSchemaInput[];
  errors: ImportRowError[];
  preview: Array<{ row: number } & StockItemSchemaInput>;
}

const HEADER_ALIASES: Record<keyof StockItemSchemaInput, string[]> = {
  brand: ['brand', 'brandname', 'medicine', 'medicinename', 'item', 'itemname', 'product', 'productname'],
  salt: ['salt', 'composition', 'saltcomposition', 'generic', 'genericname'],
  strength: ['strength', 'dosage', 'dose'],
  form: ['form', 'dosageform', 'type'],
  pack: ['pack', 'packsize', 'packing', 'unit', 'strip'],
  manufacturer: ['manufacturer', 'mfg', 'company', 'manufacturername'],
  quantity: ['quantity', 'qty', 'stock', 'stockqty', 'availableqty'],
  expiry: ['expiry', 'expirydate', 'expdate', 'validity', 'exp'],
  inStock: ['instock', 'availability', 'status', 'available'],
};

function normalizeHeader(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, '');
}

/** Neutralise spreadsheet formula injection before storing or exporting. */
export function escapeFormulaCell(value: string): string {
  return /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
}

function parseBoolean(value: string): boolean {
  const v = value.trim().toLowerCase();
  if (['', '1', 'true', 'yes', 'y', 'in stock', 'available', 'instock'].includes(v)) return true;
  if (['0', 'false', 'no', 'n', 'out of stock', 'unavailable', 'outofstock'].includes(v)) return false;
  return Boolean(v);
}

/** Returns the last valid day of a YYYY / YYYY-MM / YYYY-MM-DD expiry string. */
export function expiryEndDate(expiry: string): Date | null {
  if (!expiry) return null;
  const match = /^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?$/.exec(expiry.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = match[2] ? Number(match[2]) : 12;
  const day = match[3] ? Number(match[3]) : new Date(year, month, 0).getDate();
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const date = new Date(year, month - 1, day, 23, 59, 59, 999);
  return date.getFullYear() === year && date.getMonth() === month - 1 ? date : null;
}

export function isExpired(expiry: string, now = new Date()): boolean {
  const end = expiryEndDate(expiry);
  return end !== null && end < now;
}

function excelSerialToDate(serial: number): string {
  const parsed = XLSX.SSF.parse_date_code(serial);
  if (!parsed || !parsed.y || !parsed.m || !parsed.d) return '';
  return `${parsed.y}-${String(parsed.m).padStart(2, '0')}-${String(parsed.d).padStart(2, '0')}`;
}

export function toPublishedItem(item: StockItemRecord): PublishedItemRecord {
  return {
    brand: item.brand,
    salt: item.salt,
    strength: item.strength,
    form: item.form,
    pack: item.pack,
    manufacturer: item.manufacturer,
    // Expired medicines are always published as out of stock.
    inStock: item.inStock && !isExpired(item.expiry),
  };
}

export function parseStockFile(buffer: Buffer, filename: string): ImportPreview {
  if (!/\.(xlsx|csv)$/i.test(filename)) {
    throw new Error('UNSUPPORTED_FILE');
  }
  if (buffer.length > MAX_IMPORT_BYTES) {
    throw new Error('FILE_TOO_LARGE');
  }
  const workbook = XLSX.read(buffer, { type: 'buffer', raw: true });
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  if (!sheet) throw new Error('EMPTY_FILE');
  const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '', blankrows: false });
  if (rows.length === 0) throw new Error('EMPTY_FILE');
  const headerRow = (rows[0] ?? []).map((h) => normalizeHeader(String(h ?? '')));
  const headers = (rows[0] ?? []).map((h) => String(h ?? ''));

  const columnFor = {} as Partial<Record<keyof StockItemSchemaInput, number>>;
  for (const [field, aliases] of Object.entries(HEADER_ALIASES) as Array<[keyof StockItemSchemaInput, string[]]>) {
    columnFor[field] = headerRow.findIndex((h) => aliases.includes(h));
    if (columnFor[field] === -1) delete columnFor[field];
  }
  const errors: ImportRowError[] = [];
  for (const required of ['brand', 'strength', 'form'] as const) {
    if (columnFor[required] === undefined) {
      errors.push({ row: 1, message: `Missing required column: ${required}` });
    }
  }
  const dataRows = rows.slice(1);
  if (dataRows.length > MAX_IMPORT_ROWS) {
    errors.push({ row: 1, message: `File exceeds maximum of ${MAX_IMPORT_ROWS} rows` });
    return { headers, totalRows: dataRows.length, validRows: [], errors, preview: [] };
  }
  if (errors.length) {
    return { headers, totalRows: dataRows.length, validRows: [], errors, preview: [] };
  }

  const validRows: StockItemSchemaInput[] = [];
  const preview: ImportPreview['preview'] = [];
  const seen = new Set<string>();

  dataRows.forEach((cells, index) => {
    const row = index + 2; // Excel-style 1-based row including header
    const get = (field: keyof StockItemSchemaInput) => {
      const col = columnFor[field];
      return col === undefined ? '' : escapeFormulaCell(String(cells[col] ?? '').trim());
    };
    const rawInStock = get('inStock');
    const expiryCell = columnFor.expiry === undefined ? '' : cells[columnFor.expiry];
    const candidate = {
      brand: get('brand'),
      salt: get('salt'),
      strength: get('strength'),
      form: get('form'),
      pack: get('pack'),
      manufacturer: get('manufacturer'),
      quantity: get('quantity') || 0,
      expiry: typeof expiryCell === 'number' ? excelSerialToDate(expiryCell) : get('expiry'),
      inStock: rawInStock ? parseBoolean(rawInStock) : true,
    };
    const parsed = stockItemSchema.safeParse(candidate);
    if (!parsed.success) {
      errors.push({ row, message: parsed.error.issues.map((i) => `${i.path.join('.') || 'row'}: ${i.message}`).join('; ') });
      return;
    }
    const key = [parsed.data.brand, parsed.data.strength, parsed.data.form, parsed.data.pack]
      .map((v) => v.toLowerCase()).join('|');
    if (seen.has(key)) {
      errors.push({ row, message: 'Duplicate item within file (brand + strength + form + pack)' });
      return;
    }
    seen.add(key);
    validRows.push(parsed.data);
    if (preview.length < 50) preview.push({ row, ...parsed.data });
  });

  return { headers, totalRows: dataRows.length, validRows, errors, preview };
}

function wrapText(text: string, maxWidth: number, font: { widthOfTextAtSize: (t: string, size: number) => number }, size: number): string[] {
  const words = (text || '-').split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(next, size) <= maxWidth || !current) {
      current = next;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export async function generateStockPdf(
  items: PublishedItemRecord[],
  updatedOn: string | null,
  shopName: string,
): Promise<Buffer> {
  const pdf = await PDFDocument.create();
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const ink = rgb(16 / 255, 36 / 255, 31 / 255);
  const pine = rgb(14 / 255, 79 / 255, 66 / 255);
  const mint = rgb(220 / 255, 239 / 255, 231 / 255);
  const danger = rgb(180 / 255, 35 / 255, 24 / 255);
  const cols = [
    { label: 'Brand', x: 36, w: 120 },
    { label: 'Salt / Composition', x: 158, w: 135 },
    { label: 'Strength', x: 295, w: 52 },
    { label: 'Form', x: 349, w: 52 },
    { label: 'Pack', x: 403, w: 44 },
    { label: 'Manufacturer', x: 449, w: 68 },
    { label: 'Status', x: 519, w: 55 },
  ];
  const lineHeight = 10;
  let page = pdf.addPage([595.28, 841.89]);
  let y = 805;

  const header = () => {
    page.drawRectangle({ x: 36, y: y - 18, width: 538, height: 18, color: mint });
    for (const c of cols) {
      page.drawText(c.label, { x: c.x + 3, y: y - 13, size: 8, font: bold, color: ink });
    }
    y -= 24;
  };

  page.drawText(shopName.slice(0, 90), { x: 36, y, size: 16, font: bold, color: pine });
  y -= 20;
  page.drawText(
    `Medicine stock availability  |  Updated on: ${updatedOn ? new Date(updatedOn).toLocaleDateString('en-IN') : 'Not published yet'}`,
    { x: 36, y, size: 9, font: regular, color: ink },
  );
  y -= 24;
  header();

  if (items.length === 0) {
    page.drawText('No stock published yet.', { x: 36, y, size: 10, font: regular, color: ink });
  } else {
    for (const item of items) {
      if (y < 55) {
        page = pdf.addPage([595.28, 841.89]);
        y = 805;
        header();
      }
      const values = [
        item.brand, item.salt, item.strength, item.form, item.pack, item.manufacturer,
        item.inStock ? 'In stock' : 'Out of stock',
      ];
      const cellLines = cols.map((c, i) => wrapText(values[i], c.w - 6, regular, 8));
      const rowHeight = Math.max(...cellLines.map((l) => l.length)) * lineHeight + 5;
      cols.forEach((c, i) => {
        cellLines[i].forEach((line, index) => {
          page.drawText(line, {
            x: c.x + 3,
            y: y - 11 - index * lineHeight,
            size: 8,
            font: i === 6 ? bold : regular,
            color: i === 6 && !item.inStock ? danger : ink,
          });
        });
      });
      y -= rowHeight;
      page.drawLine({ start: { x: 36, y }, end: { x: 574, y }, thickness: 0.5, color: mint });
    }
  }

  return Buffer.from(await pdf.save());
}
