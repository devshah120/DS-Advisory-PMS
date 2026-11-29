import ExcelJS from 'exceljs';
import { prepareStatement, type StatementTable } from '@/services/reconciliationEngine';

/**
 * Reads an uploaded holdings statement into a table of cell text, entirely
 * in the browser. The file is never uploaded: only the ISINs and tickers
 * read from it go to the server.
 *
 * .csv/.txt are parsed here. .xlsx goes through exceljs, which the app
 * already ships for its exports. Legacy .xls is binary BIFF, which exceljs
 * cannot read. The user is asked to re-save it, not shown a garbled table.
 */

export const ACCEPTED_STATEMENT_TYPES = '.csv,.txt,.xlsx';

export interface StatementFile {
  fileName: string;
  /** The worksheet the holdings were read from, for workbooks. */
  sheetName?: string;
  table: StatementTable;
}

/** Splits delimited text into rows, honouring quotes ("Tata Motors, Ltd" stays one cell). */
export function parseDelimited(text: string, delimiter: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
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
  if (cell !== '' || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

/** The delimiter that splits the opening lines most consistently. */
function sniffDelimiter(text: string): string {
  const sample = text.split(/\r?\n/).filter((l) => l.trim()).slice(0, 25);
  let best = ',';
  let bestScore = -1;
  for (const d of [',', ';', '\t', '|']) {
    const counts = sample.map((l) => l.split(d).length - 1);
    const lines = counts.filter((c) => c > 0).length;
    const score = lines * 100 + Math.max(0, ...counts);
    if (score > bestScore) {
      bestScore = score;
      best = d;
    }
  }
  return best;
}

/** A cell's text as a person reads it. Formulas give their result, numbers stay unformatted. */
function cellText(cell: ExcelJS.Cell): string {
  const v = cell.value as unknown;
  if (v === null || v === undefined) return '';
  if (typeof v === 'number') return String(v);
  if (typeof v === 'string') return v;
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  if (typeof v === 'object') {
    const o = v as Record<string, unknown>;
    if ('result' in o) return o.result === undefined || o.result === null ? '' : String(o.result);
    if ('richText' in o && Array.isArray(o.richText)) return (o.richText as Array<{ text: string }>).map((r) => r.text).join('');
    if ('text' in o) return String(o.text);
    if ('error' in o) return '';
  }
  return cell.text ?? '';
}

function sheetGrid(sheet: ExcelJS.Worksheet): string[][] {
  const grid: string[][] = [];
  sheet.eachRow({ includeEmpty: true }, (row, rowNumber) => {
    const cells: string[] = [];
    for (let c = 1; c <= Math.max(row.cellCount, sheet.columnCount); c++) cells.push(cellText(row.getCell(c)));
    grid[rowNumber - 1] = cells;
  });
  return Array.from(grid, (r) => r ?? []);
}

export async function readStatementFile(file: File): Promise<StatementFile> {
  const name = file.name.toLowerCase();

  if (name.endsWith('.xls')) {
    throw new Error('Legacy .xls files cannot be read. Open the file in Excel and save it as .xlsx or .csv.');
  }

  if (name.endsWith('.xlsx')) {
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(await file.arrayBuffer());
    // The sheet whose header row maps the most fields: a broker workbook often
    // opens on a summary sheet with the holdings on the next one.
    const pick: { file: StatementFile | null; score: number } = { file: null, score: -1 };
    wb.eachSheet((sheet) => {
      const table = prepareStatement(sheetGrid(sheet));
      const score = (table.detected ? 1000 : 0) + table.rows.length;
      if (score > pick.score) {
        pick.score = score;
        pick.file = { fileName: file.name, sheetName: sheet.name, table };
      }
    });
    if (!pick.file) throw new Error('The workbook has no worksheets.');
    return pick.file;
  }

  // CSV and text exports. A UTF-8 BOM would otherwise glue itself to the first header.
  const text = (await file.text()).replace(/^﻿/, '');
  if (!text.trim()) throw new Error('The file is empty.');
  const grid = parseDelimited(text, sniffDelimiter(text));
  return { fileName: file.name, table: prepareStatement(grid) };
}
