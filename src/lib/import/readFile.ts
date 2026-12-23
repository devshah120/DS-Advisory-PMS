import ExcelJS from 'exceljs';
import { headerScore } from './headers';
import type { ReadFile, SheetGrid } from './types';

/**
 * Turns an uploaded file into grids of cell text, in the browser. The file
 * itself is never uploaded.
 *
 * The content decides how it is read, not the extension: Indian broker sites
 * often serve an HTML table or tab-separated text named .xls.
 */

export const ACCEPTED_IMPORT_TYPES = '.csv,.tsv,.txt,.xlsx,.xls';
export const MAX_IMPORT_BYTES = 15 * 1024 * 1024;

/* ── Text ────────────────────────────────────────────────────────────────── */

export function decodeText(bytes: Uint8Array): { text: string; encoding: string } {
  if (bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) {
    return { text: new TextDecoder('utf-8').decode(bytes), encoding: 'UTF-8 (BOM)' };
  }
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return { text: new TextDecoder('utf-16le').decode(bytes), encoding: 'UTF-16' };
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return { text: new TextDecoder('utf-16be').decode(bytes), encoding: 'UTF-16' };
  try {
    return { text: new TextDecoder('utf-8', { fatal: true }).decode(bytes), encoding: 'UTF-8' };
  } catch {
    // Not UTF-8, so a single-byte Windows export. Windows-1252 covers Latin-1.
    return { text: new TextDecoder('windows-1252').decode(bytes), encoding: 'Windows-1252' };
  }
}

/** Splits delimited text into rows, honouring quotes ("Tata Motors, Ltd" stays one cell). */
export function parseDelimited(text: string, delimiter: string, maxRows = Infinity): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length && rows.length < maxRows; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i++;
        } else quoted = false;
      } else cell += ch;
      continue;
    }
    if (ch === '"' && cell.trim() === '') {
      quoted = true;
      cell = '';
    } else if (ch === delimiter) {
      row.push(cell);
      cell = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else cell += ch;
  }
  if (rows.length < maxRows && (cell !== '' || row.length > 0)) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

const DELIMITERS: Array<[string, string]> = [[',', 'comma'], [';', 'semicolon'], ['\t', 'tab'], ['|', 'pipe']];

/**
 * The delimiter under which the file looks most like a table: a header row of
 * known columns first, then the most rows of one shared width. Counting
 * characters alone picks the comma in "1,25,000.50" over the real tab.
 */
export function sniffDelimiter(text: string): { delimiter: string; name: string } {
  let best = { delimiter: ',', name: 'comma', score: -1 };
  for (const [delimiter, name] of DELIMITERS) {
    const grid = parseDelimited(text, delimiter, 80);
    const header = Math.max(0, ...grid.map((r) => headerScore(r.map((c) => c.trim()))));
    const widths = new Map<number, number>();
    for (const r of grid) if (r.length > 1) widths.set(r.length, (widths.get(r.length) ?? 0) + 1);
    const [width, rows] = [...widths].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0] ?? [0, 0];
    const score = header * 1000 + rows * 10 + Math.min(width, 9);
    if (score > best.score) best = { delimiter, name, score };
  }
  return best;
}

/* ── Workbooks ───────────────────────────────────────────────────────────── */

/** A cell's text as a person reads it. Formulas give their result, numbers stay unformatted. */
function cellText(cell: ExcelJS.Cell): string {
  const v = cell.value as unknown;
  if (v === null || v === undefined) return '';
  if (typeof v === 'number') return String(v);
  if (typeof v === 'string') return v;
  if (v instanceof Date) return isoDate(v);
  if (typeof v === 'object') {
    const o = v as Record<string, unknown>;
    if ('result' in o) {
      if (o.result instanceof Date) return isoDate(o.result);
      if (o.result && typeof o.result === 'object') return '';
      return o.result === undefined || o.result === null ? '' : String(o.result);
    }
    if ('richText' in o && Array.isArray(o.richText)) return (o.richText as Array<{ text: string }>).map((r) => r.text).join('');
    if ('text' in o) {
      const t = o.text as unknown;
      if (t && typeof t === 'object' && 'richText' in t) return (t as { richText: Array<{ text: string }> }).richText.map((r) => r.text).join('');
      return String(t);
    }
    if ('error' in o || 'formula' in o || 'sharedFormula' in o) return '';
  }
  return cell.text ?? '';
}

const isoDate = (d: Date) => (Number.isNaN(d.getTime()) ? '' : d.toISOString().slice(0, 10));

