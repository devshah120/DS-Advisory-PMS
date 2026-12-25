import { jsPDF } from 'jspdf';
import type { CellDef, CellHookData, Styles } from 'jspdf-autotable';
import { holdingCode, holdingName } from './asset-class';
import { clampZero, formatPct } from './utils';

/**
 * The firm's PDF furniture — the masthead, the identity block, the footer and
 * the page stamps — shared by every client-facing document the app emits.
 *
 * Extracted from `performancePdf.ts`, which drew all of this privately. The
 * Performance Summary was the only PDF for a while, so keeping its chrome
 * inside it cost nothing; now that the Review Pack and the Risk Report are also
 * documents a client receives, a private copy in each would be three
 * independently-drifting versions of the firm's letterhead. A client who
 * receives a review pack and a risk report in the same email must not be able
 * to tell they came from different code.
 *
 * This module owns only the frame: colours, typeface, page geometry, and the
 * blocks that appear on every document regardless of subject. What goes INSIDE
 * the frame is each report's own business.
 *
 * Mirrored server-side in DS-Advisory-PMS-API/src/review-pack/pdf-chrome.ts.
 */

/* ── Palette ────────────────────────────────────────────────────────────────
 * A monochromatic navy scheme, as RGB triples (workbooks speak ARGB hex; jsPDF
 * speaks RGB). No gold, no royal blue, no red/green on figures: the sign of a
 * number carries its direction, not its colour. */

/** #1B365D — banner, table headers. */
export const NAVY: [number, number, number] = [27, 54, 93];
/** #EDF2F8 — KPI band and total/summary rows. */
export const LIGHT_NAVY: [number, number, number] = [237, 242, 248];
/** #F7F9FC — alternate-row tint on data tables. */
export const ZEBRA: [number, number, number] = [247, 249, 252];
/** #CBD5E1 — 0.5pt table and divider rules. */
export const BORDER: [number, number, number] = [203, 213, 225];
/** #0F172A — every figure and label. */
export const INK: [number, number, number] = [15, 23, 42];
/** #475569 — captions and secondary text only. */
export const MUTED: [number, number, number] = [71, 85, 105];
export const WHITE: [number, number, number] = [255, 255, 255];
/** Rule weight for every table border and divider. */
export const RULE_W = 0.5;

/*
 * Legacy names, mapped onto the navy scheme so the Risk Report and Review Pack
 * inherit it without each re-plumbing its imports.
 */
export const GOLD = NAVY;
export const GOLD_FILL = LIGHT_NAVY;
export const STONE = ZEBRA;
export const HAIRLINE = BORDER;
export const GREY = MUTED;
/** Status colours, kept for the Risk Report's limit flags only. */
export const DANGER: [number, number, number] = [176, 42, 42];
export const SUCCESS: [number, number, number] = [30, 116, 66];

/** A4 portrait in points, with the margin the firm's print setup implies. */
export const PAGE_W = 595.28;
export const PAGE_H = 841.89;
export const MARGIN = 40;
export const CONTENT_W = PAGE_W - MARGIN * 2;
/** Two panel columns with a gutter, mirroring the workbook's A/B | D/E layout. */
export const GUTTER = 16;
export const COL_W = (CONTENT_W - GUTTER) / 2;

/**
 * The CURRENT page's size. The furniture below reads it rather than the A4
 * portrait constants, so a landscape document (the tax schedules) gets a
 * banner and rules that span its own width. Identical to PAGE_W / PAGE_H on
 * a portrait page.
 */
const pageW = (doc: jsPDF) => doc.internal.pageSize.getWidth();
const pageH = (doc: jsPDF) => doc.internal.pageSize.getHeight();

export const FIRM_NAME = 'Orbit360';

/** The one line every document closes on. */
export const DISCLAIMER = 'Generated for informational and reporting purposes only.';

/* ── Typeface ───────────────────────────────────────────────────────────────
 * Perpetua, embedded in every document so it renders identically on every
 * machine. The TTFs are served from /public/fonts and fetched once per session;
 * `newDoc` refuses to build without them rather than quietly falling back to
 * Helvetica on a document that goes to a client. */

export const PDF_FONT = 'Perpetua';

type FontStyle = 'normal' | 'bold' | 'italic' | 'bolditalic';

const FONT_FILES: Record<FontStyle, string> = {
  normal: 'Perpetua.ttf',
  bold: 'Perpetua-Bold.ttf',
  italic: 'Perpetua-Italic.ttf',
  bolditalic: 'Perpetua-BoldItalic.ttf',
};

