import { normalizeHeader } from '@/services/reconciliationEngine';
import { readDateOrder, parseDate, readIsin, toDecimal } from './clean';
import type { ColumnMap, ImportField, ImportTable, NoActionRule, UploadMode } from './types';

/**
 * Recognising columns by their headers, finding the header row, and telling a
 * holdings snapshot from a trade history. Case and punctuation never matter:
 * "Qty.", "QTY" and "qty" are one header.
 */

export const IMPORT_FIELDS: Array<{
  field: ImportField;
  label: string;
  group: 'Identifiers' | 'Quantities, Prices & Taxes' | 'Dates, Actions & Audit';
  /** Shown only in this mode. */
  mode?: UploadMode;
  /** Only shown while split buy/sell quantities are on (true) or off (false). */
  split?: boolean;
}> = [
  { field: 'isin', label: 'ISIN', group: 'Identifiers' },
  { field: 'symbol', label: 'Ticker / Symbol', group: 'Identifiers' },
  { field: 'name', label: 'Security / Scheme Name', group: 'Identifiers' },
  { field: 'exchange', label: 'Exchange / Segment', group: 'Identifiers' },
  { field: 'amfi', label: 'AMFI Code', group: 'Identifiers' },
  { field: 'folio', label: 'Folio No', group: 'Identifiers' },
  { field: 'assetClass', label: 'Asset Class', group: 'Identifiers' },
  { field: 'quantity', label: 'Quantity / Units', group: 'Quantities, Prices & Taxes', split: false },
  { field: 'buyQty', label: 'Buy Qty / Credit', group: 'Quantities, Prices & Taxes', mode: 'transactions', split: true },
  { field: 'sellQty', label: 'Sell Qty / Debit', group: 'Quantities, Prices & Taxes', mode: 'transactions', split: true },
  { field: 'avgCost', label: 'Avg Cost / Buy Avg', group: 'Quantities, Prices & Taxes', mode: 'holdings' },
  { field: 'price', label: 'Trade Price / Rate / NAV', group: 'Quantities, Prices & Taxes', mode: 'transactions' },
  { field: 'amount', label: 'Total Amount / Value', group: 'Quantities, Prices & Taxes' },
  { field: 'ltp', label: 'Current Price / LTP / NAV', group: 'Quantities, Prices & Taxes' },
  { field: 'date', label: 'Date', group: 'Dates, Actions & Audit' },
  { field: 'action', label: 'Action / Side', group: 'Dates, Actions & Audit', mode: 'transactions' },
  { field: 'tradeId', label: 'Broker Trade / Order ID', group: 'Dates, Actions & Audit', mode: 'transactions' },
  { field: 'currency', label: 'Currency', group: 'Dates, Actions & Audit' },
  { field: 'fxRate', label: 'FX Rate', group: 'Dates, Actions & Audit' },
  { field: 'account', label: 'Account / Client Identifier', group: 'Dates, Actions & Audit' },
  { field: 'notes', label: 'Notes / Narration', group: 'Dates, Actions & Audit' },
];

export const emptyColumns = (): ColumnMap =>
  Object.fromEntries(IMPORT_FIELDS.map((f) => [f.field, null])) as ColumnMap;

/* ── Aliases, in priority order ──────────────────────────────────────────── */

