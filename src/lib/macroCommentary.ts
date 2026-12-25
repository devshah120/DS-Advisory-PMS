import type { MacroEdit } from './review-pack.api';

/** The server's limits (review-pack/macro/macro.types.ts), so the form stops at them too. */
export const MAX_HIGHLIGHTS = 6;
export const MAX_TITLE = 80;
export const MAX_BODY = 700;

const clean = (s: string) => s.replace(/\s+/g, ' ').trim();

/** The section as the server will store it: trimmed, and without the points left empty. */
export function normaliseMacro(edit: MacroEdit): MacroEdit {
  return {
    format: edit.format,
    highlights: edit.highlights
      .map(({ title, body, sentiment }) => ({ title: clean(title).replace(/:$/, ''), body: clean(body), sentiment }))
      .filter((h) => h.body),
  };
}

/** Whether two sections would print the same. Sentiment counts: it is part of what is saved. */
export function sameMacro(a: MacroEdit | null | undefined, b: MacroEdit | null | undefined): boolean {
  if (!a || !b) return !a && !b;
  return JSON.stringify(normaliseMacro(a)) === JSON.stringify(normaliseMacro(b));
}
