'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { cn } from '@/lib/site/cn';
import { buttonBase, buttonSizes, buttonVariants } from '@/components/site/ui/Button';
import { Slider } from './Slider';

const WHO = [
  { label: 'Myself', org: 'Individual investor', says: 'my own investments' },
  { label: 'A family', org: 'Family office', says: 'a family' },
  { label: 'Clients', org: 'Wealth management firm', says: 'clients of a wealth firm' },
  { label: 'Clients I advise', org: 'Financial advisory firm', says: 'clients I advise' },
  { label: 'Trusts or tax clients', org: 'CA or trusteeship firm', says: 'trusts or tax clients' },
];
const PORTFOLIOS = ['1', '2 to 5', '6 to 20', '21 to 50', '51 to 200', 'over 200'];
const PEOPLE = ['just me', '2 or 3 people', '4 to 10 people', 'over 10 people'];
const MARKETS = ['India', 'the US', 'India and the US'];
const HISTORY = [
  { label: 'Start fresh', says: 'We’d start from today’s holdings.' },
  { label: 'Bring past records', says: 'We’d bring our past transactions with us.' },
];

const pill = (on: boolean) => cn('min-h-12 cursor-pointer rounded-xl border px-5 py-2.5 font-bold tracking-[-0.02em] transition-colors duration-200', on ? 'border-deep-900 bg-deep-900 text-white' : 'border-line-strong bg-white text-copy hover:border-deep-900/50');

/** Builds a pricing request in plain words and hands it to the contact form. */
export function PricingRequest() {
  const [who, setWho] = useState(2);
  const [n, setN] = useState(3);
  const [people, setPeople] = useState(1);
  const [market, setMarket] = useState(2);
  const [history, setHistory] = useState(1);

  const count = PORTFOLIOS[n];
  const folio = n === 0 ? 'portfolio' : 'portfolios';
  const note = `I look after ${WHO[who].says}: ${count} ${folio}, invested in ${MARKETS[market]}. Signing in: ${PEOPLE[people]}. ${HISTORY[history].says} Please send me pricing.`;
  const href = `/contact?topic=pricing&for=${encodeURIComponent(WHO[who].org)}&note=${encodeURIComponent(note)}`;
  const B = ({ children }: { children: React.ReactNode }) => <span className="text-ice">{children}</span>;

  const group = (legend: string, options: string[], value: number, on: (i: number) => void) => (
    <fieldset>
      <legend className="text-lg font-bold tracking-[-0.025em] text-deep-900">{legend}</legend>
      <div className="mt-3 flex flex-wrap gap-2">
        {options.map((o, i) => <button key={o} type="button" aria-pressed={value === i} onClick={() => on(i)} className={pill(value === i)}>{o}</button>)}
      </div>
    </fieldset>
  );

  return (
    <div className="grid overflow-hidden rounded-[2rem] shadow-float lg:grid-cols-[1.15fr_1fr]">
      <div className="space-y-9 bg-white p-6 sm:p-10 lg:p-12">
        {group('Whose money is it?', WHO.map((w) => w.label), who, setWho)}
        <Slider id="price-portfolios" label="How many portfolios?" text={count} min={0} max={PORTFOLIOS.length - 1} value={n} onChange={setN} />
        <Slider id="price-people" label="Who needs to sign in?" text={PEOPLE[people]} min={0} max={PEOPLE.length - 1} value={people} onChange={setPeople} />
        {group('Where is it invested?', ['India', 'United States', 'Both'], market, setMarket)}
        {group('And the past?', HISTORY.map((h) => h.label), history, setHistory)}
      </div>
      <div className="on-dark flex flex-col bg-deep-900 p-6 text-white sm:p-10 lg:p-12">
        <p className="text-muted-dark">Your request</p>
        <p className="mt-6 text-[clamp(1.5rem,2.4vw,2.125rem)] font-bold leading-[1.32] tracking-[-0.035em]" aria-live="polite">
          I look after <B>{WHO[who].says}</B>: <B>{count} {folio}</B>, invested in <B>{MARKETS[market]}</B>. Signing in: <B>{PEOPLE[people]}</B>. {HISTORY[history].says}
        </p>
        <div className="mt-auto pt-12">
          <Link href={href} className={cn(buttonBase, buttonVariants.light, buttonSizes.lg, 'w-full')}>
            Request Pricing <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <p className="mt-4 text-sm leading-relaxed text-muted-dark">This opens our contact form with the text filled in. You can change it before you send it.</p>
        </div>
      </div>
    </div>
  );
}