const COMMON: Partial<Record<ImportField, string[]>> = {
  isin: ['isin', 'isincode', 'isinno', 'isinnumber', 'securityid', 'isinofthesecurity', 'isincodeno'],
  symbol: [
    'symbol', 'ticker', 'tradingsymbol', 'tickersymbol', 'stocksymbol', 'scripsymbol', 'nsesymbol', 'securitysymbol',
    'symbolcusip', 'instrument', 'scrip', 'stock', 'stockcode', 'scripcode', 'financialinstrument',
  ],
  name: [
    'schemename', 'securityname', 'companyname', 'stockname', 'scripname', 'fundname', 'scheme', 'isinname', 'isindescription',
    'securitydescription', 'company', 'security', 'instrumentname', 'issuername', 'description', 'investmentname', 'name',
    'scripnameisin', 'contractdescription', 'nameofsecurity', 'nameofthesecurity', 'investment',
  ],
  exchange: ['exchange', 'exch', 'exchangesegment', 'listingexchange', 'market', 'segment', 'exchseg'],
  amfi: ['amficode', 'amfischemecode', 'schemecode', 'amfi'],
  folio: ['foliono', 'folio', 'folionumber'],
  assetClass: ['assetclass', 'assetcategory', 'assettype', 'instrumenttype', 'securitytype', 'producttype', 'category'],
  currency: ['currency', 'ccy', 'currencycode', 'currencyprimary', 'curr', 'tradecurrency', 'settlementcurrency', 'priceccy', 'currencylocal'],
  fxRate: ['fxrate', 'exchangerate', 'fxratetobase', 'conversionrate', 'forexrate', 'usdinr', 'exchrate', 'fxratetousd'],
  account: [
    'clientcode', 'ucc', 'clientid', 'ucccode', 'clientucc', 'accountnumber', 'accountno', 'accountid', 'clientaccountid', 'account',
    'dematac', 'dematacno', 'dematno', 'dematno1', 'boid', 'clientname', 'client', 'accountname', 'clientaccount', 'investorname', 'investor', 'pan',
  ],
  notes: ['notes', 'narration', 'remarks', 'remark', 'comment', 'comments', 'memo', 'particulars'],
};

const QTY_COMMON = [
  'quantity', 'qty', 'units', 'shares', 'noofshares', 'numberofshares', 'noofunits', 'numberofunits', 'unit', 'quantityshares', 'qtyshares',
  'quantityunits', 'qtyunits', 'nominal',
];

const BY_MODE: Record<UploadMode, Partial<Record<ImportField, string[]>>> = {
  holdings: {
    quantity: [
      'netqty', 'netquantity', 'closingbalance', 'currentbalance', 'currentbal', 'totalbalance', 'totalbal', 'totalquantity', 'totalqty',
      'closingunits', 'balanceunits', 'unitbalance', 'holdingqty', 'holdingquantity', 'holdings', ...QTY_COMMON, 'position', 'quantityavailable',
      'availablequantity', 'availableqty', 'freequantity', 'freeqty', 'freebalance', 'freebal', 'dpqty', 'demateqty', 'dematqty', 'balance', 'qtylongterm',
    ],
    avgCost: [
      'avgcost', 'averagecost', 'avgprice', 'averageprice', 'buyavg', 'buyaverage', 'avgbuyprice', 'averagebuyprice', 'buyavgprice',
      'avgcostprice', 'averagecostprice', 'averagecostbasis', 'avgcostpershare', 'costpershare', 'costprice', 'costshare', 'avgrate', 'avgnav', 'averagenav',
      'purchasenav', 'purchaseprice', 'buyprice', 'unitcost', 'avgtradingprice', 'avgunitcost', 'buyrate',
    ],
    amount: [
      'investedvalue', 'investedamount', 'amountinvested', 'investedcost', 'buyvalue', 'costvalue', 'totalcost', 'costbasistotal', 'costbasis',
      'purchasevalue', 'investmentvalue', 'investmentamount', 'purchasecost', 'valueatcost', 'cost', 'holdingcost',
    ],
    ltp: [
      'ltp', 'lasttradedprice', 'cmp', 'currentmarketprice', 'currentprice', 'marketprice', 'lastprice', 'closingprice', 'closeprice',
      'previousclosingprice', 'currentnav', 'latestnav', 'nav', 'price', 'last', 'marketrate', 'rate', 'closingrate', 'unitprice',
    ],
    date: ['asofdate', 'ason', 'asondate', 'asof', 'statementdate', 'holdingdate', 'navdate', 'valuationdate', 'reportdate', 'date'],
  },
  transactions: {
    quantity: [...QTY_COMMON, 'tradeqty', 'tradequantity', 'tradedqty', 'tradedquantity', 'executedqty', 'filledqty', 'filledquantity', 'netqty', 'balance'],
    buyQty: ['buyqty', 'buyquantity', 'boughtqty', 'purchaseqty', 'qtybought', 'credit', 'creditqty', 'unitscredited', 'buyunits', 'buy'],
    sellQty: ['sellqty', 'sellquantity', 'soldqty', 'saleqty', 'qtysold', 'debit', 'debitqty', 'unitsdebited', 'sellunits', 'sell'],
    price: [
      'tradeprice', 'price', 'rate', 'nav', 'traderate', 'grossrate', 'marketrate', 'executionprice', 'fillprice', 'tprice', 'avgprice', 'averageprice',
      'unitprice', 'pricepershare', 'pershareprice', 'purchaseprice', 'netrate', 'avgtradedprice', 'grossrateperunit', 'transactionprice', 'priceperunit',
      'priceshare', 'transactionnav', 'purchasenav',
    ],
    amount: [
      'netamount', 'amount', 'totalamount', 'tradevalue', 'grossamount', 'value', 'transactionamount', 'total', 'proceeds', 'consideration', 'turnover',
      'nettotal', 'netvalue', 'transactionvalue', 'amountinvested', 'grosstotal', 'netcash', 'trademoney', 'orderamount', 'ordervalue',
      'totalvalue', 'settlementamount', 'principalamount',
    ],
    ltp: ['ltp', 'lasttradedprice', 'cmp', 'currentprice', 'marketprice', 'currentnav'],
    date: [
      'tradedate', 'transactiondate', 'executiondate', 'orderdate', 'dateoftransaction', 'rundate', 'datetime', 'tradedatetime', 'date',
      'txndate', 'trandate', 'navdate', 'orderexecutiontime', 'allotmentdate', 'activitydate', 'valuedate', 'processdate', 'settlementdate',
    ],
    action: [
      'action', 'tradetype', 'transactiontype', 'buysell', 'side', 'bs', 'txntype', 'trantype', 'buyorsell', 'buysellindicator', 'transaction',
      'activity', 'activitytype', 'ordertype', 'type', 'transactionaction', 'natureoftransaction',
    ],
    tradeId: [
      'tradeid', 'tradeno', 'tradenumber', 'execid', 'executionid', 'transactionid', 'transactionno', 'txnid', 'orderid', 'orderno', 'ordernumber',
      'contractnoteno', 'contractnotenumber', 'contractno', 'refno', 'referenceno', 'reference', 'referencenumber', 'confirmationnumber',
    ],
  },
};

