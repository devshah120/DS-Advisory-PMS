import Decimal from 'decimal.js-light';
import { actionKey, guessAction } from './actions';
import {
  isCashLine,
  isDerivative,
  parseDate,
  readCurrency,
  readDateOrder,
  readExchange,
  readIsin,
  readSymbol,
  toDecimal,
  toNumber,
} from './clean';
import { detectMode, guessColumns, headerFingerprint, headerKeys, headerScore } from './headers';
import type {
  CanonicalAction,
  CurrencyCode,
  ImportConfig,
  ImportField,
  ImportTable,
  NormalizedRow,
  ParseResult,
  ProblemRow,
  TableRow,
  UploadMode,
} from './types';

/**
 * A table plus a mapping becomes rows Orbit360 can compare or book. Every body
 * line ends up in exactly one place: a row, an ignored line, a problem the
 * user sees, or the skipped count of totals and blanks.
 */

/* ── Starting configuration ──────────────────────────────────────────────── */

/** Rupees when anything about the file looks Indian, dollars otherwise. */
export function suggestCurrency(table: ImportTable): CurrencyCode {
  const indianHeader = table.headers.some(
    (h) => /₹|\bRs\b/i.test(h) || headerKeys(h).some((k) => /^(stt|sttctt|folio|foliono|amficode|ucc|nsesymbol|stampduty|sebifees?|gst|cgst|sgst|igst)$/.test(k)),
  );
  if (indianHeader) return 'INR';
  for (const r of table.rows.slice(0, 60)) {
    for (const c of r.cells) if (/^IN[EF0-9][A-Z0-9]{8}\d$/i.test(c) || /₹/.test(c) || /^(NSE|BSE)\b/i.test(c)) return 'INR';
  }
  return 'USD';
}

export function initialConfig(table: ImportTable, mode: UploadMode = detectMode(table.headers, table.impliedAction)): ImportConfig {
  const { columns, feeColumns, splitQuantity } = guessColumns(table, mode);
  const config: ImportConfig = {
    mode,
    columns,
    feeColumns: mode === 'transactions' ? feeColumns : [],
    splitQuantity,
    noAction: null,
    dateFormat: 'AUTO',
    defaultCurrency: suggestCurrency(table),
    actionMap: {},
    currencyMap: {},
  };
  if (mode === 'transactions' && columns.action === null && !splitQuantity) {
    // A signed quantity says which way each trade went. All-positive figures
    // say nothing, so the user has to.
    const signed = columns.quantity !== null && table.rows.some((r) => toDecimal(r.cells[columns.quantity!])?.isNegative());
    config.noAction = table.impliedAction ?? (signed ? 'SIGN' : null);
  }
  return config;
}

/** What still stops this mapping from being read, or null when it is ready. */
export function configProblem(config: ImportConfig): string | null {
  const c = config.columns;
  if (c.isin === null && c.symbol === null && c.name === null && c.amfi === null) {
    return 'Map an ISIN, a symbol or a security name.';
  }
  if (config.mode === 'holdings') return c.quantity === null ? 'Map the quantity column.' : null;
  if (c.date === null) return 'Map the date column.';
  if (config.splitQuantity ? c.buyQty === null && c.sellQty === null : c.quantity === null && config.noAction !== 'DIVIDEND') {
    return 'Map the quantity column.';
  }
  if (c.price === null && c.amount === null) return 'Map a trade price or a total amount.';
  if (c.action === null && !config.splitQuantity && config.noAction === null) {
    return 'Map the action column, or say below how to tell a buy from a sell.';
  }
  return null;
}

/* ── Totals, footers and repeated headers ────────────────────────────────── */

const FOOTER =
  /^(grand\s*total|sub\s*-?\s*total|net\s*total|total\s*:|totals?$|disclaimers?\b|notes?\s*[:\-.]|notes?$|end of (report|statement)|\*+\s*end\b|this is a (computer|system)[- ]generated|page \d+)/i;

