import type { ActionType, Edits, HubEvent, Terms } from './ca-hub.api';

/** The figures of a corporate action as a form edits them, and back. */

const TYPE_LABEL: Record<ActionType, string> = {
  STOCK_SPLIT: 'Split',
  REVERSE_SPLIT: 'Reverse Split',
  BONUS_ISSUE: 'Bonus',
  STOCK_DIVIDEND: 'Stock Dividend',
  DIVIDEND: 'Dividend',
  SPECIAL_DIVIDEND: 'Special Dividend',
  CASH_DISTRIBUTION: 'Cash Distribution',
  RETURN_OF_CAPITAL: 'Return of Capital',
  DEMERGER: 'Demerger',
  SPIN_OFF: 'Spin-off',
  MERGER: 'Merger',
  ACQUISITION: 'Acquisition',
  TICKER_CHANGE: 'Symbol Change',
  RIGHTS_ISSUE: 'Rights Issue',
  BUYBACK: 'Buyback',
};
/** Older feeds also stored kinds the Hub does not book, such as DELISTING. */
export const typeLabel = (t: string): string => TYPE_LABEL[t as ActionType] ?? t.toLowerCase().replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase());

/** What can be typed in by hand. A reverse split is a split with fewer new shares. */
export const MANUAL_TYPES: ActionType[] = ['DEMERGER', 'STOCK_SPLIT', 'BONUS_ISSUE', 'STOCK_DIVIDEND', 'DIVIDEND', 'SPECIAL_DIVIDEND', 'RETURN_OF_CAPITAL', 'MERGER', 'TICKER_CHANGE', 'RIGHTS_ISSUE', 'BUYBACK'];

const RATIO: ActionType[] = ['STOCK_SPLIT', 'REVERSE_SPLIT', 'BONUS_ISSUE', 'STOCK_DIVIDEND'];
const CASH: ActionType[] = ['DIVIDEND', 'SPECIAL_DIVIDEND', 'CASH_DISTRIBUTION', 'RETURN_OF_CAPITAL'];
const SWAP: ActionType[] = ['MERGER', 'ACQUISITION'];
/** Each client chose, so each client is confirmed. */
const PER_CLIENT: ActionType[] = ['RIGHTS_ISSUE', 'BUYBACK', ...SWAP];

export const isRatio = (t: ActionType) => RATIO.includes(t);
export const isCash = (t: ActionType) => CASH.includes(t);
export const isSwap = (t: ActionType) => SWAP.includes(t);
export const needsClientChoice = (t: ActionType) => PER_CLIENT.includes(t);
export const addsShares = (t: ActionType) => t === 'BONUS_ISSUE' || t === 'STOCK_DIVIDEND';

export interface TermsForm {
  exDate: string;
  recordDate: string;
  paymentDate: string;
  newRatio: string;
  oldRatio: string;
  cashAmount: string;
  newSymbol: string;
  newCompany: string;
  entitlementRatio: string;
  resultingCostPct: string;
  exchangeRatio: string;
  cashPerShare: string;
  cashCostPct: string;
  subscriptionRatio: string;
  subscriptionPrice: string;
}

export const EMPTY_TERMS: TermsForm = {
  exDate: '', recordDate: '', paymentDate: '', newRatio: '', oldRatio: '', cashAmount: '', newSymbol: '', newCompany: '',
  entitlementRatio: '', resultingCostPct: '', exchangeRatio: '', cashPerShare: '', cashCostPct: '', subscriptionRatio: '', subscriptionPrice: '',
};

type Field = keyof TermsForm;
type DetailField = keyof Terms;
const DETAILS: DetailField[] = ['entitlementRatio', 'resultingCostPct', 'exchangeRatio', 'cashPerShare', 'cashCostPct', 'subscriptionRatio', 'subscriptionPrice'];

/** The fields each kind of action has, in the order the form shows them. */
export function fieldsFor(type: ActionType): Field[] {
  if (isRatio(type)) return ['exDate', 'recordDate', 'newRatio', 'oldRatio'];
  if (isCash(type)) return ['exDate', 'recordDate', 'paymentDate', 'cashAmount'];
  if (isSwap(type)) return ['exDate', 'newSymbol', 'newCompany', 'exchangeRatio', 'cashPerShare', 'cashCostPct'];
  switch (type) {
    case 'DEMERGER':
    case 'SPIN_OFF':
      return ['exDate', 'newSymbol', 'newCompany', 'entitlementRatio', 'resultingCostPct'];
    case 'TICKER_CHANGE':
      return ['exDate', 'newSymbol', 'newCompany'];
    case 'RIGHTS_ISSUE':
      return ['exDate', 'recordDate', 'paymentDate', 'subscriptionRatio', 'subscriptionPrice'];
    case 'BUYBACK':
      return ['exDate', 'recordDate', 'paymentDate', 'cashAmount'];
    default:
      return ['exDate'];
  }
}

