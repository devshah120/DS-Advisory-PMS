import Decimal from 'decimal.js-light';
import { CURRENCIES, type DateFormat, type DateReading } from './types';

/**
 * Reading one cell: numbers, dates, currencies, ISINs and symbols as brokers
 * print them. Every function returns null for "not there", never zero.
 */

/* ── Numbers ─────────────────────────────────────────────────────────────── */

const CURRENCY_TOKENS =
  /US\$|S\$|HK\$|[₹$€£¥]|\bRs\.?(?=\s|\d|-|\(|$)|\b(?:INR|USD|EUR|GBP|GBX|JPY|SGD|AED|CHF|HKD)\b/gi;
const PLACEHOLDER = /^(?:[-–—]+|n\/?a|#n\/a|nil|null|none|nan)$/i;

/**
 * A figure as printed, as an exact decimal. Handles "1,25,000.50",
 * "$125,000.50", "(500.00)", "12-", "500.00 DR", "1.250,50" and "1.2E+3".
 */
export function toDecimal(raw: string | number | null | undefined): Decimal | null {
  if (raw === null || raw === undefined) return null;
  let s = String(raw).replace(/[\s\u00a0\u2007\u202f]+/g, ' ').trim();
  if (!s || PLACEHOLDER.test(s)) return null;

  let negative = false;
  const flag = /\s*\b(DR|CR)\.?$/i.exec(s) ?? /(?<=\d)(DR|CR)\.?$/i.exec(s);
  if (flag) {
    negative = flag[1].toUpperCase() === 'DR';
    s = s.slice(0, flag.index).trim();
  }
  s = s.replace(CURRENCY_TOKENS, '').replace(/\s/g, '').replace(/[−–]/g, '-');
  if (/^\(.*\)$/.test(s)) {
    negative = !negative;
    s = s.slice(1, -1);
  }
  if (/-$/.test(s)) {
    negative = !negative;
    s = s.slice(0, -1);
  }
  if (/^[+-]/.test(s)) {
    if (s[0] === '-') negative = !negative;
    s = s.slice(1);
  }

  // A decimal comma: "1.250,50", or a lone comma not followed by a group of three.
  if (/^\d{1,3}(?:\.\d{3})+,\d+$/.test(s)) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^\d+,(?:\d{1,2}|\d{4,})$/.test(s)) s = s.replace(',', '.');
  else s = s.replace(/,/g, '');

  if (!/^(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(s)) return null;
  const d = new Decimal(s);
  return negative ? d.negated() : d;
}

export const toNumber = (d: Decimal | null): number | null => (d === null ? null : d.toNumber());

/* ── Dates ───────────────────────────────────────────────────────────────── */

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const monthOf = (s: string) => MONTHS.indexOf(s.slice(0, 3).toLowerCase()) + 1;
const fullYear = (y: string) => (y.length === 2 ? 2000 + Number(y) : Number(y));

function day(y: number, m: number, d: number): string | null {
  if (y < 1980 || y > 2100) return null;
  const date = new Date(Date.UTC(y, m - 1, d));
  // Refuses 31-02-2026 rather than rolling it into March.
  if (date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) return null;
  return date.toISOString().slice(0, 10);
}

/** Excel's day count, from 1899-12-30. */
export function excelSerial(n: number): string | null {
  if (!Number.isFinite(n) || n < 29221 || n > 73415) return null;
  return new Date(Math.floor(n - 25569) * 86_400_000).toISOString().slice(0, 10);
}

const NUMERIC_DATE = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4}|\d{2})(?!\d)/;

/**
 * Whether 04/09/2026 is 4 September or 9 April, settled by any date in the
 * file with a number above 12. A file with none follows its currency: month
 * first for dollars, day first for everything else.
 */
export function readDateOrder(samples: string[], currency: string): DateReading {
  let dayFirst = false;
  let monthFirst = false;
  let seen = false;
  for (const s of samples) {
    const m = NUMERIC_DATE.exec(s.trim());
    if (!m) continue;
    seen = true;
    if (Number(m[1]) > 12) dayFirst = true;
    if (Number(m[2]) > 12) monthFirst = true;
  }
  const fallback = currency === 'USD' ? 'MDY' : 'DMY';
  const order = dayFirst === monthFirst ? fallback : dayFirst ? 'DMY' : 'MDY';
  return { order, ambiguous: seen && !dayFirst && !monthFirst, conflict: dayFirst && monthFirst };
}

