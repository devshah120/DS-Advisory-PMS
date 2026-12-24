'use client';

import { useState } from 'react';
import { cn } from '@/lib/site/cn';

const SOURCES = [
  { have: 'A Zerodha account', how: 'Connect it', files: 'Kite sign-in', gives: 'The day’s trades arrive after the market closes, with a second check in the evening.', first: 'Upload a tradebook once to bring in earlier trades.', know: 'Zerodha asks the account holder to sign in each trading day.' },
  { have: 'An Excel or CSV from any broker', how: 'Upload it', files: '.xlsx .xls .csv .tsv .txt', gives: 'Trades or holdings from almost any layout. You match the columns, and the match is saved for next time.', first: 'The first file from a new broker takes a few minutes to map. After that it is a drop and a check.', know: 'Dates, quantities and a security name, symbol or ISIN are the least it needs.' },
  { have: 'A Kotak Neo statement', how: 'Upload it', files: '.pdf', gives: 'Every trade in the equity transaction statement, with each security matched by its ISIN.', first: 'Choose the portfolio, drop in the PDF and review the list.', know: 'This is the only broker PDF it reads today.' },
  { have: 'Mutual fund statements', how: 'Upload them', files: '.pdf .xlsx .csv', gives: 'Schemes, folios, units and transactions from CAMS and KFintech consolidated statements.', first: 'A detailed statement brings the full history, which is what returns are worked out from.', know: 'A summary statement brings balances only.' },
  { have: 'A demat holdings file', how: 'Check against it', files: '.xlsx .xls .csv', gives: 'A line-by-line comparison with your ledger, showing only the holdings that differ.', first: 'Works with files from Zerodha, HDFC Securities, ICICI Direct, Angel One, NSDL and CDSL.', know: 'It is used to verify the book. It doesn’t overwrite it.' },
  { have: 'A US brokerage account', how: 'Upload its file', files: '.xlsx .csv', gives: 'US shares and ETFs in a portfolio of their own, kept in dollars.', first: 'Holdings files from Interactive Brokers, Vested and Schwab can be checked against the ledger.', know: 'There is no live connection to US brokers.' },
];

/** "What do you have?" on the left, exactly what happens to it on the right. */
export function SourceFinder() {
  const [i, setI] = useState(0);
  const s = SOURCES[i];
  return (
    <div className="grid overflow-hidden rounded-3xl border border-line-strong lg:grid-cols-[1.15fr_1fr]">
      <div role="group" aria-label="What do you have?" className="bg-white">
        {SOURCES.map((x, n) => (
          <div key={x.have} className="border-b border-line-strong last:border-b-0">
            <button type="button" aria-pressed={i === n} aria-controls="source-detail" onClick={() => setI(n)} className={cn('flex w-full cursor-pointer items-center justify-between gap-6 px-5 py-5 text-left transition-colors duration-200 focus-visible:-outline-offset-2 sm:px-8 lg:py-[1.65rem]', i === n ? 'bg-azure text-white' : 'text-deep-900 hover:bg-mist')}>
              <span className="text-lg font-bold tracking-[-0.03em] sm:text-2xl">{x.have}</span>
              <span className={cn('num shrink-0 text-sm max-sm:hidden', i === n ? 'text-white' : 'text-muted')}>{x.how}</span>
            </button>
            {i === n && <div className="lg:hidden"><Detail s={x} /></div>}
          </div>
        ))}
      </div>
      <div id="source-detail" aria-live="polite" className="hidden bg-azure-soft lg:block">
        <Detail key={i} s={s} />
      </div>
    </div>
  );
}

function Detail({ s }: { s: (typeof SOURCES)[number] }) {
  return (
    <div className="rise flex h-full flex-col bg-azure-soft px-5 py-8 sm:px-8 lg:p-12">
      <p className="text-2xl font-bold leading-[1.25] tracking-[-0.035em] text-deep-900 lg:text-[2rem]">{s.gives}</p>
      <dl className="mt-10 space-y-6 text-copy lg:mt-auto">
        <div><dt className="text-sm font-bold text-deep-900">Getting started</dt><dd className="mt-1 leading-relaxed">{s.first}</dd></div>
        <div><dt className="text-sm font-bold text-deep-900">Good to know</dt><dd className="mt-1 leading-relaxed">{s.know}</dd></div>
        <div><dt className="text-sm font-bold text-deep-900">Format</dt><dd className="num mt-1">{s.files}</dd></div>
      </dl>
    </div>
  );
}