const text = (v: unknown) => (typeof v === 'number' || typeof v === 'string' ? String(v) : '');

export function termsOf(e: HubEvent): TermsForm {
  const form = { ...EMPTY_TERMS };
  for (const f of Object.keys(form) as Field[]) {
    form[f] = text((DETAILS as string[]).includes(f) ? e.details[f] : e[f as Exclude<Field, DetailField>]);
  }
  return form;
}

const DATES: Field[] = ['exDate', 'recordDate', 'paymentDate'];
const WORDS: Field[] = ['newSymbol', 'newCompany'];
const OPTIONAL: Field[] = ['recordDate', 'paymentDate', 'newCompany', 'cashPerShare', 'cashCostPct'];
const PERCENT: Field[] = ['resultingCostPct', 'cashCostPct'];
const MAY_BE_ZERO: Field[] = ['resultingCostPct', 'cashCostPct', 'cashPerShare', 'exchangeRatio', 'subscriptionPrice'];

/** What is wrong with each field. Empty when the terms are complete. */
export function termErrors(type: ActionType, form: TermsForm): Partial<Record<Field, string>> {
  const errors: Partial<Record<Field, string>> = {};
  for (const f of fieldsFor(type)) {
    const value = form[f].trim();
    if (!value) {
      if (!OPTIONAL.includes(f)) errors[f] = 'Required';
      continue;
    }
    if (DATES.includes(f) || WORDS.includes(f)) continue;
    const n = Number(value);
    if (!Number.isFinite(n) || n < 0 || (n === 0 && !MAY_BE_ZERO.includes(f))) errors[f] = 'Enter a number above 0';
    else if (PERCENT.includes(f) && n > 100) errors[f] = '100 at most';
  }
  if (isSwap(type)) {
    const shares = Number(form.exchangeRatio) || 0;
    const cash = Number(form.cashPerShare) || 0;
    if (!form.exchangeRatio.trim() && cash > 0) delete errors.exchangeRatio;
    if (shares === 0 && cash > 0) delete errors.newSymbol;
    if (shares === 0 && cash === 0 && !errors.exchangeRatio) errors.exchangeRatio = 'Enter shares, cash, or both';
    if (shares > 0 && cash > 0 && !form.cashCostPct.trim()) errors.cashCostPct = 'Required when cash is paid as well';
  }
  if (isRatio(type) && !errors.newRatio && !errors.oldRatio && !addsShares(type) && Number(form.newRatio) === Number(form.oldRatio)) errors.newRatio = 'This ratio changes nothing';
  return errors;
}

/** The fields that differ from `from`, or undefined when none do. */
export function editsFrom(type: ActionType, form: TermsForm, from: TermsForm = EMPTY_TERMS): Edits | undefined {
  const edits: Record<string, unknown> = {};
  const details: Record<string, number> = {};
  for (const f of fieldsFor(type)) {
    const value = form[f].trim();
    if (value === from[f].trim()) continue;
    if (DATES.includes(f)) {
      if (value) edits[f] = value;
      else if (f !== 'exDate') edits[f] = null;
    } else if (WORDS.includes(f)) {
      if (value) edits[f] = f === 'newSymbol' ? value.toUpperCase() : value;
      else if (f === 'newCompany') edits[f] = null;
    } else if ((DETAILS as string[]).includes(f)) {
      // An emptied optional figure is zero: there is no "unset" on a saved one.
      details[f] = value ? Number(value) : 0;
    } else if (value) edits[f] = Number(value);
  }
  if (Object.keys(details).length > 0) edits.details = details;
  return Object.keys(edits).length > 0 ? (edits as Edits) : undefined;
}

/** The day it can be applied from: a dividend's payment day, otherwise the ex-date. */
export const appliesFrom = (type: ActionType, form: TermsForm): string => (isCash(type) && form.paymentDate) || form.exDate;

/** The resulting holding, said plainly: "1 share becomes 8". */
export function ratioInWords(type: ActionType, form: TermsForm): string | null {
  const [n, o] = [Number(form.newRatio), Number(form.oldRatio)];
  if (!isRatio(type) || !(n > 0) || !(o > 0)) return null;
  const after = addsShares(type) ? n + o : n;
  const show = (x: number) => String(Number(x.toFixed(6)));
  return `${show(o)} ${o === 1 ? 'share becomes' : 'shares become'} ${show(after)}.`;
}
