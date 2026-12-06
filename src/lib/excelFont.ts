import type ExcelJS from 'exceljs';
import { holdingCode, holdingName } from './asset-class';

/**
 * The firm's typeface for every generated workbook.
 *
 * Excel does not embed fonts; Perpetua ships with Microsoft Office, so a
 * recipient on Office sees it, and anyone without it gets Excel's substitute.
 */
export const EXCEL_FONT = 'Perpetua';

/** Body cells. */
export const EXCEL_BODY_SIZE = 11;
/** Panel and table headers (bold). */
export const EXCEL_HEADER_SIZE = 12;
/** Title banners (bold). */
export const EXCEL_TITLE_SIZE = 16;

/**
 * Sets Perpetua on every written cell of every worksheet, keeping each cell's
 * own size, weight, slant and colour; cells with no size get the body size.
 *
 * Run last, just before the workbook is serialised, so no builder can leave a
 * cell in Calibri by forgetting to name the font.
 */
export function applyWorkbookFont(wb: ExcelJS.Workbook): void {
  wb.eachSheet((sheet) => {
    sheet.eachRow({ includeEmpty: false }, (row) => {
      row.eachCell({ includeEmpty: true }, (cell) => {
        const font = cell.font ?? {};
        cell.font = { ...font, name: EXCEL_FONT, size: font.size ?? EXCEL_BODY_SIZE };
      });
    });
  });
}

/** The ticker line under a holding's name: smaller, and grey. */
const HOLDING_CODE_COLOR = 'FF595959';

/**
 * A holding as one cell, laid out like the screen and the PDFs: the company or
 * scheme name, then the ticker (or a fund's ISIN) on a second line, smaller and
 * grey. The cell needs `wrapText` and a row tall enough for two lines
 * (`HOLDING_ROW_HEIGHT`). With no known name it is the ticker alone.
 */
export function holdingRichText(
  symbol: string,
  name: string | null | undefined,
  font: Partial<ExcelJS.Font> = {},
  suffix?: string,
): ExcelJS.CellRichTextValue {
  const title = holdingName(symbol, name);
  const code = holdingCode(symbol);
  const head = suffix ? `${title} ${suffix}` : title;
  const base = { name: EXCEL_FONT, size: EXCEL_BODY_SIZE, ...font };
  const runs: ExcelJS.RichText[] = [{ text: head, font: base }];
  if (code !== title) {
    runs.push({
      text: `\n${code}`,
      font: { name: EXCEL_FONT, size: (base.size ?? EXCEL_BODY_SIZE) - 2.5, color: { argb: HOLDING_CODE_COLOR } },
    });
  }
  return { richText: runs };
}

/** Row height (points) that shows a `holdingRichText` cell's two lines. */
export const HOLDING_ROW_HEIGHT = 30;
