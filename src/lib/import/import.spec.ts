import ExcelJS from 'exceljs';
import * as XLSX from 'xlsx';
import { guessAction } from './actions';
import { isinCheckDigitOk, parseDate, readCurrency, readDateOrder, readExchange, readSymbol, toDecimal } from './clean';
import { detectMode, headerFingerprint } from './headers';
import { amountWithCharges, bookingOrder, configProblem, initialConfig, parseTable, suggestCurrency } from './parse';
import { fromPreset, openFile, toPreset, type ImportPreset } from './presets';
import { decodeText, readBytes, sniffDelimiter } from './readFile';
import { tablesIn } from './sections';
import type { ImportConfig, ImportTable } from './types';

const utf8 = (s: string) => new TextEncoder().encode(s);
const open = async (text: string, name = 'x.csv') => {
  const file = await readBytes(utf8(text), name);
  const o = openFile(file, []);
  return { file, table: o.tables[o.table], tables: o.tables };
};
const read = async (text: string, change: (c: ImportConfig, t: ImportTable) => void = () => {}) => {
  const { table } = await open(text);
  const config = initialConfig(table);
  change(config, table);
  return { table, config, result: parseTable(table, config) };
};
const n = (s: string) => toDecimal(s)?.toNumber() ?? null;

describe('numbers', () => {
  it.each([
    ['₹1,25,000.50', 125000.5], ['Rs. 980', 980], ['Rs.980.25', 980.25], ['INR 1,234', 1234], ['$125,000.50', 125000.5], ['US$ 10', 10], ['£9.99', 9.99],
    ['(500.00)', -500], ['($1,234.50)', -1234.5], ['-$45.10', -45.1], ['12-', -12], ['500.00 DR', -500], ['500.00 CR', 500], ['500.00Cr', 500],
    ['1.250,50', 1250.5], ['12,5', 12.5], ['1,250', 1250], ['\u00a01 234.5\u00a0', 1234.5], ['1.2E+3', 1200], ['1e-7', 1e-7], ['+7', 7],
    ['-', null], ['--', null], ['N/A', null], ['null', null], ['', null], ['12%', null], ['ABC', null], ['12/05/2026', null],
  ])('%s', (raw, want) => expect(n(raw)).toBe(want));

  it('does not drift in binary', async () => {
    const { result } = await read('Trade Date,Symbol,Action,Qty,Price\n2026-09-01,AAPL,Buy,3,0.1');
    expect(result.rows[0].amount).toBe(0.3);
  });
});

describe('dates', () => {
  it('reads the order from any day above 12', () => {
    expect(readDateOrder(['04/09/2026', '25/09/2026'], 'USD')).toMatchObject({ order: 'DMY', ambiguous: false });
    expect(readDateOrder(['04/09/2026', '09/25/2026'], 'INR')).toMatchObject({ order: 'MDY', ambiguous: false });
  });
  it('falls back to the currency when nothing settles it', () => {
    expect(readDateOrder(['04/09/2026'], 'USD')).toMatchObject({ order: 'MDY', ambiguous: true });
    expect(readDateOrder(['04/09/2026'], 'INR')).toMatchObject({ order: 'DMY', ambiguous: true });
    expect(readDateOrder(['04/09/2026'], 'GBP').order).toBe('DMY');
  });
  it('flags a file that mixes both', () => expect(readDateOrder(['25/09/2026', '09/25/2026'], 'INR').conflict).toBe(true));
  it.each([
    ['04/09/2026', '2026-09-04'], ['4-9-26', '2026-09-04'], ['04-Sep-2026', '2026-09-04'], ['4 September 2026', '2026-09-04'], ['Sep 4, 2026', '2026-09-04'],
    ['2026-09-04, 10:32:11', '2026-09-04'], ['2026-09-04T10:00:00', '2026-09-04'], ['20260904', '2026-09-04'], ['46269', '2026-09-04'], ['31/02/2026', null], ['hello', null],
  ])('day first: %s', (raw, want) => expect(parseDate(raw, 'AUTO', 'DMY')).toBe(want));
  it('reads month first, ignoring an as-of note', () => {
    expect(parseDate('09/04/2026 as of 09/03/2026', 'AUTO', 'MDY')).toBe('2026-09-04');
    expect(parseDate('04/09/2026', 'MM/DD/YYYY', 'DMY')).toBe('2026-04-09');
  });
});

