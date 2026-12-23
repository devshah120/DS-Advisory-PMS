import type { CanonicalAction } from './types';

/**
 * Action labels as Indian and global brokers print them.
 *
 * `guessAction` returns null for anything it does not recognise. The mapper
 * then asks the user, because a mislabelled row changes a client's return.
 */

/** The identity of a label: case, punctuation and spacing do not matter. */
export const actionKey = (raw: string) => raw.toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim();

const EXACT: Record<string, CanonicalAction> = {
  BUY: 'BUY', B: 'BUY', BOT: 'BUY', BOUGHT: 'BUY', PURCHASE: 'BUY', PUR: 'BUY', P: 'BUY', SIP: 'BUY', 'YOU BOUGHT': 'BUY',
  ALLOTMENT: 'BUY', 'IPO ALLOTMENT': 'BUY', NFO: 'BUY', 'SWITCH IN': 'BUY', 'STP IN': 'BUY', 'NEW PURCHASE': 'BUY',
  'ADDITIONAL PURCHASE': 'BUY', LUMPSUM: 'BUY', 'BUY TO OPEN': 'BUY', 'BUY TO COVER': 'BUY',
  REINVESTMENT: 'BUY', 'REINVEST SHARES': 'BUY',
  SELL: 'SELL', S: 'SELL', SLD: 'SELL', SOLD: 'SELL', SALE: 'SELL', REDEMPTION: 'SELL', REDEEM: 'SELL', R: 'SELL', SWP: 'SELL',
  'YOU SOLD': 'SELL', 'SWITCH OUT': 'SELL', 'STP OUT': 'SELL',
  DIV: 'DIVIDEND', DIVIDEND: 'DIVIDEND', DIVIDENDS: 'DIVIDEND', IDCW: 'DIVIDEND', 'IDCW PAYOUT': 'DIVIDEND', 'CASH DIVIDEND': 'DIVIDEND',
  'QUALIFIED DIVIDEND': 'DIVIDEND', 'NON QUALIFIED DIV': 'DIVIDEND', 'SPECIAL DIVIDEND': 'DIVIDEND', 'REINVEST DIVIDEND': 'DIVIDEND',
  'QUAL DIV REINVEST': 'DIVIDEND', 'SPECIAL QUAL DIV': 'DIVIDEND', 'PR YR CASH DIV': 'DIVIDEND',
  'DIVIDEND REINVESTMENT': 'REINVEST', 'DIVIDEND REINVEST': 'REINVEST', 'DIVIDEND REINVESTED': 'REINVEST', DRIP: 'REINVEST',
  'IDCW REINVESTMENT': 'REINVEST', 'IDCW REINVEST': 'REINVEST', 'DIV REINVESTMENT': 'REINVEST', 'DIV REINVEST': 'REINVEST',
  'STOCK DIVIDEND': 'BONUS', 'STOCK DIV': 'BONUS',
  BONUS: 'BONUS', 'BONUS ISSUE': 'BONUS', 'BONUS SHARES': 'BONUS',
  SPLIT: 'SPLIT', 'STOCK SPLIT': 'SPLIT', 'FORWARD SPLIT': 'SPLIT', 'REVERSE SPLIT': 'SPLIT', 'SHARE SPLIT': 'SPLIT',
  INTEREST: 'INTEREST', INT: 'INTEREST', 'CREDIT INTEREST': 'INTEREST', 'BOND INTEREST': 'INTEREST',
  FEE: 'FEE', FEES: 'FEE', CHARGES: 'FEE', 'SERVICE FEE': 'FEE', 'ADR MGMT FEE': 'FEE', 'ADR FEE': 'FEE', 'FOREIGN CUSTODY FEE': 'FEE',
  AMC: 'FEE', 'DP CHARGES': 'FEE', 'ADVISORY FEE': 'FEE',
  TAX: 'TAX', TDS: 'TAX', 'WITHHOLDING TAX': 'TAX', 'FOREIGN TAX PAID': 'TAX', 'FOREIGN TAX WITHHELD': 'TAX', 'NRA TAX ADJ': 'TAX',
  'NRA WITHHOLDING': 'TAX',
  'TRANSFER IN': 'TRANSFER_IN', 'TRANSFERRED IN': 'TRANSFER_IN', 'OFF MARKET CREDIT': 'TRANSFER_IN', 'SHARES RECEIVED': 'TRANSFER_IN',
  'TRANSFER OUT': 'TRANSFER_OUT', 'TRANSFERRED OUT': 'TRANSFER_OUT', 'OFF MARKET DEBIT': 'TRANSFER_OUT',
  'BANK INTEREST': 'IGNORE', SWEEP: 'IGNORE', 'CASH SWEEP': 'IGNORE', JOURNAL: 'IGNORE', 'MONEYLINK TRANSFER': 'IGNORE',
  DEPOSIT: 'IGNORE', WITHDRAWAL: 'IGNORE', 'FUNDS RECEIVED': 'IGNORE', 'WIRE FUNDS': 'IGNORE',
};