/** A date cell as YYYY-MM-DD. A time, or "as of 01/12/2026", after it is ignored. */
export function parseDate(raw: string | null | undefined, format: DateFormat, order: 'DMY' | 'MDY'): string | null {
  const s = (raw ?? '').replace(/[\s\u00a0]+/g, ' ').trim();
  if (!s) return null;

  if (/^\d{5}(?:\.\d+)?$/.test(s)) return format === 'EXCEL' || format === 'AUTO' ? excelSerial(Number(s)) : null;
  if (format === 'EXCEL') {
    // A workbook's true date cells arrive already read as ISO.
    const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
    return iso ? day(+iso[1], +iso[2], +iso[3]) : null;
  }

  let m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?!\d)/.exec(s);
  if (m) return day(+m[1], +m[2], +m[3]);
  m = /^(\d{4})(\d{2})(\d{2})(?!\d)/.exec(s);
  if (m) return day(+m[1], +m[2], +m[3]);

  m = /^(\d{1,2})(?:st|nd|rd|th)?[-/. ]([A-Za-z]{3,9})[-/., ]+(\d{4}|\d{2})(?!\d)/.exec(s);
  if (m && monthOf(m[2])) return day(fullYear(m[3]), monthOf(m[2]), +m[1]);
  m = /^([A-Za-z]{3,9})[-/. ](\d{1,2})(?:st|nd|rd|th)?[-/., ]+(\d{4}|\d{2})(?!\d)/.exec(s);
  if (m && monthOf(m[1])) return day(fullYear(m[3]), monthOf(m[1]), +m[2]);

  m = NUMERIC_DATE.exec(s);
  if (!m) return null;
  const use = format === 'MM/DD/YYYY' ? 'MDY' : format === 'AUTO' ? order : 'DMY';
  return use === 'MDY' ? day(fullYear(m[3]), +m[1], +m[2]) : day(fullYear(m[3]), +m[2], +m[1]);
}

/* ── Currency ────────────────────────────────────────────────────────────── */

const CURRENCY_ALIASES: Record<string, string> = {
  '₹': 'INR', RS: 'INR', 'RS.': 'INR', RUPEE: 'INR', RUPEES: 'INR', 'INDIAN RUPEE': 'INR',
  $: 'USD', US$: 'USD', 'US DOLLAR': 'USD', DOLLAR: 'USD', DOLLARS: 'USD',
  '€': 'EUR', EURO: 'EUR', '£': 'GBP', STG: 'GBP', '¥': 'JPY', YEN: 'JPY', S$: 'SGD', HK$: 'HKD', DHS: 'AED',
};

export interface CurrencyReading {
  code: string;
  /** Quoted in pence: divide by 100. */
  pence: boolean;
}

/** Case matters once: "GBp" is pence and "GBP" is pounds. */
export function readCurrency(raw: string): CurrencyReading | null {
  const s = raw.trim();
  if (s === 'GBp' || /^(GBX|PENCE)$/i.test(s)) return { code: 'GBP', pence: true };
  const up = s.toUpperCase();
  if ((CURRENCIES as readonly string[]).includes(up)) return { code: up, pence: false };
  return CURRENCY_ALIASES[up] ? { code: CURRENCY_ALIASES[up], pence: false } : null;
}

/* ── ISIN ────────────────────────────────────────────────────────────────── */

const ISIN_SHAPE = /^[A-Z]{2}[A-Z0-9]{9}\d$/;

/** The ISO 6166 check digit (Luhn over the letters written as numbers). */
export function isinCheckDigitOk(isin: string): boolean {
  const digits = [...isin].map((c) => (/\d/.test(c) ? c : String(c.charCodeAt(0) - 55))).join('');
  let sum = 0;
  for (let i = digits.length - 1, alt = false; i >= 0; i--, alt = !alt) {
    let n = Number(digits[i]);
    if (alt && (n *= 2) > 9) n -= 9;
    sum += n;
  }
  return sum % 10 === 0;
}

/** The ISIN in a cell, upper-cased. `bad` is set when it has the shape but fails its check digit. */
export function readIsin(raw: string | null | undefined): { isin: string | null; bad: string | null } {
  const s = (raw ?? '').toUpperCase().replace(/[\s\u00a0-]/g, '');
  if (!ISIN_SHAPE.test(s)) return { isin: null, bad: null };
  return isinCheckDigitOk(s) ? { isin: s, bad: null } : { isin: null, bad: s };
}

/* ── Exchanges and symbols ───────────────────────────────────────────────── */

export interface ExchangeInfo {
  code: string;
  currency: string;
  suffix: string;
}

const EXCHANGES: Array<[RegExp, ExchangeInfo]> = [
  [/^(NSE|NSEEQ|XNSE|NATIONALSTOCKEXCHANGE|NSECM|NSECASH)/, { code: 'NSE', currency: 'INR', suffix: '.NS' }],
  [/^(BSE|BSEEQ|XBOM|BOMBAYSTOCKEXCHANGE|BSECM|BSECASH)/, { code: 'BSE', currency: 'INR', suffix: '.BO' }],
  [/^(NASDAQ|NYSE|AMEX|ARCA|BATS|XNAS|XNYS|XASE|ARCX|IEX|NMS|NYQ)/, { code: 'US', currency: 'USD', suffix: '' }],
  [/^(LSE|XLON|LONDON|LSEETF)/, { code: 'LSE', currency: 'GBP', suffix: '.L' }],
  [/^(TSE|TSEJ|JPX|XTKS|TOKYO)/, { code: 'TSE', currency: 'JPY', suffix: '.T' }],
  [/^(SGX|XSES|SINGAPORE)/, { code: 'SGX', currency: 'SGD', suffix: '.SI' }],
  [/^(HKEX|SEHK|XHKG|HONGKONG)/, { code: 'HKEX', currency: 'HKD', suffix: '.HK' }],
  [/^(SIX|EBS|XSWX|SWX)/, { code: 'SIX', currency: 'CHF', suffix: '.SW' }],
];