describe('codes and symbols', () => {
  it('checks the ISIN digit', () => {
    for (const i of ['INE002A01018', 'INE009A01021', 'US0378331005', 'INF879O01027', 'GB0002634946']) expect(isinCheckDigitOk(i)).toBe(true);
    expect(isinCheckDigitOk('INE002A01019')).toBe(false);
  });
  const sym = (raw: string, ex: string | null, indian = false) => readSymbol(raw, readExchange(ex), indian).symbol;
  it('cleans Indian series and adds the exchange', () => {
    expect(sym('RELIANCE-EQ', 'NSE', true)).toBe('RELIANCE.NS');
    expect(sym('RELIANCE-BE', 'BSE', true)).toBe('RELIANCE.BO');
    expect(sym('NSE:TCS', null)).toBe('TCS.NS');
    expect(sym('TCS', null, true)).toBe('TCS');
    expect(sym('BAJAJ-AUTO', 'NSE', true)).toBe('BAJAJ-AUTO.NS');
  });
  it('keeps the Emerge series, which is part of the symbol here', () => {
    expect(sym('REMUS-SM', 'NSE', true)).toBe('REMUS-SM.NS');
    expect(sym('KNACK-ST', 'NSE', true)).toBe('KNACK-ST.NS');
  });
  it('writes global symbols the way they are stored', () => {
    expect(sym('BRK.B', 'NYSE')).toBe('BRK-B');
    expect(sym('BRK B', null)).toBe('BRK-B');
    expect(sym('VOD', 'LSE')).toBe('VOD.L');
    expect(sym('7203', 'TSE')).toBe('7203.T');
    expect(sym('700', 'HKEX')).toBe('0700.HK');
    expect(sym('D05', 'SGX')).toBe('D05.SI');
    expect(sym('NESN', 'SIX')).toBe('NESN.SW');
  });
  it('tells pence from pounds', () => {
    expect(readCurrency('GBp')).toEqual({ code: 'GBP', pence: true });
    expect(readCurrency('GBX')).toEqual({ code: 'GBP', pence: true });
    expect(readCurrency('GBP')).toEqual({ code: 'GBP', pence: false });
    expect(readCurrency('Zloty')).toBeNull();
  });
});

describe('actions', () => {
  it.each([
    ['Buy', 'BUY'], ['b', 'BUY'], ['PURCHASE', 'BUY'], ['YOU BOUGHT APPLE INC (AAPL) (Cash)', 'BUY'], ['Purchase - Systematic Investment', 'BUY'], ['Switch In', 'BUY'],
    ['STP-Out', 'SELL'], ['Redemption', 'SELL'], ['YOU SOLD TESLA INC', 'SELL'], ['Dividend Received', 'DIVIDEND'], ['IDCW', 'DIVIDEND'],
    ['Dividend Reinvestment', 'REINVEST'], ['Reinvest Shares', 'BUY'], ['Reinvest Dividend', 'DIVIDEND'], ['Stock Split', 'SPLIT'], ['Bonus', 'BONUS'],
    ['Stock Dividend', 'BONUS'], ['TDS', 'TAX'], ['Transfer In', 'TRANSFER_IN'], ['REINVESTMENT FIDELITY GOVERNMENT MONEY MARKET (SPAXX)', 'IGNORE'], ['Bank Interest', 'IGNORE'],
  ])('%s', (raw, want) => expect(guessAction(raw)).toBe(want));
  it.each(['Purchase - SIP Rejected', 'Cancelled Buy', 'Merger', 'XYZ', 'Dividend Reversal'])('asks about "%s"', (raw) => expect(guessAction(raw)).toBeNull());
});

