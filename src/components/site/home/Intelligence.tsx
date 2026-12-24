'use client';

import { useMemo, useState, type CSSProperties } from 'react';
import { cn } from '@/lib/site/cn';
import { HOLDINGS, TOTAL, cr, groupBy, share, type Holding } from '@/lib/site/demo-book';
import { Reveal } from '@/components/site/ui/Motion';

type Rect = { x: number; y: number; w: number; h: number };
type Group = { label: string; holdings: Holding[]; value: number; rest?: boolean };

/** Squarified treemap: fills the box row by row, keeping tiles as close to square as it can. */
function squarify<T extends { value: number }>(items: T[], box: Rect): (T & Rect)[] {
  const out: (T & Rect)[] = [];
  let { x, y, w, h } = box;
  let left = items;
  while (left.length) {
    const scale = (w * h) / left.reduce((s, i) => s + i.value, 0);
    const column = w >= h;
    const side = column ? h : w;
    const worst = (row: T[]) => {
      const area = row.reduce((s, i) => s + i.value, 0) * scale;
      return Math.max(...row.map((i) => Math.max((side * side * i.value * scale) / (area * area), (area * area) / (side * side * i.value * scale))));
    };
    let n = 1;
    while (n < left.length && worst(left.slice(0, n + 1)) <= worst(left.slice(0, n))) n++;
    const row = left.slice(0, n);
    const rowValue = row.reduce((s, i) => s + i.value, 0);
    const depth = (rowValue * scale) / side;
    let at = column ? y : x;
    for (const i of row) {
      const len = (i.value / rowValue) * side;
      out.push(column ? { ...i, x, y: at, w: depth, h: len } : { ...i, x: at, y, w: len, h: depth });
      at += len;
    }
    if (column) {
      x += depth;
      w -= depth;
    } else {
      y += depth;
      h -= depth;
    }
    left = left.slice(n);
  }
  return out;
}

/** Tiles for a stage of the given shape, grouped, as percentages of the stage. */
function layout(groups: Group[], aspect: number) {
  const W = 100 * aspect;
  const pc = (n: number) => `${Math.round(n * 100) / 100}%`;
  return new Map(
    squarify(groups, { x: 0, y: 0, w: W, h: 100 }).flatMap((g) =>
      squarify([...g.holdings].sort((a, b) => b.value - a.value), g).map((t) => [
        t.id,
        { group: g.label, rest: g.rest, w: t.w, h: t.h, l: pc(t.x / aspect), t: pc(t.y), wp: pc(t.w / aspect), hp: pc(t.h) },
      ] as const),
    ),
  );
}

const EQUITY = HOLDINGS.filter((h) => h.sector);
const EQUITY_TOTAL = EQUITY.reduce((s, h) => s + h.value, 0);
const bySize = [...HOLDINGS].sort((a, b) => b.value - a.value);
const top5 = bySize.filter((h) => h.assetClass !== 'Cash').slice(0, 5);

type Lens = { key: string; label: string; question: string; groups: Group[]; answer: (g: Group) => string; detail: string };

const LENSES: Lens[] = [
  {
    key: 'class',
    label: 'Asset class',
    question: 'What is it invested in?',
    groups: groupBy((h) => h.assetClass),
    answer: (g) => `${share(g.value).toFixed(1)}% is in ${g.label.toLowerCase()}`,
    detail: 'Direct shares carry most of the household. Funds, bonds, gold and cash share the rest.',
  },
  {
    key: 'market',
    label: 'Market',
    question: 'Which country is it in?',
    groups: groupBy((h) => h.market),
    answer: (g) => `${share(g.value).toFixed(1)}% is in ${g.label}`,
    detail: 'The US book is kept in dollars and shown here in rupees, at ₹88.40 to the dollar.',
  },
  {
    key: 'sector',
    label: 'Sector',
    question: 'Which industries does it lean on?',
    groups: [
      ...groupBy((h) => h.sector as string, EQUITY),
      { label: 'Funds, bonds, gold and cash', holdings: HOLDINGS.filter((h) => !h.sector), value: TOTAL - EQUITY_TOTAL, rest: true },
    ],
    answer: (g) => `${((g.value / EQUITY_TOTAL) * 100).toFixed(1)}% of equity is in ${g.label.toLowerCase()}`,
    detail: 'Sectors are measured against directly held shares only, so a fund never blurs the figure.',
  },
  {
    key: 'concentration',
    label: 'Concentration',
    question: 'How much rests on a few names?',
    groups: [
      { label: 'Five largest', holdings: top5, value: top5.reduce((s, h) => s + h.value, 0) },
      { label: 'Everything else', holdings: bySize.filter((h) => !top5.includes(h)), value: TOTAL - top5.reduce((s, h) => s + h.value, 0), rest: true },
    ],
    answer: (g) => `Five holdings make up ${share(g.value).toFixed(1)}%`,
    detail: `The largest single position is ${bySize[0].name}, at ${share(bySize[0].value).toFixed(1)}% of the total.`,
  },
];

