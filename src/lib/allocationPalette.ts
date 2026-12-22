/**
 * The allocation tables' label tints, shared by the holdings workbook and the
 * PDFs so a Sector or Market Cap line reads the same colour in both.
 *
 * Soft blues only, graded deepest for the largest line down to ice. Every one
 * is far lighter than the navy header band (the user's 2026-12-21 rule: navy
 * label fills merged into the header), and every one carries dark ink.
 * Hex without '#', the form ExcelJS takes; `rgb()` converts for jsPDF.
 */
export const SOFT_BLUE = {
  deep: 'B7CCE6',
  strong: 'C4D6EC',
  medium: 'D0DFF1',
  soft: 'DAE5F4',
  light: 'E2EBF7',
  pale: 'E9F0F9',
  faint: 'EEF4FB',
  wash: 'F3F7FC',
  /** Greyer blues for the fund and fixed-income lines, so they sit apart from the bands. */
  steel: 'CBD6E6',
  mist: 'DCE4EF',
  haze: 'E5EAF2',
  /** Unclassified: the palest tint, with muted text. */
  ice: 'F4F7FB',
} as const;

/** The rank grade: the largest sector deepest, eighth palest. Ninth and below take SECTOR_TAIL. */
export const SECTOR_GRADE: readonly string[] = [
  SOFT_BLUE.deep,
  SOFT_BLUE.strong,
  SOFT_BLUE.medium,
  SOFT_BLUE.soft,
  SOFT_BLUE.light,
  SOFT_BLUE.pale,
  SOFT_BLUE.faint,
  SOFT_BLUE.wash,
];
export const SECTOR_TAIL = SOFT_BLUE.ice;

/** Labels that say "no classification": they sit last and take the ice tint. */
const UNCLASSIFIED_LABELS = new Set(['unclassified', 'uncategorized', 'unknown', 'n/a', '-']);
export const isUnclassifiedLabel = (label: string) => UNCLASSIFIED_LABELS.has(label.trim().toLowerCase());

/**
 * Fill for each line of a table already sorted largest first: real lines take
 * the next rank on the grade, unclassified lines the ice tint wherever they sit.
 */
export function rankGrade(labels: readonly string[]): string[] {
  let rank = 0;
  return labels.map((l) => (isUnclassifiedLabel(l) ? SECTOR_TAIL : SECTOR_GRADE[rank++] ?? SECTOR_TAIL));
}

/** 'B7CCE6' -> [183, 204, 230], for jsPDF fills. */
export function rgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
