import { prepareStatement, type StatementTable } from '@/services/reconciliationEngine';
import { ACCEPTED_IMPORT_TYPES, readImportFile } from './import/readFile';

/**
 * Reads an uploaded holdings statement into a table of cell text, entirely
 * in the browser. The file is never uploaded: only the ISINs and tickers
 * read from it go to the server.
 *
 * Encodings, delimiters and workbook formats are the universal importer's
 * reader (import/readFile.ts), so a file that opens there opens here.
 */

export const ACCEPTED_STATEMENT_TYPES = ACCEPTED_IMPORT_TYPES;

export interface StatementFile {
  fileName: string;
  /** The worksheet the holdings were read from, for workbooks. */
  sheetName?: string;
  table: StatementTable;
}

export async function readStatementFile(file: File): Promise<StatementFile> {
  const read = await readImportFile(file);
  // The sheet whose header row maps the most fields: a broker workbook often
  // opens on a summary sheet with the holdings on the next one.
  let pick: StatementFile | null = null;
  let best = -1;
  for (const sheet of read.sheets) {
    const table = prepareStatement(sheet.grid);
    const score = (table.detected ? 1000 : 0) + table.rows.length;
    if (score > best) {
      best = score;
      pick = { fileName: file.name, sheetName: read.encoding === null ? sheet.name : undefined, table };
    }
  }
  if (!pick) throw new Error('The file is empty.');
  return pick;
}