let fontData: Record<FontStyle, string> | null = null;
let fontLoad: Promise<void> | null = null;

function toBase64(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let bin = '';
  const CHUNK = 0x8000;
  for (let i = 0; i < bytes.length; i += CHUNK) {
    bin += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  }
  return btoa(bin);
}

/**
 * Fetches the Perpetua family once and caches it for every later document.
 * Every `download…Pdf` awaits this before building; a failed fetch rejects so
 * the caller's error toast fires instead of a Helvetica document going out.
 */
export function loadPdfFonts(): Promise<void> {
  if (fontData) return Promise.resolve();
  if (!fontLoad) {
    fontLoad = (async () => {
      const entries = await Promise.all(
        (Object.keys(FONT_FILES) as FontStyle[]).map(async (style) => {
          const res = await fetch(`/fonts/${FONT_FILES[style]}`);
          if (!res.ok) throw new Error(`Could not load ${FONT_FILES[style]} (${res.status})`);
          return [style, toBase64(await res.arrayBuffer())] as const;
        }),
      );
      fontData = Object.fromEntries(entries) as Record<FontStyle, string>;
    })().catch((err) => {
      fontLoad = null; // allow a retry on the next click
      throw err;
    });
  }
  return fontLoad;
}

function normaliseStyle(style: unknown): FontStyle {
  const s = String(style ?? 'normal').toLowerCase().replace(/[\s-]/g, '');
  if (s === 'bolditalic' || s === 'italicbold' || s === 'boldoblique') return 'bolditalic';
  if (s === 'bold') return 'bold';
  if (s === 'italic' || s === 'oblique') return 'italic';
  return 'normal';
}

/* ── Numbers ────────────────────────────────────────────────────────────── */

/**
 * Money, in the mandate's own currency and its own digit grouping, with the
 * symbol prepended. Used by the Risk Report and Review Pack.
 *
 * Indian statements group in lakh/crore, and a ₹1,24,50,000 rendered as
 * ₹12,450,000 is the kind of error a client notices immediately and an adviser
 * never does. Perpetua has no ₹ glyph, so INR reads "INR ".
 */
export function moneyFormatter(currency: string): (n: number) => string {
  const locale = currency === 'INR' ? 'en-IN' : 'en-US';
  const nf = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
  const prefix = currencyPrefix(currency);
  return (raw: number) => {
    const n = clampZero(raw, 0);
    // Parentheses for negatives, the accounting convention the workbooks use.
    const body = `${prefix}${nf.format(Math.abs(n))}`;
    return n < 0 ? `(${body})` : body;
  };
}

/**
 * Bare amounts — grouping only, no symbol, a plain leading minus. Used where
 * the page carries a single "All amounts in …" caption instead of repeating the
 * currency in every cell.
 */
export function amountFormatter(currency: string): (n: number) => string {
  const locale = currency === 'INR' ? 'en-IN' : 'en-US';
  const nf = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
  return (n: number) => {
    const rounded = Math.round(clampZero(n, 0));
    return rounded < 0 ? `-${nf.format(-rounded)}` : nf.format(rounded);
  };
}

/** The currency's prefix, in characters the PDF's font can actually draw. */
export function currencyPrefix(currency: string): string {
  if (currency === 'INR') return 'INR ';
  if (currency === 'USD') return '$';
  return `${currency} `;
}

export const pct = (v: number, dp = 2) => formatPct(v * 100, dp);

export const fmtDate = (d: Date | string) =>
  new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

/* ── Glyphs ─────────────────────────────────────────────────────────────── */

/**
 * Characters Perpetua cannot draw, rewritten to ones it can.
 *
 * The embedded font is Unicode (Identity-H), so dashes, curly quotes and the
 * ellipsis now render as themselves. What Perpetua lacks — arrows, and ₹ — is
 * mapped here; anything else outside its coverage becomes a visible "?" rather
 * than an empty box. Applied at every draw call by `newDoc`.
 */
const GLYPH_MAP: Array<[RegExp, string]> = [
  [/[→➡]/g, '->'],
  [/[←]/g, '<-'],
  [/₹/g, 'INR '],
  [/ /g, ' '],
];

/** Latin-1 plus the WinAnsi punctuation Perpetua covers. */
const DRAWABLE = /[^\x20-\x7E\xA0-\xFF‘’‚“”„•…€™–—−≤≥]/g;

