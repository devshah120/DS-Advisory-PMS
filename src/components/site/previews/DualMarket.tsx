import { SAMPLE_BOOK, consolidated } from '@/lib/site/sample-data';
import { crore, usdM } from '@/lib/site/format';
import { cn } from '@/lib/site/cn';
import { Rosette } from '@/components/site/ui/Rosette';
import { SampleTag } from '@/components/site/ui/SampleTag';

const BOOKS = [
  {
    key: 'in',
    glyph: '₹',
    name: 'Indian book',
    value: crore(SAMPLE_BOOK.india.value),
    xirr: SAMPLE_BOOK.india.xirr,
    basis: 'in rupees',
    detail: 'NSE and BSE securities at exchange prices, mutual funds at AMFI NAV, measured against an Indian index.',
    ink: 'bg-aqua-soft',
    line: 'text-aqua/65',
    seal: 'rupee',
  },
  {
    key: 'us',
    glyph: '$',
    name: 'US book',
    value: usdM(SAMPLE_BOOK.us.value),
    xirr: SAMPLE_BOOK.us.xirr,
    basis: 'in dollars',
    detail: 'NYSE and Nasdaq securities at US prices, with their own corporate actions, measured against a US index.',
    ink: 'bg-azure-soft',
    line: 'text-azure/65',
    seal: 'dollar',
  },
] as const;

/** Two notes in two inks, and the total they make at a stated rate. */
export function DualMarket() {
  const c = consolidated();
  return (
    <div className="text-deep-900">
      <div className="grid md:grid-cols-2">
        {BOOKS.map((b) => (
          <article key={b.key} className={cn('relative flex min-h-[28rem] flex-col overflow-hidden p-7 sm:p-10 lg:min-h-[36rem]', b.ink)}>
            <Rosette seal={b.seal} glyph={b.glyph} className={cn('absolute -right-28 -top-24 w-[27rem] [mask-image:linear-gradient(to_bottom,black_58%,transparent_80%)] lg:-right-24 lg:-top-20 lg:w-[33rem]', b.line)} />
            <h3 className="relative text-xl font-semibold">{b.name}</h3>
            <div className="relative mt-auto pt-56">
              <p className="num font-display text-[clamp(2.25rem,5vw,4rem)] font-semibold leading-none tracking-[-0.035em]">{b.value}</p>
              <p className="num mt-3 font-medium">
                {b.xirr.toFixed(1)}% XIRR a year, {b.basis}
              </p>
              <p className="mt-4 max-w-md text-[0.9375rem] leading-relaxed text-copy/90">{b.detail}</p>
            </div>
          </article>
        ))}
      </div>
      <div className="grid gap-5 border border-t-0 border-line-strong bg-white p-7 sm:p-10 md:grid-cols-2 md:items-end md:gap-0">
        <div>
          <p className="font-medium text-muted">Both books together</p>
          <p className="num mt-2 font-display text-[clamp(2.25rem,5vw,4rem)] font-semibold leading-none tracking-[-0.035em]">{crore(c.value)}</p>
        </div>
        <div className="md:pl-10">
          <p className="max-w-md text-[0.9375rem] leading-relaxed text-copy/90">
            The US book is converted at a stated rate, here ₹{SAMPLE_BOOK.fx.toFixed(2)} to the dollar.
          </p>
          <SampleTag className="mt-4" />
        </div>
      </div>
    </div>
  );
}