function exceljsGrid(sheet: ExcelJS.Worksheet): string[][] {
  const grid: string[][] = [];
  sheet.eachRow({ includeEmpty: true }, (row, rowNumber) => {
    const cells: string[] = [];
    for (let c = 1; c <= Math.max(row.cellCount, sheet.columnCount); c++) {
      const cell = row.getCell(c);
      // A merged title repeats across every cell it covers. Only its first cell holds it.
      cells.push(cell.isMerged && cell.master !== cell ? '' : cellText(cell));
    }
    grid[rowNumber - 1] = cells;
  });
  return Array.from(grid, (r) => r ?? []);
}

/** Legacy .xls and HTML tables, through SheetJS. Loaded only when one is opened. */
async function sheetjsGrids(bytes: Uint8Array | string): Promise<SheetGrid[]> {
  const XLSX = await import('xlsx');
  // raw: text stays text. Left to itself the HTML reader turns 04/09/2026 into April.
  const wb = typeof bytes === 'string' ? XLSX.read(bytes, { type: 'string', raw: true }) : XLSX.read(bytes, { type: 'array', cellNF: true });
  return wb.SheetNames.map((name) => {
    const ws = wb.Sheets[name];
    const grid: string[][] = [];
    if (ws['!ref']) {
      const range = XLSX.utils.decode_range(ws['!ref']);
      for (let r = 0; r <= range.e.r; r++) {
        const row: string[] = [];
        for (let c = 0; c <= range.e.c; c++) {
          const cell = ws[XLSX.utils.encode_cell({ r, c })];
          if (!cell || cell.v === undefined || cell.v === null || cell.t === 'e') row.push('');
          else if (cell.t === 'n' && cell.z && XLSX.SSF.is_date(String(cell.z))) {
            const p = XLSX.SSF.parse_date_code(cell.v as number);
            row.push(p ? `${p.y}-${String(p.m).padStart(2, '0')}-${String(p.d).padStart(2, '0')}` : String(cell.v));
          } else row.push(String(cell.v));
        }
        grid.push(row);
      }
    }
    return { name, grid };
  });
}

/* ── Entry point ─────────────────────────────────────────────────────────── */

export async function readBytes(bytes: Uint8Array, fileName: string): Promise<ReadFile> {
  const isZip = bytes[0] === 0x50 && bytes[1] === 0x4b;
  const isBiff = bytes[0] === 0xd0 && bytes[1] === 0xcf && bytes[2] === 0x11 && bytes[3] === 0xe0;
  const workbook = (sheets: SheetGrid[]): ReadFile => {
    const used = sheets.filter((s) => s.grid.some((r) => r.some((c) => c.trim())));
    if (used.length === 0) throw new Error('The workbook is empty.');
    return { fileName, sheets: used, encoding: null, delimiter: null };
  };

  if (isZip) {
    try {
      const wb = new ExcelJS.Workbook();
      await wb.xlsx.load(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer);
      const sheets: SheetGrid[] = [];
      wb.eachSheet((s) => sheets.push({ name: s.name, grid: exceljsGrid(s) }));
      if (sheets.length) return workbook(sheets);
    } catch {
      // Some broker workbooks carry parts exceljs refuses. SheetJS is more forgiving.
    }
    try {
      return workbook(await sheetjsGrids(bytes));
    } catch {
      throw new Error('The workbook could not be opened. It may be damaged or password-protected.');
    }
  }
  if (isBiff) {
    try {
      return workbook(await sheetjsGrids(bytes));
    } catch {
      throw new Error('The workbook could not be opened. If it asks for a password in Excel, save a copy without one.');
    }
  }
  if (bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46) {
    throw new Error('This is a PDF. Export the statement as CSV or Excel.');
  }

  const { text, encoding } = decodeText(bytes);
  if (!text.trim()) throw new Error('The file is empty.');
  if (/^\s*(<!doctype|<html|<\?xml|<table|<meta|<head|<style)/i.test(text)) {
    if (!/<table|<Workbook/i.test(text)) throw new Error('This is a web page with no table in it. Download the export again.');
    return workbook(await sheetjsGrids(text));
  }

  // Excel's own "sep=;" first line names the delimiter outright.
  const sep = /^sep=(.)\r?\n/i.exec(text);
  const body = sep ? text.slice(sep[0].length) : text;
  const sniffed = sniffDelimiter(body);
  const delimiter = sep ? sep[1] : sniffed.delimiter;
  const grid = parseDelimited(body, delimiter);
  // Keeps line numbers true to the file.
  if (sep) grid.unshift(['']);
  return {
    fileName,
    sheets: [{ name: fileName, grid }],
    encoding,
    delimiter: DELIMITERS.find(([d]) => d === delimiter)?.[1] ?? delimiter,
  };
}

export async function readImportFile(file: File): Promise<ReadFile> {
  if (file.size > MAX_IMPORT_BYTES) throw new Error('The file is larger than 15 MB. Split the date range and upload it in parts.');
  return readBytes(new Uint8Array(await file.arrayBuffer()), file.name);
}
