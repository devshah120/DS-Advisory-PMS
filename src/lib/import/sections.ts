import { normalizeHeader } from '@/services/reconciliationEngine';
import { findHeaderRow, headerFingerprint, headerScore } from './headers';
import { toDecimal } from './clean';
import type { ImportTable, NoActionRule, SheetGrid, TableRow } from './types';

/**
 * Finding the tables in a sheet.
 *
 * Most files hold one table under a preamble. Two kinds hold several: an IBKR
 * activity statement, where every line starts with its section's name, and a
 * combined report that stacks sections with their own titles and headers. Each
 * section becomes its own table and the user picks one, so rows of two
 * layouts are never read together.
 */

const squash = (s: string) => s.replace(/[\s\u00a0]+/g, ' ').trim();
const filled = (row: string[]) => row.filter(Boolean);

function table(
  id: string,
  section: string | null,
  headerCells: string[],
  headerRow: number,
  body: TableRow[],
  impliedAction: NoActionRule | null = null,
): ImportTable {
  // Trailing blanks in the header are not columns unless the body fills them.
  let width = headerCells.length;
  while (width > 0 && !headerCells[width - 1] && !body.some((r) => r.cells[width - 1])) width -= 1;
  const headers = Array.from({ length: width }, (_, i) => headerCells[i] || `Column ${i + 1}`);
  return {
    id,
    section,
    headers,
    headerRow,
    rows: body.map((r) => ({ line: r.line, cells: Array.from({ length: width }, (_, i) => r.cells[i] ?? '') })),
    recognised: headerScore(headerCells),
    impliedAction,
  };
}

/* ── IBKR: a section name and Header/Data on every line ──────────────────── */

/** One row per position or order. The other rows are lots and fills of the same thing. */
const KEEP_DISCRIMINATOR = ['Summary', 'Order', 'Trade'];

function discriminated(grid: string[][]): ImportTable[] | null {
  const marked = grid.filter((r) => r.length > 2 && (r[1] === 'Header' || r[1] === 'Data')).length;
  if (marked < 2 || marked < grid.filter((r) => r.some(Boolean)).length * 0.5) return null;

  const groups: Array<{ name: string; header: string[]; row: number; body: TableRow[] }> = [];
  const current = new Map<string, (typeof groups)[number]>();
  grid.forEach((r, i) => {
    const [name, kind] = r;
    if (kind === 'Header') {
      const header = r.slice(2);
      const print = headerFingerprint(header);
      const same = groups.find((g) => g.name === name && headerFingerprint(g.header) === print);
      const g = same ?? { name, header, row: i, body: [] };
      if (!same) groups.push(g);
      current.set(name, g);
    } else if (kind === 'Data') {
      current.get(name)?.body.push({ line: i + 1, cells: r.slice(2) });
    }
  });

  return groups
    .filter((g) => g.body.length > 0)
    .map((g, i) => {
      const disc = g.header.findIndex((h) => normalizeHeader(h) === 'datadiscriminator');
      let body = g.body;
      if (disc >= 0) {
        const keep = KEEP_DISCRIMINATOR.find((k) => body.some((r) => r.cells[disc] === k));
        if (keep) body = body.filter((r) => r.cells[disc] === keep);
      }
      const implied: NoActionRule | null = /^dividends$/i.test(g.name) ? 'DIVIDEND' : /^trades$/i.test(g.name) ? 'SIGN' : null;
      return table(`d${i}`, g.name, g.header, g.row, body, implied);
    });
}

/* ── Stacked sections with their own headers ─────────────────────────────── */

const looksLikeHeader = (row: string[]) =>
  headerScore(row) >= 3 && filled(row).filter((c) => toDecimal(c) !== null).length === 0;

/** The section's title: the nearest short line just above its header. */
function titleAbove(grid: string[][], header: number, floor: number): string | null {
  for (let i = header - 1; i >= Math.max(floor, header - 3); i--) {
    const cells = [...new Set(filled(grid[i]))];
    if (cells.length === 0) continue;
    if (cells.length <= 2 && cells[0].length <= 80 && toDecimal(cells[0]) === null) return cells[0].replace(/[:\s]+$/, '');
    return null;
  }
  return null;
}

function stacked(grid: string[][]): ImportTable[] {
  const starts: number[] = [];
  let last = '';
  grid.forEach((row, i) => {
    if (!looksLikeHeader(row)) return;
    const print = headerFingerprint(row);
    // The same header again is a page break, dropped with the other repeats in parse.ts.
    if (print === last) return;
    starts.push(i);
    last = print;
  });
  if (starts.length < 2) return [];

  return starts
    .map((start, n) => {
      const next = starts[n + 1] ?? grid.length;
      const body: TableRow[] = [];
      for (let i = start + 1; i < next; i++) body.push({ line: i + 1, cells: grid[i] });
      // The next section's title belongs to the next section.
      while (n + 1 < starts.length && body.length && filled(body[body.length - 1].cells).length <= 2) body.pop();
      const section = titleAbove(grid, start, n === 0 ? 0 : starts[n - 1] + 1);
      const implied: NoActionRule | null = section && /^(cash )?dividends?\b/i.test(section) ? 'DIVIDEND' : null;
      return table(`s${start}`, section, grid[start], start, body, implied);
    })
    .filter((t) => t.rows.some((r) => filled(r.cells).length > 1));
}

/* ── One sheet ───────────────────────────────────────────────────────────── */

const clean = (sheet: SheetGrid) => sheet.grid.map((r) => r.map((c) => squash(c ?? '')));

/** Everything under one chosen header row, up to the next section's header. */
export function tableFromRow(sheet: SheetGrid, headerRow: number): ImportTable {
  const grid = clean(sheet);
  const header = grid[headerRow] ?? [];
  const print = headerFingerprint(header);
  const body: TableRow[] = [];
  for (let i = headerRow + 1; i < grid.length; i++) {
    if (looksLikeHeader(grid[i]) && headerFingerprint(grid[i]) !== print) break;
    body.push({ line: i + 1, cells: grid[i] });
  }
  return table(`r${headerRow}`, null, header, headerRow, body);
}

/** Every table in a sheet. The first is a guess at the one wanted: the most recognised columns, then the most rows. */
export function tablesIn(sheet: SheetGrid): ImportTable[] {
  const grid = clean(sheet);
  if (!grid.some((r) => r.some(Boolean))) return [];
  const sections = discriminated(grid) ?? stacked(grid);
  if (sections.length > 0) return sections;
  return [tableFromRow(sheet, findHeaderRow(grid).row)];
}

/** How usable a table is for an import. Picks the default sheet and section. */
export function tableScore(t: ImportTable): number {
  const name = t.section ?? '';
  const bonus = /open positions|holdings|positions|trades|transactions/i.test(name) ? 2 : 0;
  return (t.recognised + bonus) * 1000 + Math.min(t.rows.length, 999);
}