/** Charge columns, summed. A "total charges" column already holds the others. */
const FEE_TOTAL = /^(total(charges|taxes|fees|taxesandcharges|brokerageandcharges|chargesandtaxes)|chargestotal)$/;
const FEE =
  /^(brokerage|brokerageamount|stt|sttctt|securitiestransactiontax|gst|cgst|sgst|igst|utgst|servicetax|stamp|stampduty|stampcharges|exchangecharges|exchangetransactioncharges|exchangetxncharges|transactioncharges|turnovercharges|turnovertax|sebifees?|sebicharges|sebiturnoverfees?|sebituroverfees?|ipft|ipftcharges|clearingcharges|commission|commissions|commfee|commissionfees|fees?|feescomm|feesandcomm|feescommissions|feesandcommissions|charges|taxes|tax|othercharges|othertaxes|dpcharges|regulatoryfee|secfee|taffee|exitload|levies)$/;

const alias = (mode: UploadMode, field: ImportField) => BY_MODE[mode][field] ?? COMMON[field] ?? [];

/** Every known header, for scoring a row without knowing the mode yet. */
const KNOWN = new Map<string, ImportField | 'fee'>();
for (const mode of ['transactions', 'holdings'] as const) {
  for (const { field } of IMPORT_FIELDS) for (const a of alias(mode, field)) if (!KNOWN.has(a)) KNOWN.set(a, field);
}
/** Names that also turn up as section titles or data. Alone they do not make a header row. */
const WEAK = new Set(['name', 'market', 'stock', 'buy', 'sell', 'total', 'value', 'amount', 'balance', 'holdings', 'position', 'cost', 'last', 'category', 'units']);