export function ascii(text: string): string {
  let out = text;
  for (const [re, to] of GLYPH_MAP) out = out.replace(re, to);
  return out.replace(DRAWABLE, '?');
}

/** `ascii` applied through a string or an array of them, preserving shape. */
function asciiAny<T extends string | string[]>(text: T): T {
  return (Array.isArray(text) ? text.map(ascii) : ascii(text as string)) as T;
}

/**
 * A document set in Perpetua whose text primitives transcode on the way in.
 *
 * `setFont` is patched so that every family request — the reports' own
 * `setFont('helvetica', …)` calls and the `font: 'helvetica'` autoTable passes
 * internally — resolves to Perpetua in the requested style. That makes the
 * typeface structural rather than a convention each report must remember.
 *
 * Requires `loadPdfFonts()` to have resolved; throws otherwise.
 */
export function newDoc(orientation: 'portrait' | 'landscape' = 'portrait'): jsPDF {
  if (!fontData) {
    throw new Error('PDF fonts are not loaded: await loadPdfFonts() before building a document.');
  }
  const doc = new jsPDF({ unit: 'pt', format: 'a4', orientation });

  for (const style of Object.keys(FONT_FILES) as FontStyle[]) {
    doc.addFileToVFS(FONT_FILES[style], fontData[style]);
    doc.addFont(FONT_FILES[style], PDF_FONT, style);
  }

  const setFont = doc.setFont.bind(doc);
  (doc as any).setFont = (_family: string, style?: string, weight?: string | number) =>
    setFont(PDF_FONT, normaliseStyle(style ?? 'normal'), weight as any);
  doc.setFont(PDF_FONT, 'normal');

  const text = doc.text.bind(doc);
  (doc as any).text = (t: any, x: number, y: number, ...rest: any[]) =>
    text(typeof t === 'string' || Array.isArray(t) ? asciiAny(t) : t, x, y, ...rest);

  const split = doc.splitTextToSize.bind(doc);
  (doc as any).splitTextToSize = (t: any, w: number, ...rest: any[]) =>
    split(typeof t === 'string' ? ascii(t) : t, w, ...rest);

  return doc;
}

/**
 * Breaks text into lines no wider than `width`, measured at the size and style
 * it will be drawn in, and leaves the document set to them.
 *
 * `splitTextToSize` measures at whatever size happens to be current. The review
 * pack wrapped its commentary while the size was still the 7pt of a caption and
 * drew it at 9pt, so every line ran out through the side of its box.
 */
export function wrapText(
  doc: jsPDF,
  text: string,
  width: number,
  size: number,
  style: FontStyle = 'normal',
): string[] {
  doc.setFont(PDF_FONT, style);
  doc.setFontSize(size);
  return doc.splitTextToSize(text, width) as string[];
}

/* ── Furniture ──────────────────────────────────────────────────────────── */

/**
 * The navy masthead. The firm's name alone, with `docType` beneath it when the
 * document needs naming (Risk Report, Review Pack); the Performance Summary
 * omits it because its identity block carries the subject.
 */
export function drawBanner(doc: jsPDF, docType?: string): number {
  const h = 54;
  doc.setFillColor(...NAVY);
  doc.rect(0, 0, pageW(doc), h, 'F');

  const titleY = docType ? 26 : 32;
  doc.setFont(PDF_FONT, 'bold');
  doc.setFontSize(16);
  doc.setTextColor(...WHITE);
  doc.text(FIRM_NAME.toUpperCase(), MARGIN, titleY);

  doc.setFont(PDF_FONT, 'normal');
  doc.setFontSize(9);
  doc.setTextColor(...LIGHT_NAVY);
  if (docType) doc.text(docType, MARGIN, 41);
  doc.text('PRIVATE & CONFIDENTIAL', pageW(doc) - MARGIN, titleY, { align: 'right' });

  return h + 20;
}

/** jsPDF's own line spacing at the 14pt the subject's name is set in. */
const NAME_LINE_H = 14 * 1.15;

/**
 * Who the statement is for, when it was struck, and the window it covers.
 * The sub-line is wrapped rather than clipped.
 */