describe('reading files', () => {
  it('decodes UTF-8, a BOM and Windows-1252', () => {
    expect(decodeText(utf8('₹'))).toMatchObject({ text: '₹', encoding: 'UTF-8' });
    expect(decodeText(new Uint8Array([0xef, 0xbb, 0xbf, 0x41]))).toMatchObject({ text: 'A', encoding: 'UTF-8 (BOM)' });
    expect(decodeText(new Uint8Array([0x4e, 0x65, 0x73, 0x74, 0x6c, 0xe9, 0xa0]))).toMatchObject({ text: 'Nestlé\u00a0', encoding: 'Windows-1252' });
  });
  it.each([[';', 'semicolon'], ['\t', 'tab'], ['|', 'pipe'], [',', 'comma']])('finds the delimiter %j', (d, name) => {
    const rows = [['Symbol', 'Quantity', 'Avg Cost'], ['TCS', '10', '"1,25,000.50"'], ['INFY', '1,000', '"2,000.00"']];
    const q = (c: string) => (d === ',' && /,/.test(c) && !c.startsWith('"') ? `"${c}"` : c);
    expect(sniffDelimiter(rows.map((r) => r.map(q).join(d)).join('\n')).name).toBe(name);
  });
  it('refuses a PDF and an empty file with a reason', async () => {
    await expect(readBytes(utf8('%PDF-1.7'), 'a.csv')).rejects.toThrow(/PDF/);
    await expect(readBytes(utf8('  \n'), 'a.csv')).rejects.toThrow(/empty/);
  });

  it('picks the sheet with the table, and reads its date cells', async () => {
    const wb = new ExcelJS.Workbook();
    wb.addWorksheet('Summary').addRows([['Client', 'A Shah'], ['Total', 100]]);
    const s = wb.addWorksheet('Tradebook');
    s.addRow(['Statement of trades']);
    s.mergeCells('A1:F1');
    s.addRow([]);
    s.addRow(['Trade Date', 'Symbol', 'Trade Type', 'Quantity', 'Price', 'Trade ID']);
    s.addRow([new Date(Date.UTC(2026, 8, 4)), 'INFY', 'buy', 10, 1500.25, '001']);
    const file = await readBytes(new Uint8Array(await wb.xlsx.writeBuffer()), 't.xlsx');
    const o = openFile(file, []);
    expect(file.sheets[o.sheet].name).toBe('Tradebook');
    const t = o.tables[o.table];
    expect(t.headerRow).toBe(2);
    expect(parseTable(t, initialConfig(t)).rows[0]).toMatchObject({ line: 4, date: '2026-09-04', symbol: 'INFY', action: 'BUY', amount: 15002.5, tradeId: '001' });
  });

  it('reads a legacy .xls, and an HTML table named .xls without guessing its dates', async () => {
    const ws = XLSX.utils.aoa_to_sheet([['ISIN', 'Symbol', 'Net Qty', 'Avg Cost'], ['INE002A01018', 'RELIANCE', 12, 2400.5]]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Holdings');
    const xls = await readBytes(new Uint8Array(XLSX.write(wb, { type: 'array', bookType: 'biff8' })), 'h.xls');
    const t = openFile(xls, []).tables[0];
    expect(parseTable(t, initialConfig(t)).rows[0]).toMatchObject({ isin: 'INE002A01018', quantity: 12, avgCost: 2400.5 });

    const html = await readBytes(utf8('<html><table><tr><th>Trade Date</th><th>Symbol</th><th>Buy/Sell</th><th>Qty</th><th>Rate</th><th>STT</th></tr><tr><td>04/09/2026</td><td>TCS</td><td>B</td><td>1</td><td>3,000</td><td>3</td></tr></table></html>'), 'h.xls');
    const h = openFile(html, []).tables[0];
    expect(parseTable(h, initialConfig(h)).rows[0]).toMatchObject({ date: '2026-09-04', currency: 'INR', amount: 3000, charges: 3 });
  });
});

const ICICI = `Client Name:,A SHAH,,,,,,,,,
PAN,ABCDE1234F,,,,,,,,,
"Statement from 01-Sep-2026 to 30-Sep-2026",,,,,,,,,,
,,,,,,,,,,
Trade Date,Stock,ISIN Code,Exchange,Buy/Sell,Quantity,Trade Price,Brokerage,GST,STT,Stamp Duty
04/09/2026,RELIANCE-EQ,INE002A01018,NSE,Buy,"1,000","2,450.50","1,225.25",220.55,"2,450.50",367.58
25/09/2026,INFY,INE009A01021,BSE,Sell,-50,"₹1,500.00",37.5,6.75,75,0
,,,,,,,,,,
Total,,,,,950,,1262.75,227.3,2525.5,367.58
"Note: This is a computer generated statement and needs no signature",,,,,,,,,,`;

describe('an Indian tradebook', () => {
  it('skips the preamble, maps the columns and sums the charges', async () => {
    const { table, config, result } = await read(ICICI);
    expect(table.headerRow).toBe(4);
    expect(config).toMatchObject({ mode: 'transactions', defaultCurrency: 'INR' });
    expect(config.feeColumns.map((i) => table.headers[i])).toEqual(['Brokerage', 'GST', 'STT', 'Stamp Duty']);
    expect(configProblem(config)).toBeNull();
    expect(result.rows).toHaveLength(2);
    expect(result.skipped).toBe(3);
    expect(result.problems).toEqual([]);
    expect(result.rows[0]).toMatchObject({ line: 6, symbol: 'RELIANCE.NS', isin: 'INE002A01018', action: 'BUY', quantity: 1000, amount: 2450500, charges: 4263.88, date: '2026-09-04', currency: 'INR' });
    // The broker already signs the sale; it must not be negated again.
    expect(result.rows[1]).toMatchObject({ symbol: 'INFY.BO', action: 'SELL', quantity: 50, amount: 75000, date: '2026-09-25' });
  });
  it('adds charges to a buy and takes them from a sale', async () => {
    const { result } = await read(ICICI);
    expect(amountWithCharges(result.rows[0], true)).toBe(2454763.88);
    expect(amountWithCharges(result.rows[1], true)).toBe(74880.75);
    expect(amountWithCharges(result.rows[1], false)).toBe(75000);
  });
});

describe('holdings snapshots', () => {
  it('reads a Zerodha export', async () => {
    const { config, result } = await read('Instrument,Qty.,Avg. cost,LTP,Invested,Cur. val,P&L,Net chg.,Day chg.\nTCS,10,3000.5,3900,30005,39000,8995,30,1\nTotal,,,,30005,39000,8995,,');
    expect(config.mode).toBe('holdings');
    expect(result.rows).toHaveLength(1);
    expect(result.rows[0]).toMatchObject({ rawSymbol: 'TCS', quantity: 10, avgCost: 3000.5, ltp: 3900 });
    expect(result.skipped).toBe(1);
  });
  it('works out the cost from the invested value, and keeps a company called Total', async () => {
    const { result } = await read('Symbol,Company Name,Quantity,Invested Value,Current Value\nTTE,Total Energies SE,4,240,260\nTotal,,4,240,260');
    expect(result.rows).toHaveLength(1);
    expect(result.rows[0]).toMatchObject({ symbol: 'TTE', avgCost: 60 });
  });
  it('sets cash sweeps aside but keeps the CASH ticker', async () => {
    const { result } = await read('Symbol,Description,Quantity,Last Price,Average Cost Basis\nSPAXX**,FIDELITY GOVERNMENT MONEY MARKET,100,1,1\nCASH,PATHWARD FINANCIAL INC,5,70,60\nCash & Cash Investments,,100,1,1');
    expect(result.rows.map((r) => r.symbol)).toEqual(['CASH']);
    expect(result.ignored).toHaveLength(2);
  });
  it('tags mutual funds and never gives them an exchange suffix', async () => {
    const { result } = await read('Scheme Name,ISIN,Folio No,Units,Avg NAV,Current Value\nParag Parikh Flexi Cap Fund Direct Growth,INF879O01027,123/45,100.123,60.5,9000');
    expect(result.rows[0]).toMatchObject({ isFund: true, symbol: null, isin: 'INF879O01027', folio: '123/45', currency: 'INR', quantity: 100.123 });
  });
  it('reports a short position rather than dropping it', async () => {
    const { result } = await read('Symbol,Quantity,Avg Cost\nAAPL,-5,100\nMSFT,2,300');
    expect(result.problems).toHaveLength(1);
    expect(result.rows).toHaveLength(1);
  });
});

const IBKR = `Statement,Header,Field Name,Field Value
Statement,Data,BrokerName,Interactive Brokers
Open Positions,Header,DataDiscriminator,Asset Category,Currency,Symbol,Quantity,Mult,Cost Price,Cost Basis,Close Price,Value,Unrealized P/L,Code
Open Positions,Data,Summary,Stocks,USD,AAPL,10,1,150,1500,200,2000,500,
Open Positions,Data,Lot,Stocks,USD,AAPL,10,,150,1500,200,2000,500,
Open Positions,Data,Summary,Stocks,USD,BRK B,2,1,300,600,400,800,200,
Open Positions,Total,,Stocks,USD,,,,,2100,,2800,700,
Trades,Header,DataDiscriminator,Asset Category,Currency,Symbol,Date/Time,Quantity,T. Price,C. Price,Proceeds,Comm/Fee,Basis,Realized P/L,MTM P/L,Code
Trades,Data,Order,Stocks,USD,AAPL,"2026-09-04, 10:32:11",10,150,151,-1500,-1,1501,0,10,O
Trades,Data,Order,Stocks,USD,MSFT,"2026-09-05, 11:00:00",-4,300,301,1200,-1,-1000,199,4,C
Trades,SubTotal,,Stocks,USD,AAPL,,10,,,-1500,-1,1501,0,10,
Dividends,Header,Currency,Date,Description,Amount
Dividends,Data,USD,2026-09-10,AAPL(US0378331005) Cash Dividend USD 0.24 per Share (Ordinary Dividend),2.4
Dividends,Data,Total,,,2.4`;

describe('an IBKR activity statement', () => {
  it('splits into sections and never mixes them', async () => {
    const { tables, table } = await open(IBKR);
    expect(tables.map((t) => t.section)).toEqual(['Statement', 'Open Positions', 'Trades', 'Dividends']);
    expect(['Open Positions', 'Trades']).toContain(table.section);
  });
  it('reads positions once, not again as lots', async () => {
    const t = (await open(IBKR)).tables[1];
    const c = initialConfig(t);
    expect(c.mode).toBe('holdings');
    expect(parseTable(t, c).rows.map((r) => [r.symbol, r.quantity, r.avgCost])).toEqual([['AAPL', 10, 150], ['BRK-B', 2, 300]]);
  });
  it('reads trades by the sign of the quantity', async () => {
    const t = (await open(IBKR)).tables[2];
    const c = initialConfig(t);
    expect(c).toMatchObject({ mode: 'transactions', noAction: 'SIGN' });
    expect(parseTable(t, c).rows.map((r) => [r.action, r.symbol, r.quantity, r.amount, r.charges, r.date])).toEqual([
      ['BUY', 'AAPL', 10, 1500, 1, '2026-09-04'],
      ['SELL', 'MSFT', 4, 1200, 1, '2026-09-05'],
    ]);
  });
  it('reads dividends from their description', async () => {
    const t = (await open(IBKR)).tables[3];
    const c = initialConfig(t);
    expect(configProblem(c)).toBeNull();
    const r = parseTable(t, c);
    expect(r.rows).toHaveLength(1);
    expect(r.rows[0]).toMatchObject({ action: 'DIVIDEND', symbol: 'AAPL', isin: 'US0378331005', amount: 2.4 });
  });
});

describe('stacked sections', () => {
  it('finds each one by its own header and title', () => {
    const grid = `Holdings
ISIN,Symbol,Net Qty,Avg Cost
INE002A01018,RELIANCE,5,2400

Trades
Trade Date,Symbol,Action,Qty,Price
04/09/2026,TCS,Buy,1,3000
Trade Date,Symbol,Action,Qty,Price
05/09/2026,TCS,Sell,1,3100`.split('\n').map((l) => l.split(','));
    const tables = tablesIn({ name: 's', grid });
    expect(tables.map((t) => [t.section, t.headerRow])).toEqual([['Holdings', 1], ['Trades', 5]]);
    // The repeated header is a page break, not a third section or a row.
    const r = parseTable(tables[1], initialConfig(tables[1]));
    expect(r.rows).toHaveLength(2);
    expect(r.skipped).toBe(1);
  });
});

describe('US histories', () => {
  it('reads a Schwab history and says what it does not know', async () => {
    const { config, result } = await read(`"Date","Action","Symbol","Description","Quantity","Price","Fees & Comm","Amount"
"09/25/2026 as of 09/24/2026","Buy","AAPL","APPLE INC","10","$150.00","$0.03","-$1,500.03"
"09/12/2026","Reinvest Dividend","MSFT","MICROSOFT","","","","$7.50"
"09/12/2026","Reinvest Shares","MSFT","MICROSOFT","0.025","$300.00","","-$7.50"
"09/11/2026","Mystery Event","TSLA","TESLA","1","$1.00","","$1.00"
"Transactions Total","","","","","","","-$1,500.03"`);
    expect(config).toMatchObject({ mode: 'transactions', defaultCurrency: 'USD' });
    expect(result.rows.map((r) => [r.action, r.symbol, r.date, r.amount])).toEqual([
      ['BUY', 'AAPL', '2026-09-25', 1500], ['DIVIDEND', 'MSFT', '2026-09-12', 7.5], ['BUY', 'MSFT', '2026-09-12', 7.5],
    ]);
    expect(result.problems.map((p) => p.reason)).toEqual(['Action "Mystery Event" is not recognised']);
    expect(result.actions[0]).toMatchObject({ raw: 'Mystery Event', mapped: null });
  });
  it('applies an assigned action', async () => {
    const { result } = await read('Trade Date,Symbol,Action,Qty,Price\n2026-09-01,TSLA,Mystery Event,1,10', (c) => { c.actionMap = { 'MYSTERY EVENT': 'SELL' }; });
    expect(result.rows[0].action).toBe('SELL');
    expect(result.actions[0].assigned).toBe(true);
  });
  it('books a lone reinvestment as both, and a paired one as the purchase only', async () => {
    const head = 'Trade Date,Symbol,Action,Qty,Price,Amount\n';
    expect((await read(`${head}2026-09-01,VOO,Dividend Reinvestment,0.1,500,50`)).result.rows[0].action).toBe('REINVEST');
    const both = await read(`${head}2026-09-01,VOO,Dividend,,,50\n2026-09-01,VOO,Dividend Reinvestment,0.1,500,50`);
    expect(both.result.rows.map((r) => r.action)).toEqual(['DIVIDEND', 'BUY']);
  });
  it('uses the money that moved when it disagrees with quantity × price', async () => {
    const { result } = await read('Trade Date,Symbol,Action,Qty,Price,Amount\n2026-09-01,949764B94,Buy,10000,98.5,9850');
    expect(result.rows[0]).toMatchObject({ amount: 9850, needsCheck: true });
  });
});

describe('columns that need a decision', () => {
  it('splits buy and sell quantities', async () => {
    const { config, result } = await read('Trade Date,Symbol,Exchange,Buy Qty,Sell Qty,Rate\n01-Sep-2026,TCS,NSE,10,0,3000\n02-Sep-2026,TCS,NSE,,4,3100\n03-Sep-2026,TCS,NSE,1,1,3200');
    expect(config.splitQuantity).toBe(true);
    expect(result.rows.map((r) => [r.key, r.action, r.quantity])).toEqual([['2', 'BUY', 10], ['3', 'SELL', 4], ['4-0', 'BUY', 1], ['4-1', 'SELL', 1]]);
  });
  it('will not guess the side of unsigned trades', async () => {
    const { config } = await read('Trade Date,Trade ID,Symbol,Quantity,Price\n2026-09-01,99,TCS,10,3000');
    expect(config.mode).toBe('transactions');
    expect(configProblem(config)).toMatch(/action/);
  });
  it('divides pence by 100', async () => {
    const { result } = await read('Trade Date,Symbol,Exchange,Side,Quantity,Price,Currency\n01/09/2026,VOD,LSE,Buy,100,"7,250.00",GBX');
    expect(result.rows[0]).toMatchObject({ symbol: 'VOD.L', currency: 'GBP', price: 72.5, amount: 7250 });
  });
  it('does not book derivatives or unreadable dates', async () => {
    const { result } = await read('Trade Date,Symbol,Segment,Side,Quantity,Price\n01/09/2026,NIFTY26SEP,NFO,Buy,50,100\nsoon,TCS,NSE,Buy,1,1');
    expect(result.rows).toEqual([]);
    expect(result.problems).toHaveLength(2);
  });
  it('keeps the account so a combined file can be grouped', async () => {
    const { result } = await read('UCC,Trade Date,Symbol,Side,Quantity,Price\nAB12,2026-09-01,TCS,Buy,1,1\nCD34,2026-09-01,TCS,Buy,1,1');
    expect(result.rows.map((r) => r.account)).toEqual(['AB12', 'CD34']);
  });
});

describe('modes, order and currency', () => {
  it('tells the two kinds of file apart', () => {
    expect(detectMode(['Trade Date', 'Symbol', 'Buy Qty', 'Sell Qty'])).toBe('transactions');
    expect(detectMode(['Execution Date', 'Trade ID', 'Symbol', 'Qty'])).toBe('transactions');
    expect(detectMode(['Symbol', 'Net Qty', 'LTP', 'Unrealized P&L'])).toBe('holdings');
    expect(detectMode(['As Of Date', 'Symbol', 'Type', 'Quantity', 'Avg Cost'])).toBe('holdings');
  });
  it('books a newest-first file oldest first, in the order the day ran', () => {
    const rows = [['2026-09-03', 2], ['2026-09-02', 3], ['2026-09-02', 4], ['2026-09-01', 5]].map(([date, line]) => ({ date: date as string, line: line as number }));
    expect(bookingOrder(rows).map((r) => r.line)).toEqual([5, 4, 3, 2]);
    expect(bookingOrder([...rows].reverse().map((r, i) => ({ ...r, line: i }))).map((r) => r.line)).toEqual([0, 1, 2, 3]);
  });
  it('suggests a currency', async () => {
    expect(suggestCurrency((await open('ISIN,Qty\nINE002A01018,1')).table)).toBe('INR');
    expect(suggestCurrency((await open('Symbol,Qty,Price\nAAPL,1,1')).table)).toBe('USD');
  });
});

describe('presets', () => {
  const saved = (p: ReturnType<typeof toPreset>): ImportPreset => ({ ...p, id: '1', createdAt: '', updatedAt: '' });
  it('ignores case, punctuation and column order', () => {
    expect(headerFingerprint(['Trade Date', 'QTY.', 'Symbol'])).toBe(headerFingerprint(['symbol', 'Qty', 'trade-date']));
    expect(headerFingerprint(['Symbol', 'Qty'])).not.toBe(headerFingerprint(['Symbol', 'Qty', 'Price']));
  });
  it('restores a mapping onto reordered columns', async () => {
    const { table, config } = await read(ICICI, (c) => { c.actionMap = { X: 'BUY' }; c.dateFormat = 'DD/MM/YYYY'; });
    const preset = saved(toPreset('ICICIdirect Tradebook', table, 'x', config));
    const file = await readBytes(utf8('Stamp Duty,STT,GST,Brokerage,Trade Price,Quantity,Buy/Sell,Exchange,ISIN Code,Stock,Trade Date\n1,2,3,4,100,5,Buy,NSE,INE009A01021,INFY,04/09/2026'), 'y.csv');
    const o = openFile(file, [preset]);
    expect(o.preset?.name).toBe('ICICIdirect Tradebook');
    const t = o.tables[o.table];
    const r = parseTable(t, fromPreset(o.preset!, t));
    expect(r.rows[0]).toMatchObject({ symbol: 'INFY.NS', quantity: 5, amount: 500, charges: 10, date: '2026-09-04' });
  });
  it('finds a header row that was picked by hand', async () => {
    const text = 'Report\nSymbol,Quantity\nfoo,bar,baz\nTCS,5,3000';
    const file = await readBytes(utf8(text), 'z.csv');
    const { tableFromRow } = await import('./sections');
    const t = tableFromRow(file.sheets[0], 2);
    const config = initialConfig(t, 'holdings');
    config.columns.symbol = 0;
    config.columns.quantity = 1;
    config.columns.avgCost = 2;
    const o = openFile(file, [saved(toPreset('Odd', t, null, config))]);
    expect(o.preset?.name).toBe('Odd');
    expect(o.tables[0].headerRow).toBe(2);
    expect(parseTable(o.tables[0], fromPreset(o.preset!, o.tables[0])).rows[0]).toMatchObject({ quantity: 5, avgCost: 3000 });
  });
});