function isJunk(cells: string[], table: ImportTable, hasSecurity: boolean, hasFigure: boolean): boolean {
  const filled = cells.filter(Boolean);
  if (filled.length === 0) return true;
  // Figures with no security and no action beside them are a column's sum.
  if (!hasSecurity) return true;
  const label = filled[0];
  if (FOOTER.test(label)) return true;
  // "Total Energies" is a company and "Total Equity 1,20,000" is not: a real
  // holding has a code or fills more of the row than a label and its sums.
  if (/^total\b/i.test(label) && !cells.some((c) => readIsin(c).isin) && filled.length <= Math.max(3, table.headers.length * 0.5)) return true;
  // A sentence of small print: one long cell and no figures.
  if (!hasFigure && filled.length <= 2) return true;
  return false;
}

/* ── The parse ───────────────────────────────────────────────────────────── */

const ISIN_IN_TEXT = /\b([A-Z]{2}[A-Z0-9]{9}\d)\b/;
/** IBKR writes the security into the text: "AAPL(US0378331005) Cash Dividend USD 0.24". */
const LED_BY_SYMBOL = /^([A-Z0-9][A-Z0-9. ]{0,11})\s*\(([A-Z]{2}[A-Z0-9]{9}\d)\)/;

const MUTUAL_FUND = /mutual\s*fund|^mf$|\bmf\b/i;

class Uses<T> {
  private seen = new Map<string, { raw: string; count: number; mapped: T | null; assigned: boolean }>();
  add(key: string, raw: string, mapped: T | null, assigned: boolean) {
    const u = this.seen.get(key);
    if (u) u.count += 1;
    else this.seen.set(key, { raw, count: 1, mapped, assigned });
  }
  /** Unrecognised first, then the most used. */
  list() {
    return [...this.seen.values()].sort((a, b) => Number(a.mapped !== null) - Number(b.mapped !== null) || b.count - a.count);
  }
}