export function drawIdentity(
  doc: jsPDF,
  subject: string,
  asOf: Date,
  subLine: string,
  y: number,
  stamp = 'Statement as at',
): number {
  doc.setFont(PDF_FONT, 'normal');
  doc.setFontSize(10);
  doc.setTextColor(...MUTED);
  const stamped = `${stamp} ${fmtDate(asOf)}`;
  doc.text(stamped, pageW(doc) - MARGIN, y, { align: 'right' });

  // A long name wraps before it reaches the date.
  const nameW = pageW(doc) - MARGIN * 2 - doc.getTextWidth(stamped) - 16;
  const name = wrapText(doc, subject, nameW, 14, 'bold');
  doc.setTextColor(...INK);
  doc.text(name, MARGIN, y);

  let cursor = y + 15 + (name.length - 1) * NAME_LINE_H;

  const wrapped = wrapText(doc, subLine, pageW(doc) - MARGIN * 2, 10);
  doc.setTextColor(...MUTED);
  doc.text(wrapped, MARGIN, cursor);
  cursor += wrapped.length * 12;

  doc.setDrawColor(...BORDER);
  doc.setLineWidth(RULE_W);
  doc.line(MARGIN, cursor, pageW(doc) - MARGIN, cursor);

  return cursor + 16;
}

/**
 * Draws ₹ as vector strokes in the current draw colour, since Perpetua has no
 * rupee glyph. Returns the advance width. Only for the amounts caption and the
 * growth chart's title: figures never carry a currency mark.
 */
export function drawRupee(doc: jsPDF, x: number, baseline: number, size: number): number {
  const w = size * 0.5;
  const h = size * 0.66;
  const top = baseline - h;
  doc.setLineWidth(size * 0.06);
  doc.line(x, top, x + w, top);
  doc.line(x, top + h * 0.27, x + w, top + h * 0.27);
  // The bowl: off the top bar, round to the right, back to the left at mid-height…
  const p0x = x + w * 0.25;
  const p3x = x;
  const p3y = top + h * 0.54;
  doc.lines(
    [
      [w * 0.7, 0, w * 0.7, h * 0.54, p3x - p0x, p3y - top],
      // …then the leg, diagonally down to the baseline.
      [w * 0.85, baseline - p3y],
    ],
    p0x,
    top,
    [1, 1],
    'S',
    false,
  );
  return w + size * 0.12;
}

/**
 * The single right-aligned "All amounts in …" caption that replaces a currency
 * prefix on every figure. Returns the y below it.
 */
export function drawAmountsCaption(
  doc: jsPDF,
  currency: string,
  y: number,
  right?: number,
): number {
  right = right ?? pageW(doc) - MARGIN;
  const size = 9;
  doc.setFont(PDF_FONT, 'italic');
  doc.setFontSize(size);
  doc.setTextColor(...MUTED);
  doc.setDrawColor(...MUTED);

  if (currency === 'INR') {
    const head = 'All amounts in ';
    const tail = ' (Indian Rupees)';
    const glyphW = size * 0.62;
    const total = doc.getTextWidth(head) + glyphW + doc.getTextWidth(tail);
    let x = right - total;
    doc.text(head, x, y);
    x += doc.getTextWidth(head);
    drawRupee(doc, x + size * 0.06, y, size);
    x += glyphW;
    doc.text(tail, x, y);
  } else {
    const label = currency === 'USD' ? 'All amounts in $ (US Dollars)' : `All amounts in ${currency}`;
    doc.text(label, right, y, { align: 'right' });
  }
  return y + 8;
}

/**
 * The closing notes and the disclaimer, flowed under the content.
 *
 * Used by the Risk Report and Review Pack, whose notes are part of the
 * analysis. `currency` and `opts` are kept for call-site compatibility; the old
 * calculated-vs-recorded legend and units line are gone.
 */
export function drawFooter(
  doc: jsPDF,
  y: number,
  _currency: string,
  notes: string[],
  _opts: { legend?: boolean } = {},
): void {
  const lines: string[] = [...notes, DISCLAIMER];

  const wrapped = lines.flatMap((l) => wrapText(doc, l, pageW(doc) - MARGIN * 2, 8, 'italic'));
  const needed = wrapped.length * 10 + 20;

  let cursor = y + 14;
  if (cursor + needed > pageH(doc) - MARGIN) {
    doc.addPage();
    cursor = MARGIN + 10;
  }

  doc.setDrawColor(...BORDER);
  doc.setLineWidth(RULE_W);
  doc.line(MARGIN, cursor - 8, pageW(doc) - MARGIN, cursor - 8);

  doc.setTextColor(...MUTED);
  for (const line of wrapped) {
    doc.text(line, MARGIN, cursor);
    cursor += 10;
  }
}