/** One portfolio, four questions. The same tiles regroup for each. */
export function Intelligence() {
  const [key, setKey] = useState('sector');
  const [focus, setFocus] = useState<string | null>(null);
  const lens = LENSES.find((l) => l.key === key)!;
  const main = lens.groups[0];
  const lit = focus ?? main.label;

  const [wide, tall] = useMemo(() => [layout(lens.groups, 1.7), layout(lens.groups, 0.87)], [lens]);

  return (
    <section aria-labelledby="intel-title" className="bg-white py-20 sm:py-28 lg:py-36">
      <div className="shell">
        <Reveal className="grid gap-6 lg:grid-cols-[1.5fr_1fr] lg:items-end lg:gap-20">
          <h2 id="intel-title" className="max-w-[15ch] text-display-xl font-bold text-balance">
            See more than just your portfolio value.
          </h2>
          <p className="lede max-w-measure lg:pb-2">A total tells you how much. Ask the same portfolio a better question and it rearranges itself to answer.</p>
        </Reveal>

        <Reveal className="mt-12 lg:mt-16">
          <div role="group" aria-label="Look at the portfolio by" className="-mx-5 flex gap-7 overflow-x-auto border-b border-line-strong px-5 [scrollbar-width:none] sm:mx-0 sm:gap-10 sm:px-0">
            {LENSES.map((l) => (
              <button
                key={l.key}
                type="button"
                aria-pressed={key === l.key}
                onClick={() => {
                  setKey(l.key);
                  setFocus(null);
                }}
                className={cn(
                  'relative min-h-12 shrink-0 cursor-pointer pb-3 text-lg font-bold tracking-[-0.025em] transition-colors sm:text-xl',
                  key === l.key ? 'text-deep-900 after:absolute after:inset-x-0 after:-bottom-px after:h-[3px] after:bg-azure' : 'text-muted hover:text-deep-900',
                )}
              >
                {l.label}
              </button>
            ))}
          </div>

          <div className="mt-6 grid gap-8 lg:grid-cols-[2.2fr_1fr] lg:gap-12">
            <div className="ui relative aspect-[0.87] w-full sm:aspect-[1.7]" role="img" aria-label={`Sample portfolio by ${lens.label.toLowerCase()}: ${lens.groups.map((g) => `${g.label} ${share(g.value).toFixed(1)}%`).join(', ')}`}>
              {HOLDINGS.map((h) => {
                const t = wide.get(h.id)!;
                const m = tall.get(h.id)!;
                const on = t.group === lit;
                return (
                  <div
                    key={h.id}
                    className="absolute left-[var(--ml)] top-[var(--mt)] h-[var(--mh)] w-[var(--mw)] p-[2px] transition-[left,top,width,height] duration-700 ease-smooth sm:left-[var(--l)] sm:top-[var(--t)] sm:h-[var(--h)] sm:w-[var(--w)]"
                    style={{ '--l': t.l, '--t': t.t, '--w': t.wp, '--h': t.hp, '--ml': m.l, '--mt': m.t, '--mw': m.wp, '--mh': m.hp } as CSSProperties}
                    onPointerEnter={() => setFocus(t.group)}
                    onPointerLeave={() => setFocus(null)}
                    title={`${h.name}: ${cr(h.value)}, ${share(h.value).toFixed(1)}%`}
                  >
                    <div className={cn('flex h-full flex-col justify-between overflow-hidden rounded-lg p-2 transition-colors duration-500 sm:rounded-xl sm:p-3', on ? 'bg-azure text-white' : t.rest ? 'bg-sand text-copy' : 'bg-azure-soft text-deep-900')}>
                      <TileText name={h.short ?? h.name} pct={share(h.value)} show={m.w > 17 && m.h > 11} wide={t.w > 19 && t.h > 15} />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-col">
              <p className="font-semibold text-muted">{lens.question}</p>
              <p key={lens.key} className="rise mt-3 text-[clamp(1.75rem,2.6vw,2.25rem)] font-bold leading-[1.12] tracking-[-0.04em] text-deep-900 text-balance">{lens.answer(main)}.</p>
              <p className="mt-4 leading-[1.65] text-copy">{lens.detail}</p>
              <ul className="mt-8 border-b border-line-strong lg:mt-auto">
                {lens.groups.map((g) => {
                  const on = g.label === lit;
                  return (
                    <li key={g.label} className="border-t border-line-strong">
                      <button type="button" onPointerEnter={(e) => e.pointerType === 'mouse' && setFocus(g.label)} onPointerLeave={() => setFocus(null)} onFocus={() => setFocus(g.label)} onBlur={() => setFocus(null)} onClick={() => setFocus(g.label)} className="flex min-h-11 w-full cursor-pointer items-center gap-3 py-2 text-left text-[0.9375rem]">
                        <span className={cn('h-2.5 w-2.5 rounded-[3px] transition-colors duration-300', on ? 'bg-azure' : g.rest ? 'bg-line-strong' : 'bg-[#BFD0F8]')} aria-hidden="true" />
                        <span className={cn('flex-1', on ? 'font-bold text-deep-900' : 'text-copy')}>{g.label}</span>
                        <span className="num font-semibold text-deep-900">{cr(g.value)}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
          <p className="mt-6 text-sm text-muted">Illustrative household of {cr(TOTAL)}. Tile size is the holding’s share of the total.</p>
        </Reveal>
      </div>
    </section>
  );
}

/** Labels only where they fit; every tile also names itself on hover and in the list. */
function TileText({ name, pct, show, wide }: { name: string; pct: number; show: boolean; wide: boolean }) {
  const cls = cn(show ? 'max-sm:block' : 'max-sm:hidden', wide ? 'sm:block' : 'sm:hidden');
  return (
    <>
      <span className={cn('text-[0.6875rem] font-semibold leading-tight sm:text-[0.8125rem]', cls)}>{name}</span>
      <span className={cn('num text-[0.6875rem] font-medium sm:text-[0.8125rem]', cls)}>{pct.toFixed(1)}%</span>
    </>
  );
}