export function parseTable(table: ImportTable, config: ImportConfig): ParseResult {
  const { columns, mode } = config;
  const at = (row: TableRow, field: ImportField) => {
    const i = columns[field];
    return i === null ? '' : (row.cells[i] ?? '').trim();
  };

  const dateOrder = readDateOrder(table.rows.map((r) => at(r, 'date')), config.defaultCurrency);
  const headerPrint = headerFingerprint(table.headers);
  const rows: NormalizedRow[] = [];
  const problems: ProblemRow[] = [];
  const ignored: ProblemRow[] = [];
  const actions = new Uses<CanonicalAction>();
  const currencies = new Uses<string>();
  let skipped = 0;

  for (const row of table.rows) {
    const { cells, line } = row;
    if (headerScore(cells) >= 2 && headerFingerprint(cells) === headerPrint) {
      skipped += 1;
      continue;
    }

    const rawSymbol = at(row, 'symbol') || null;
    let name = at(row, 'name') || null;
    const notes = at(row, 'notes') || null;
    const qty = config.splitQuantity && mode === 'transactions' ? null : toDecimal(at(row, 'quantity'));
    const buyQty = config.splitQuantity ? toDecimal(at(row, 'buyQty')) : null;
    const sellQty = config.splitQuantity ? toDecimal(at(row, 'sellQty')) : null;
    const amountCell = toDecimal(at(row, 'amount'));
    const hasFigure = [qty, buyQty, sellQty, amountCell].some((d) => d !== null);
    const isinCell = readIsin(at(row, 'isin'));
    const hasSecurity = !!(rawSymbol || name || isinCell.isin || isinCell.bad || at(row, 'amfi'));
    const rawAction = at(row, 'action');

    if (isJunk(cells, table, hasSecurity || (mode === 'transactions' && !!rawAction && hasFigure), hasFigure)) {
      skipped += 1;
      continue;
    }

    const fail = (reason: string) => problems.push({ line, reason, cells });
    const warnings: string[] = [];
    let needsCheck = false;

    /* Security */
    let isin = isinCell.isin;
    let symbolCell = rawSymbol;
    if (!isin && !symbolCell && name) {
      const led = LED_BY_SYMBOL.exec(name);
      if (led) {
        symbolCell = led[1].trim();
        isin = readIsin(led[2]).isin;
      }
    }
    if (!isin) {
      const found = ISIN_IN_TEXT.exec(`${rawSymbol ?? ''} ${name ?? ''} ${notes ?? ''}`.toUpperCase());
      if (found) isin = readIsin(found[1]).isin;
    }
    if (isinCell.bad) {
      warnings.push(`ISIN ${isinCell.bad} fails its check digit and is not used`);
      needsCheck = true;
    }
    // Some files put the company's name in the "Stock" column.
    if (symbolCell && /\s/.test(symbolCell) && !/^[A-Z]{1,5} [A-Z]$/i.test(symbolCell) && !/[- ](EQ|BE|BL|BZ|SM|ST)$/i.test(symbolCell) && !/:/.test(symbolCell)) {
      name = name ?? symbolCell;
      symbolCell = null;
    }
    if (symbolCell && readIsin(symbolCell).isin) {
      isin = isin ?? readIsin(symbolCell).isin;
      symbolCell = null;
    }

    const exchangeCell = at(row, 'exchange') || null;
    const assetClass = at(row, 'assetClass') || null;
    const amfiCode = at(row, 'amfi') || null;
    const folio = at(row, 'folio') || null;

    if (isCashLine(symbolCell, name, isin)) {
      ignored.push({ line, reason: 'Cash or money-market sweep', cells });
      continue;
    }

    /* Action */
    let action: CanonicalAction = 'BUY';
    if (mode === 'transactions') {
      let resolved: CanonicalAction | null;
      if (columns.action !== null && rawAction) {
        const key = actionKey(rawAction);
        const chosen = config.actionMap[key];
        resolved = chosen ?? guessAction(rawAction);
        actions.add(key, rawAction, resolved, chosen !== undefined);
        if (!resolved) {
          fail(`Action "${rawAction}" is not recognised`);
          continue;
        }
      } else if (columns.action !== null && !config.splitQuantity) {
        fail('No action on this row');
        continue;
      } else if (config.splitQuantity) {
        resolved = 'BUY'; // Settled per column below.
      } else if (config.noAction === 'SIGN') {
        resolved = qty?.isNegative() ? 'SELL' : 'BUY';
      } else if (config.noAction) {
        resolved = config.noAction;
      } else {
        fail('No action column is mapped');
        continue;
      }
      action = resolved;
      if (action === 'IGNORE') {
        ignored.push({ line, reason: `"${rawAction}" is set to Ignore`, cells });
        continue;
      }
    }

    if (isDerivative(exchangeCell, assetClass)) {
      fail('Futures, options, currency and commodity trades are not booked in Orbit360');
      continue;
    }

    /* Currency */
    const exchange = readExchange(exchangeCell);
    const rawCurrency = at(row, 'currency');
    let currency: string;
    let pence = false;
    if (rawCurrency) {
      const chosen = config.currencyMap[rawCurrency];
      const read = chosen ? readCurrency(chosen) : readCurrency(rawCurrency);
      currencies.add(rawCurrency, rawCurrency, read ? (read.pence ? 'GBX' : read.code) : null, chosen !== undefined);
      if (!read) {
        fail(`Currency "${rawCurrency}" is not recognised`);
        continue;
      }
      currency = read.code;
      pence = read.pence;
    } else {
      currency = exchange?.currency ?? (isin && /^IN[EF0-9]/.test(isin) ? 'INR' : config.defaultCurrency);
    }

    const indian = currency === 'INR' || !!isin?.startsWith('IN');
    const read = readSymbol(symbolCell, exchange, indian);
    const isFund =
      !!amfiCode || !!folio || MUTUAL_FUND.test(assetClass ?? '') || MUTUAL_FUND.test(exchangeCell ?? '') || (!!isin?.startsWith('INF') && !read.exchange);

    /* Date */
    const rawDate = at(row, 'date');
    const date = parseDate(rawDate, config.dateFormat, dateOrder.order);
    if (mode === 'transactions' && !date) {
      fail(rawDate ? `"${rawDate}" is not a date in the chosen format` : 'No date on this row');
      continue;
    }

    /* Figures */
    const scale = (d: Decimal | null) => (d && pence ? d.dividedBy(100) : d);
    const priceCell = scale(toDecimal(at(row, 'price')))?.absoluteValue() ?? null;
    const ltp = scale(toDecimal(at(row, 'ltp')))?.absoluteValue() ?? null;
    const avgCell = scale(toDecimal(at(row, 'avgCost')))?.absoluteValue() ?? null;
    const charges = config.feeColumns
      .reduce((sum, i) => sum.plus(toDecimal(row.cells[i]) ?? 0), new Decimal(0))
      .absoluteValue();

    const base = {
      line,
      isin,
      symbol: isFund && !exchange ? null : read.symbol,
      rawSymbol: rawSymbol ?? symbolCell,
      name,
      exchange: (read.exchange ?? exchange)?.code ?? exchangeCell,
      amfiCode,
      folio,
      assetClass,
      isFund,
      ltp: toNumber(ltp),
      date,
      tradeId: at(row, 'tradeId') || null,
      currency,
      fxRate: toNumber(toDecimal(at(row, 'fxRate'))),
      account: at(row, 'account') || null,
      notes,
    };

    if (mode === 'holdings') {
      if (qty === null) {
        fail('No readable quantity');
        continue;
      }
      if (qty.isZero()) {
        skipped += 1;
        continue;
      }
      if (qty.isNegative()) {
        fail('Short positions are not supported');
        continue;
      }
      const invested = amountCell?.absoluteValue() ?? null;
      const avg = avgCell && !avgCell.isZero() ? avgCell : invested && !invested.isZero() ? scale(invested.dividedBy(qty)) : null;
      if (!avg) warnings.push('No average cost in the file');
      rows.push({
        ...base,
        key: String(line),
        action: 'BUY',
        quantity: qty.toNumber(),
        price: toNumber(avg),
        amount: avg ? avg.times(qty).toNumber() : null,
        charges: 0,
        avgCost: toNumber(avg),
        warnings,
        needsCheck,
      });
      continue;
    }

    /* One line of a day summary can hold a purchase and a sale. */
    const legs: Array<{ action: CanonicalAction; quantity: Decimal | null }> = [];
    if (config.splitQuantity) {
      const trade = columns.action === null || !rawAction || action === 'BUY' || action === 'SELL';
      if (trade) {
        if (buyQty && !buyQty.isZero()) legs.push({ action: 'BUY', quantity: buyQty });
        if (sellQty && !sellQty.isZero()) legs.push({ action: 'SELL', quantity: sellQty.absoluteValue() });
        if (legs.length === 0) {
          fail('Neither a buy nor a sell quantity');
          continue;
        }
      } else legs.push({ action, quantity: buyQty && !buyQty.isZero() ? buyQty : sellQty });
    } else legs.push({ action, quantity: qty });

    legs.forEach((leg, n) => {
      const legWarnings = [...warnings];
      let check = needsCheck;
      const trade = leg.action === 'BUY' || leg.action === 'SELL' || leg.action === 'REINVEST';
      // Brokers that sign a sale negative and those that do not both mean the
      // same sale. A purchase with a negative quantity is a cancelled one.
      if ((leg.action === 'BUY' || leg.action === 'REINVEST') && leg.quantity?.isNegative()) {
        fail('A purchase with a negative quantity looks like a cancelled trade');
        return;
      }
      const quantity = leg.quantity?.absoluteValue() ?? null;
      const cell = legs.length > 1 ? null : amountCell?.absoluteValue() ?? null;
      let price = priceCell && !priceCell.isZero() ? priceCell : null;
      let amount: Decimal | null = null;

      if (trade) {
        if (!quantity || quantity.isZero()) {
          fail('No readable quantity');
          return;
        }
        const gross = price ? price.times(quantity) : null;
        // A pence line may state its total in pence or already in pounds.
        const total = cell && pence && (!gross || cell.dividedBy(gross).greaterThan(10)) ? cell.dividedBy(100) : cell;
        if (gross && total && !total.isZero()) {
          const gap = total.minus(gross).absoluteValue();
          if (gap.greaterThan(gross.times(0.05)) && gap.greaterThan(charges.times(1.1))) {
            // Bonds quoted per 100, or a wrongly mapped column. The money that
            // moved is what a return reads, so the amount wins and is flagged.
            legWarnings.push('The amount does not match quantity × price. The amount is used.');
            check = true;
            amount = total;
            price = total.dividedBy(quantity);
          } else amount = gross;
        } else amount = gross ?? (total && !total.isZero() ? total : null);
        if (!amount) {
          fail('No price or amount');
          return;
        }
        price = price ?? amount.dividedBy(quantity);
      } else if (leg.action !== 'BONUS' && leg.action !== 'SPLIT') {
        if (leg.action === 'DIVIDEND' && amountCell?.isNegative()) {
          fail('A negative dividend looks like a reversal');
          return;
        }
        amount = cell && !cell.isZero() ? cell : price && quantity ? price.times(quantity) : null;
        if (!amount && !(leg.action === 'TRANSFER_IN' || leg.action === 'TRANSFER_OUT')) {
          fail('No amount');
          return;
        }
      }

      rows.push({
        ...base,
        key: legs.length > 1 ? `${line}-${n}` : String(line),
        action: leg.action,
        quantity: toNumber(quantity),
        price: toNumber(price),
        amount: toNumber(amount),
        charges: legs.length > 1 && n > 0 ? 0 : charges.toNumber(),
        avgCost: null,
        warnings: legWarnings,
        needsCheck: check,
      });
    });
  }

  if (mode === 'transactions') settleReinvestments(rows);
  return { rows, skipped, ignored, problems, actions: actions.list(), currencies: currencies.list(), dateOrder };
}