/**
 * The bottom line of every page: `footer` (or the firm's name) on the left,
 * the page number on the right, under a hairline. Stamped once at the end when
 * the total is known; reads each page's own size so landscape pages stay true.
 */
export function stampPageNumbers(doc: jsPDF, footer?: string): void {
  const total = doc.getNumberOfPages();
  for (let i = 1; i <= total; i += 1) {
    doc.setPage(i);
    const w = doc.internal.pageSize.getWidth();
    const h = doc.internal.pageSize.getHeight();
    doc.setDrawColor(...BORDER);
    doc.setLineWidth(RULE_W);
    doc.line(MARGIN, h - 30, w - MARGIN, h - 30);
    doc.setFont(PDF_FONT, 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...MUTED);
    doc.text(`Page ${i} of ${total}`, w - MARGIN, h - 18, { align: 'right' });
    doc.text(footer ?? FIRM_NAME, MARGIN, h - 18);
  }
}

/**
 * A section rule with a title — the divider between blocks of a report.
 * Breaks to a new page when the remaining space could not hold the heading
 * plus at least a couple of rows of whatever follows it.
 */
export function drawSectionTitle(doc: jsPDF, title: string, y: number, minBodyH = 60): number {
  let cursor = y;
  if (cursor + minBodyH > pageH(doc) - MARGIN - 30) {
    doc.addPage();
    cursor = MARGIN + 10;
  }

  doc.setFont(PDF_FONT, 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...NAVY);
  doc.text(title.toUpperCase(), MARGIN, cursor);

  doc.setDrawColor(...NAVY);
  doc.setLineWidth(1);
  doc.line(MARGIN, cursor + 5, MARGIN + 28, cursor + 5);

  return cursor + 18;
}

/** Slugifies a subject and a qualifier into a filename stem. */
export function fileSlug(subject: string, kind: string, asOf: Date): string {
  const name = subject.replace(/[^\w]+/g, '_').replace(/^_|_$/g, '').toLowerCase();
  return `${name}-${kind}-${asOf.toISOString().slice(0, 10)}`;
}

// ── Holding cells: the name leads, the ticker sits small beneath ─────────────

/** Point size of the ticker line under a holding's name. */
const HOLDING_CODE_SIZE = 6.5;
/** Space between the name's last line and the ticker. */
const HOLDING_CODE_GAP = 1.5;

/** An autoTable cell that carries the ticker for `drawHoldingCode` to print. */
type HoldingCellDef = CellDef & { holdingCode?: string };

/**
 * A table cell for a holding, laid out like the screen: the company or scheme
 * name ("Senores Pharmaceuticals Ltd.") in the cell's own font, with the
 * ticker ("SENORES") or a fund's ISIN set small and muted beneath it.
 *
 * The cell's bottom padding grows by one small line to make room; the ticker
 * itself is drawn by `drawHoldingCode`, which the table must call from its
 * `didDrawCell` hook. `pad` is the table's normal cell padding for this cell.
 */
export function holdingCell(
  symbol: string,
  name: string | null | undefined,
  pad: { top: number; bottom: number; left: number; right: number },
  opts: { suffix?: string; styles?: Partial<Styles> } = {},
): HoldingCellDef {
  const title = holdingName(symbol, name);
  const code = holdingCode(symbol);
  const showCode = code !== title;
  return {
    content: opts.suffix ? `${title} ${opts.suffix}` : title,
    styles: {
      ...opts.styles,
      cellPadding: showCode ? { ...pad, bottom: pad.bottom + HOLDING_CODE_SIZE + HOLDING_CODE_GAP } : pad,
    },
    holdingCode: showCode ? code : undefined,
  };
}

/** `didDrawCell` hook for tables built with `holdingCell`. Safe on any cell. */
export function drawHoldingCode(data: CellHookData): void {
  const code = (data.cell.raw as HoldingCellDef | null)?.holdingCode;
  if (!code || data.section !== 'body') return;
  const doc = data.doc as jsPDF;
  const baseBottom = data.cell.padding('bottom') - HOLDING_CODE_SIZE - HOLDING_CODE_GAP;
  doc.setFont(PDF_FONT, 'normal');
  doc.setFontSize(HOLDING_CODE_SIZE);
  doc.setTextColor(...MUTED);
  doc.text(code, data.cell.x + data.cell.padding('left'), data.cell.y + data.cell.height - baseBottom - 1);
}