export function readExchange(raw: string | null | undefined): ExchangeInfo | null {
  const s = (raw ?? '').toUpperCase().replace(/[^A-Z]/g, '');
  if (!s) return null;
  return EXCHANGES.find(([re]) => re.test(s))?.[1] ?? null;
}

/** Futures, options, currency and commodity segments. Orbit360 books cash holdings only. */
export function isDerivative(...cells: Array<string | null>): boolean {
  return cells.some((c) => {
    const s = (c ?? '').toUpperCase().replace(/[^A-Z&]/g, '');
    return /^(FO|F&O|NFO|BFO|NSEFO|BSEFO|NSEF&O|CDS|MCX|NCDEX|FUTIDX|FUTSTK|OPTIDX|OPTSTK|FNO)$/.test(s) ||
      /^(EQUITYANDINDEXOPTIONS|OPTIONS?|FUTURES?|FOREX|FX|CRYPTO|WARRANTS?|DERIVATIVES?)/.test(s);
  });
}

const KNOWN_SUFFIX = /\.(NS|BO|L|T|SI|HK|SW)$/;
/**
 * Series that are only a settlement class of the same main-board share. -SM
 * and -ST are NOT here: Orbit360 books NSE Emerge shares as REMUS-SM.NS, so
 * removing them would name a security that does not exist.
 */
const SERIES = /[- ](EQ|BE|BL|BZ)$/;

export interface SymbolReading {
  symbol: string | null;
  /** The exchange printed as a prefix ("NSE:TCS") or suffix (".BO"). */
  exchange: ExchangeInfo | null;
}

/** A ticker as Orbit360 stores it, given the exchange where the file names one. */
export function readSymbol(raw: string | null | undefined, exchange: ExchangeInfo | null, indian: boolean): SymbolReading {
  let s = (raw ?? '').toUpperCase().replace(/[\s\u00a0]+/g, ' ').replace(/\*+$/, '').trim();
  if (!s) return { symbol: null, exchange };
  const prefix = /^([A-Z]{2,8})\s*:\s*(.+)$/.exec(s);
  if (prefix) {
    const ex = readExchange(prefix[1]);
    if (ex) {
      exchange = exchange ?? ex;
      s = prefix[2];
    }
  }
  s = s.replace(/\.NSE$/, '.NS').replace(/\.BSE$/, '.BO');

  let suffix = KNOWN_SUFFIX.exec(s)?.[0] ?? '';
  const domestic = indian || exchange?.code === 'NSE' || exchange?.code === 'BSE' || suffix === '.NS' || suffix === '.BO';
  // ".T" and ".L" can also be a US share class: only a named exchange makes them a suffix there.
  if (suffix && !domestic && suffix !== exchange?.suffix && suffix.length === 2) suffix = '';
  if (suffix) s = s.slice(0, -suffix.length);

  if (domestic) s = s.replace(SERIES, '');
  // BRK.B, BRK/B and "BRK B" are all BRK-B here.
  else s = s.replace(/^([A-Z]{1,5})[./ ]([A-Z])$/, '$1-$2');
  s = s.replace(/\s+/g, '');
  if (!s) return { symbol: null, exchange };
  // Hong Kong codes are four digits on Yahoo.
  if (exchange?.code === 'HKEX' && /^\d{1,4}$/.test(s)) s = s.padStart(4, '0');
  return { symbol: s + (suffix || exchange?.suffix || ''), exchange };
}

const SWEEP_SYMBOL = /^(SPAXX|FDRXX|FZFXX|FCASH|SWVXX|SNVXX|SNSXX|SNOXX|VMFXX|VMRXX|QACDS|MMDA\d*|FDIC\w*)$/;
const CASH_LABEL =
  /^(cash|cash (?:&|and) cash (?:investments|equivalents)|cash balance|ledger balance|bank sweep.*|.*cash sweep.*|pending activity|money market|sweep)$/i;

/**
 * A money-market sweep or cash balance line: cash, not a holding. "CASH" is
 * also a real ticker (Pathward Financial), so it counts only without a
 * company name or ISIN beside it.
 */
export function isCashLine(rawSymbol: string | null, name: string | null, isin: string | null): boolean {
  const sym = (rawSymbol ?? '').toUpperCase().replace(/[*\s]/g, '');
  if (SWEEP_SYMBOL.test(sym)) return true;
  if (isin) return false;
  if (name) return CASH_LABEL.test(name.trim());
  return CASH_LABEL.test((rawSymbol ?? '').trim());
}