const securityOf = (r: NormalizedRow) => r.isin ?? r.symbol ?? r.amfiCode ?? r.name?.toUpperCase() ?? '';

/**
 * A reinvested dividend is income, then a purchase. Where the file also lists
 * the dividend itself, only the purchase is left to book.
 */
function settleReinvestments(rows: NormalizedRow[]) {
  for (const r of rows) {
    if (r.action !== 'REINVEST') continue;
    const paid = rows.some(
      (d) =>
        d.action === 'DIVIDEND' &&
        securityOf(d) === securityOf(r) &&
        Math.abs(Date.parse(d.date!) - Date.parse(r.date!)) <= 5 * 86_400_000 &&
        Math.abs((d.amount ?? 0) - (r.amount ?? 0)) <= Math.max(0.02, (r.amount ?? 0) * 0.02),
    );
    if (paid) {
      r.action = 'BUY';
      r.warnings.push('Dividend reinvested. The dividend is on its own row.');
    } else r.warnings.push('Books the dividend and the purchase it paid for');
  }
}

/**
 * Oldest first, and within a day in the order the trades happened: file order,
 * or its reverse when the file lists the newest first.
 */
export function bookingOrder<T extends { date: string | null; line: number }>(rows: T[]): T[] {
  const dated = rows.filter((r) => r.date);
  let down = 0;
  for (let i = 1; i < dated.length; i++) down += Math.sign(dated[i - 1].date!.localeCompare(dated[i].date!));
  const direction = down > 0 ? -1 : 1;
  return [...rows].sort((a, b) => (a.date ?? '').localeCompare(b.date ?? '') || direction * (a.line - b.line));
}

/** What a trade costs or brings in, with its charges when the user includes them. */
export function amountWithCharges(row: Pick<NormalizedRow, 'action' | 'amount' | 'charges'>, include: boolean): number | null {
  if (row.amount === null || !include || !row.charges) return row.amount;
  if (row.action !== 'BUY' && row.action !== 'SELL' && row.action !== 'REINVEST') return row.amount;
  const total = new Decimal(row.amount);
  const net = row.action === 'SELL' ? total.minus(row.charges) : total.plus(row.charges);
  return net.isNegative() ? 0 : net.toNumber();
}