/** "Avg. cost (₹)", "Price Rs." and "Amount (USD)" without the unit. */
export function headerKeys(header: string): string[] {
  const full = normalizeHeader(header);
  const bare = normalizeHeader(header.replace(/\([^)]*\)|\[[^\]]*\]/g, ' '));
  const unitless = bare.replace(/(inr|usd|rs|nos)$/, '');
  return [...new Set([full, bare, unitless])].filter(Boolean);
}

export const isFeeHeader = (h: string) => headerKeys(h).some((k) => FEE.test(k) || FEE_TOTAL.test(k));
const known = (h: string) => headerKeys(h).some((k) => KNOWN.has(k) || FEE.test(k) || FEE_TOTAL.test(k));

/** Distinct recognised columns in a row: how much it looks like a header. */
export function headerScore(row: string[]): number {
  const seen = new Set<string>();
  let strong = 0;
  for (const c of row) {
    if (!c || c.length > 48 || !known(c)) continue;
    const k = normalizeHeader(c);
    if (seen.has(k)) continue;
    seen.add(k);
    if (!WEAK.has(k)) strong += 1;
  }
  return strong === 0 ? 0 : seen.size;
}

const isFigure = (c: string) => toDecimal(c) !== null;

/**
 * The most likely header row in the first 40: most recognised column names,
 * then most text cells. With no recognised names it is the first row that is
 * mostly text and as wide as what follows, so an unknown layout still opens.
 */
export function findHeaderRow(grid: string[][], scan = 40): { row: number; recognised: number } {
  let best = { row: -1, recognised: 0, density: 0 };
  const limit = Math.min(grid.length, scan);
  for (let i = 0; i < limit; i++) {
    const cells = grid[i].filter(Boolean);
    const recognised = headerScore(grid[i]);
    const density = cells.filter((c) => !isFigure(c)).length;
    if (recognised > best.recognised || (recognised === best.recognised && recognised > 0 && density > best.density)) {
      best = { row: i, recognised, density };
    }
  }
  if (best.recognised >= 2) return { row: best.row, recognised: best.recognised };

  const widths = grid.slice(0, limit + 20).map((r) => r.filter(Boolean).length);
  const widest = Math.max(0, ...widths);
  for (let i = 0; i < limit; i++) {
    const cells = grid[i].filter(Boolean);
    if (cells.length >= Math.max(2, widest * 0.6) && cells.every((c) => !isFigure(c))) return { row: i, recognised: best.recognised };
  }
  return { row: Math.max(0, grid.findIndex((r) => r.some(Boolean))), recognised: 0 };
}

/* ── Fingerprint ─────────────────────────────────────────────────────────── */

export const isPlaceholderHeader = (h: string) => /^Column \d+$/.test(h);

/**
 * A layout's identity: its headers lower-cased, stripped of punctuation and
 * sorted, so a broker reordering its columns still matches the saved preset.
 */
export function headerFingerprint(headers: string[]): string {
  return headers.filter((h) => h && !isPlaceholderHeader(h)).map(normalizeHeader).filter(Boolean).sort().join('|');
}

/* ── Mode ────────────────────────────────────────────────────────────────── */

export function detectMode(headers: string[], implied: NoActionRule | null = null): UploadMode {
  if (implied) return 'transactions';
  const has = (field: ImportField, mode: UploadMode = 'transactions') =>
    headers.some((h) => headerKeys(h).some((k) => alias(mode, field).includes(k)));
  const keys = headers.flatMap(headerKeys);
  const snapshotDate = keys.some((k) => BY_MODE.holdings.date!.includes(k) && k !== 'date');
  const cost = has('avgCost', 'holdings') || keys.some((k) => /^(currentvalue|marketvalue|presentvalue|unrealized|unrealised|pandl$|pl$|gainloss)/.test(k));

  const strongTrade = has('tradeId') || (has('buyQty') && has('sellQty')) ||
    keys.some((k) => ['action', 'tradetype', 'transactiontype', 'buysell', 'side', 'bs', 'tradedate', 'transactiondate', 'executiondate', 'txntype'].includes(k));
  if (has('date') && !snapshotDate && strongTrade) return 'transactions';
  if (cost) return 'holdings';
  if (has('date') && !snapshotDate && (has('action') || (has('amount') && has('price')))) return 'transactions';
  return 'holdings';
}

