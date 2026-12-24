'use client';

import { useState } from 'react';
import { HOLDINGS } from '@/lib/site/demo-book';
import { SAMPLE_BOOK } from '@/lib/site/sample-data';
import { Slider } from './Slider';

const sum = (m: string) => HOLDINGS.filter((h) => h.market === m).reduce((s, h) => s + h.value, 0);
const INDIA = sum('India');
/** The US book in millions of dollars, at the sample rate. */
const USD = (sum('United States') * 10) / SAMPLE_BOOK.fx;

/** Move the exchange rate: the dollar book stays put and only its rupee value changes. */
export function CurrencyBridge() {
  const [fx, setFx] = useState(SAMPLE_BOOK.fx);
  const us = (USD * fx) / 10;
  const total = INDIA + us;
  return (
    <figure className="ui" aria-label="Indian and US portfolios combined at an exchange rate">
      <div className="num grid gap-px overflow-hidden rounded-3xl bg-white/15 md:grid-cols-[1fr_1fr_1.2fr]">
        <div className="bg-deep-800 p-7 sm:p-9">
          <p className="text-sm text-muted-dark">Kept in rupees</p>
          <p className="mt-2 text-4xl font-bold tracking-[-0.05em] lg:text-5xl">₹{INDIA.toFixed(2)} Cr</p>
          <p className="mt-2 text-sm text-muted-dark">Indian shares, funds, gold and cash</p>
        </div>
        <div className="bg-deep-800 p-7 sm:p-9">
          <p className="text-sm text-muted-dark">Kept in dollars</p>
          <p className="mt-2 text-4xl font-bold tracking-[-0.05em] lg:text-5xl">${USD.toFixed(2)}M</p>
          <p className="mt-2 text-sm text-muted-dark" aria-live="polite">₹{us.toFixed(2)} Cr at this rate</p>
        </div>
        <div className="bg-azure p-7 sm:p-9" aria-live="polite">
          <p className="text-sm text-white">The family, in rupees</p>
          <p className="mt-2 text-5xl font-bold tracking-[-0.055em] lg:text-6xl">₹{total.toFixed(2)} Cr</p>
          <p className="mt-2 text-sm text-white">or ${((total * 10) / fx).toFixed(2)}M</p>
        </div>
      </div>
      <div className="mt-8 max-w-xl rounded-2xl bg-white px-6 pb-3 pt-5">
        <Slider id="fx-rate" label="One dollar buys" text={`₹${fx.toFixed(1)}`} min={80} max={96} step={0.1} value={fx} onChange={setFx} />
      </div>
      <figcaption className="mt-5 text-xs text-muted-dark">Illustrative household. The starting rate is a sample, not a live quote.</figcaption>
    </figure>
  );
}
