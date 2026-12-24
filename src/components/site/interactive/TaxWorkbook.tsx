'use client';

import { useRef, useState } from 'react';
import { cn } from '@/lib/site/cn';

type Sheet = { tab: string; file: string; about: string; cell: string; formula: string; head: string[]; rows: string[][]; hot: number };

const SHEETS: Sheet[] = [
  {
    tab: 'Capital gains and 112A',
    file: 'capital-gains-FY2026-27.xlsx',
    about: 'For Indian portfolios. One line for each lot sold, with long-term and short-term gains kept apart.',
    cell: 'G2',
    formula: '=C2*(E2-F2)',
    head: ['Security', 'Bought', 'Shares', 'Sold', 'Price', 'Cost used', 'Gain', 'Term'],
    rows: [
      ['Infosys', '12 Feb 2024', '100', '07 Nov 2026', '1,602.75', '1,402.00', '20,075', 'Long'],
      ['Infosys', '20 Mar 2026', '50', '07 Nov 2026', '1,602.75', '1,488.50', '5,713', 'Short'],
      ['Asian Paints', '22 Jan 2024', '120', '14 Aug 2026', '2,688.00', '3,104.50', '(49,980)', 'Long'],
      ['HDFC Bank', '11 Mar 2024', '180', '02 Sep 2026', '1,761.20', '1,448.60', '56,268', 'Long'],
      ['Titan Company', '02 Apr 2026', '40', '19 Oct 2026', '3,541.50', '3,366.00', '7,020', 'Short'],
    ],
    hot: 6,
  },
  {
    tab: 'Schedule FA, table A3',
    file: 'schedule-fa-CY2026.xlsx',
    about: 'For Indian residents with US holdings. Covers the calendar year, in rupees, at State Bank of India’s telegraphic transfer buying rate.',
    cell: 'D2',
    formula: 'Highest close × SBI rate for that day',
    head: ['Entity', 'Acquired', 'First value ₹', 'Peak value ₹', 'Closing value ₹', 'Dividends ₹', 'Sale proceeds ₹'],
    rows: [
      ['Microsoft Corporation', '14 Mar 2024', '18,42,300', '24,10,650', '23,05,480', '12,640', '0'],
      ['Visa Inc.', '09 Sep 2024', '11,20,900', '14,86,200', '14,51,730', '9,870', '0'],
      ['Costco Wholesale', '21 Jan 2025', '9,36,450', '12,04,110', '11,68,900', '5,210', '3,42,600'],
      ['Johnson & Johnson', '03 Jun 2025', '7,08,220', '8,15,340', '7,94,060', '18,930', '0'],
    ],
    hot: 3,
  },
  {
    tab: 'US capital gains',
    file: 'us-capital-gains-2026.xlsx',
    about: 'For portfolios kept in dollars. The same lot-by-lot method, with US holding periods.',
    cell: 'F2',
    formula: '=D2-E2',
    head: ['Security', 'Acquired', 'Sold', 'Proceeds $', 'Cost $', 'Gain $', 'Term'],
    rows: [
      ['Costco Wholesale', '21 Jan 2025', '12 Aug 2026', '3,875.00', '2,960.40', '914.60', 'Long'],
      ['Alphabet', '05 Feb 2026', '18 Sep 2026', '5,764.50', '5,211.30', '553.20', 'Short'],
      ['Eli Lilly', '10 Mar 2025', '22 Oct 2026', '4,063.00', '4,402.10', '(339.10)', 'Long'],
    ],
    hot: 5,
  },
];

/** The three tax files as one workbook, with the tabs where Excel puts them. */
export function TaxWorkbook() {
  const [i, setI] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const s = SHEETS[i];
  const move = (n: number) => {
    const next = (n + SHEETS.length) % SHEETS.length;
    setI(next);
    tabs.current[next]?.focus();
  };
  return (
    <figure className="ui overflow-hidden rounded-2xl border border-line-strong bg-white shadow-float">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 border-b border-line px-4 py-3.5 text-[0.8125rem] sm:px-5">
        <p className="font-bold text-deep-900">{s.file}</p>
        <p className="text-xs text-muted">Sample data</p>
      </div>
      <div className="num flex items-center border-b border-line text-xs">
        <span className="w-14 border-r border-line px-4 py-2.5 text-muted sm:px-5">{s.cell}</span>
        <span className="px-4 py-2.5 text-deep-900">{s.formula}</span>
      </div>
      <div role="tabpanel" id="tax-sheet" aria-labelledby={`tax-tab-${i}`} tabIndex={0} className="min-h-[19.5rem] overflow-x-auto">
        <table key={s.tab} className="num rise w-full min-w-[46rem] border-collapse text-[0.8125rem]">
          <thead>
            <tr>
              {s.head.map((h, c) => (
                <th key={h} scope="col" className={cn('border-b border-r border-line bg-paper px-3 py-3 font-semibold text-muted last:border-r-0 sm:px-4', c === 0 ? 'text-left' : 'text-right')}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {s.rows.map((r, n) => (
              <tr key={n}>
                {r.map((v, c) =>
                  c === 0 ? (
                    <th key={c} scope="row" className="whitespace-nowrap border-b border-r border-line px-3 py-3.5 text-left font-semibold text-deep-900 sm:px-4">{v}</th>
                  ) : (
                    <td key={c} className={cn('whitespace-nowrap border-b border-r border-line px-3 py-3.5 text-right last:border-r-0 sm:px-4', c === s.hot ? 'font-bold' : 'text-copy', v.startsWith('(') ? 'text-loss' : c === s.hot && 'text-deep-900', n === 0 && c === s.hot && 'bg-azure-soft shadow-[inset_0_0_0_2px_#356AE6]')}>{v}</td>
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="border-t border-line px-4 py-4 text-sm leading-relaxed text-copy sm:px-5" aria-live="polite">{s.about}</p>
      <div role="tablist" aria-label="Tax reports" className="flex overflow-x-auto border-t border-line-strong bg-paper [scrollbar-width:none]" onKeyDown={(e) => { if (e.key === 'ArrowRight') move(i + 1); if (e.key === 'ArrowLeft') move(i - 1); }}>
        {SHEETS.map((x, n) => (
          <button
            key={x.tab}
            ref={(el) => {
              tabs.current[n] = el;
            }}
            id={`tax-tab-${n}`}
            type="button"
            role="tab"
            aria-selected={i === n}
            aria-controls="tax-sheet"
            tabIndex={i === n ? 0 : -1}
            onClick={() => setI(n)}
            className={cn('h-14 shrink-0 cursor-pointer whitespace-nowrap border-r border-line-strong px-5 text-sm transition-colors focus-visible:-outline-offset-2 sm:px-7', i === n ? 'bg-white font-bold text-deep-900 shadow-[inset_0_3px_0_#1BA896]' : 'text-copy hover:bg-white')}
          >
            {x.tab}
          </button>
        ))}
      </div>
    </figure>
  );
}
