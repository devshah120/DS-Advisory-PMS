import { normaliseMacro, sameMacro } from './macroCommentary';
import type { MacroEdit } from './review-pack.api';

const edit = (over: Partial<MacroEdit> = {}): MacroEdit => ({
  format: 'bullets',
  highlights: [{ title: 'Rates', body: 'Yields fell.', sentiment: 'positive' }],
  ...over,
});

describe('market commentary edits', () => {
  it('are stored trimmed, without empty points', () => {
    expect(
      normaliseMacro(
        edit({
          highlights: [
            { title: ' Rates: ', body: ' Yields\n fell. ', sentiment: 'positive' },
            { title: 'Oil', body: '  ', sentiment: 'neutral' },
          ],
        }),
      ),
    ).toEqual(edit());
  });

  it('are unchanged by spacing or an empty point, and changed by anything that prints or is saved', () => {
    const spaced = edit({ highlights: [...edit().highlights, { title: '', body: ' ', sentiment: 'neutral' }] });
    expect(sameMacro(edit(), spaced)).toBe(true);
    expect(sameMacro(edit(), edit({ format: 'paragraph' }))).toBe(false);
    expect(sameMacro(edit(), edit({ highlights: [{ title: 'Rates', body: 'Yields rose.', sentiment: 'positive' }] }))).toBe(false);
    expect(sameMacro(edit(), null)).toBe(false);
    expect(sameMacro(null, undefined)).toBe(true);
  });
});