/* ── Column guessing ─────────────────────────────────────────────────────── */

const NUMERIC: ReadonlySet<ImportField> = new Set(['quantity', 'buyQty', 'sellQty', 'avgCost', 'price', 'amount', 'ltp', 'fxRate'] as ImportField[]);

/** The first few filled values of a column, for the live sample and for checking a guess. */
export function sampleValues(table: ImportTable, column: number, count = 3): string[] {
  const out: string[] = [];
  for (const r of table.rows) {
    const v = r.cells[column]?.trim();
    if (v) out.push(v);
    if (out.length >= count) break;
  }
  return out;
}

/** A column named like the field but holding something else is not a match. */
function plausible(table: ImportTable, field: ImportField, column: number): boolean {
  const sample = sampleValues(table, column, 12);
  if (sample.length === 0) return true;
  const share = (ok: (v: string) => boolean) => sample.filter(ok).length / sample.length;
  if (NUMERIC.has(field)) return share((v) => isFigure(v)) >= 0.5;
  if (field === 'date') {
    const { order } = readDateOrder(sample, 'INR');
    return share((v) => parseDate(v, 'AUTO', order) !== null) >= 0.5;
  }
  if (field === 'isin') return share((v) => { const r = readIsin(v); return !!r.isin || !!r.bad; }) >= 0.4;
  // A row number or a price is never an action, and a lone B/S column is never a name.
  if (field === 'action') return share((v) => !isFigure(v)) >= 0.5;
  return true;
}

/** Order matters: the unambiguous fields claim their columns first. */
const GUESS_ORDER: ImportField[] = [
  'isin', 'amfi', 'folio', 'tradeId', 'buyQty', 'sellQty', 'quantity', 'avgCost', 'price', 'amount', 'ltp', 'date', 'action', 'currency', 'fxRate',
  'symbol', 'name', 'exchange', 'assetClass', 'account', 'notes',
];

export interface ColumnGuess {
  columns: ColumnMap;
  feeColumns: number[];
  splitQuantity: boolean;
}

export function guessColumns(table: ImportTable, mode: UploadMode): ColumnGuess {
  const keys = table.headers.map(headerKeys);
  const taken = new Set<number>();
  const columns = emptyColumns();

  const totals = keys.flatMap((k, i) => (k.some((x) => FEE_TOTAL.test(x)) ? [i] : []));
  const parts = keys.flatMap((k, i) => (k.some((x) => FEE.test(x)) ? [i] : []));
  const feeColumns = (totals.length ? totals.slice(0, 1) : parts).filter((i) => {
    const sample = sampleValues(table, i, 12);
    return sample.length === 0 || sample.some(isFigure);
  });
  [...totals, ...parts].forEach((i) => taken.add(i));

  const visible = new Set(IMPORT_FIELDS.filter((f) => !f.mode || f.mode === mode).map((f) => f.field));
  const claim = (field: ImportField, test: (k: string, a: string) => boolean) => {
    if (columns[field] !== null) return;
    for (const a of alias(mode, field)) {
      const i = keys.findIndex((ks, idx) => !taken.has(idx) && ks.some((k) => test(k, a)) && plausible(table, field, idx));
      if (i >= 0) {
        columns[field] = i;
        taken.add(i);
        return;
      }
    }
  };
  for (const f of GUESS_ORDER) if (visible.has(f)) claim(f, (k, a) => k === a);
  // Second pass: a longer header around a distinctive alias ("Trade Date (IST)", "Client Trade Price").
  for (const f of GUESS_ORDER) if (visible.has(f)) claim(f, (k, a) => a.length >= 7 && k.length <= a.length + 14 && (k.startsWith(a) || k.endsWith(a)));

  const splitQuantity = mode === 'transactions' && columns.buyQty !== null && columns.sellQty !== null;
  if (splitQuantity) columns.quantity = null;
  else {
    columns.buyQty = null;
    columns.sellQty = null;
  }
  return { columns, feeColumns, splitQuantity };
}