/**
 * Long labels that carry the security or the reason ("YOU BOUGHT APPLE INC
 * (AAPL) (Cash)", "Purchase - Systematic Investment"). Order matters: a cash
 * sweep must be caught before the word "purchase" is.
 */
const PATTERNS: Array<[RegExp, CanonicalAction]> = [
  [/\b(SPAXX|FDRXX|FCASH|SWVXX|VMFXX|QACDS|SWEEP|CORE ACCOUNT|MONEY MARKET)\b/, 'IGNORE'],
  [/^(ELECTRONIC FUNDS TRANSFER|WIRE (?:TRANSFER|IN|OUT|RECEIVED|SENT)|DIRECT (?:DEPOSIT|DEBIT)|MONEYLINK|ACH)\b/, 'IGNORE'],
  [/^(DIVIDEND|DIV|IDCW)\b.*\bREINVEST/, 'REINVEST'],
  [/^REINVEST(MENT)?\b/, 'BUY'],
  [/^YOU BOUGHT\b/, 'BUY'],
  [/^YOU SOLD\b/, 'SELL'],
  [/\b(SWITCH|STP) IN\b|\bSWITCHED IN\b|\bIN (?:VIA )?(?:SWITCH|STP)\b/, 'BUY'],
  [/\b(SWITCH|STP) OUT\b|\bSWITCHED OUT\b/, 'SELL'],
  [/\b(SYSTEMATIC INVESTMENT|SIP)\b/, 'BUY'],
  [/\b(SYSTEMATIC WITHDRAWAL|SWP|REDEMPTION|REDEEMED)\b/, 'SELL'],
  [/^(PURCHASE|PURCHASED|BUY|BOUGHT|SUBSCRIPTION)\b/, 'BUY'],
  [/^(SELL|SOLD|SALE)\b/, 'SELL'],
  [/\b(FOREIGN TAX|WITHHOLDING|WITHHELD|TDS)\b/, 'TAX'],
  [/\bSTOCK DIVIDEND\b/, 'BONUS'],
  [/\b(DIVIDEND|IDCW)\b/, 'DIVIDEND'],
  [/\bBONUS\b/, 'BONUS'],
  [/\bSPLIT\b/, 'SPLIT'],
  [/\bINTEREST\b/, 'INTEREST'],
  [/\b(FEE|FEES|CHARGES?)\b/, 'FEE'],
  [/^(TRANSFER(?:RED)? (?:OF )?(?:ASSETS|SHARES|SECURITIES)).*\b(IN|RECEIVED)\b/, 'TRANSFER_IN'],
  [/^(TRANSFER(?:RED)? (?:OF )?(?:ASSETS|SHARES|SECURITIES)).*\b(OUT|DELIVERED)\b/, 'TRANSFER_OUT'],
];

export function guessAction(raw: string): CanonicalAction | null {
  const key = actionKey(raw);
  if (!key) return null;
  if (EXACT[key]) return EXACT[key];
  // A reversal undoes another row of the file. Booking or ignoring it on a
  // guess would leave the row it undoes standing, so the user decides.
  if (/\b(REJECT\w*|REVERS(?:AL|ED)|CANCELL?ED|CANCELLATION)\b/.test(key)) return null;
  // "TRANSFER IN" is exact above. A longer "Transfer in …" is not a purchase.
  if (/^TRANSFER(RED)? IN\b/.test(key)) return 'TRANSFER_IN';
  if (/^TRANSFER(RED)? OUT\b/.test(key)) return 'TRANSFER_OUT';
  return PATTERNS.find(([re]) => re.test(key))?.[1] ?? null;
}
