import { type CSSProperties } from 'react';
import { cn } from '@/lib/site/cn';
import { TOTAL, YEAR, cr } from '@/lib/site/demo-book';
import { Reveal } from '@/components/site/ui/Motion';
import { TextLink } from '@/components/site/ui/Button';
import { NestedOrbits } from '@/components/site/charts/NestedOrbits';
import { FileToLedger } from '@/components/site/previews/FileToLedger';
import { ReportFan } from '@/components/site/previews/ReportFan';

/** Four advantages, each with its own composition. */
export function Advantage() {
  return (
    <section id="advantage" aria-labelledby="advantage-title" className="overflow-hidden bg-paper py-20 sm:py-28 lg:py-36">
      <div className="shell">
        <Reveal>
          <h2 id="advantage-title" className="max-w-[13ch] text-display-xl font-bold text-balance">
            Your entire wealth. Finally in one place.
          </h2>
        </Reveal>

        <div className="mt-16 grid gap-12 lg:mt-24 lg:grid-cols-[1fr_2.1fr] lg:items-center lg:gap-16">
          <Reveal>
            <h3 className="text-display-md font-bold">Complete portfolio visibility</h3>
            <p className="mt-5 max-w-measure text-[1.0625rem] leading-[1.7] text-copy">
              Demat holdings, mutual funds, a US brokerage account and cash sit in one organized view. Each account keeps its own records and still counts toward the whole.
            </p>
            <TextLink href="/platform/portfolio-management" className="mt-5">
              Portfolio management
            </TextLink>
          </Reveal>
          <Reveal>
            <NestedOrbits />
            <p className="mt-4 text-sm text-muted">Illustrative household. Each circle’s area matches its value.</p>
          </Reveal>
        </div>

        <div className="mt-24 grid gap-6 lg:mt-36 lg:grid-cols-12">
          <Reveal className="flex flex-col rounded-3xl bg-azure-soft p-7 sm:p-10 lg:col-span-7 lg:p-12">
            <h3 className="max-w-[16ch] text-display-md font-bold">Performance intelligence</h3>
            <p className="mt-4 max-w-[33rem] text-[1.0625rem] leading-[1.7] text-copy">
              A bigger balance isn’t always a better year. See how much came from the market and how much was money you added.
            </p>
            <YearBridge className="mt-20 lg:mt-12" />
          </Reveal>
          <Reveal className="group relative flex min-h-[34rem] flex-col overflow-hidden rounded-3xl bg-deep-800 p-7 text-white sm:p-10 lg:col-span-5 lg:mt-28 lg:p-12">
            <h3 className="max-w-[14ch] text-display-md font-bold !text-white">Intelligent financial reporting</h3>
            <p className="mt-4 text-[1.0625rem] leading-[1.7] text-muted-dark">Turn complex investment records into statements a client, a trustee or an accountant can read.</p>
            <ReportFan className="mt-auto pt-10" />
          </Reveal>
        </div>

        <div className="mt-24 lg:mt-36">
          <Reveal className="grid gap-6 lg:grid-cols-[1.35fr_1fr] lg:items-end lg:gap-20">
            <h3 className="max-w-[18ch] text-display-md font-bold">Connected investment data</h3>
            <p className="max-w-measure text-[1.0625rem] leading-[1.7] text-copy">
              Drop in the file your broker already sends. Orbit 360 reads the columns, matches each security and shows you what will be booked before anything is saved.
            </p>
          </Reveal>
          <Reveal className="mt-10 lg:mt-14">
            <FileToLedger />
          </Reveal>
        </div>
      </div>
    </section>
  );
}

/** Where the year's change came from: opening value, money added, market gain. */
function YearBridge({ className }: { className?: string }) {
  const bars = [
    { label: 'A year ago', value: YEAR.opening, from: 0, cls: 'bg-deep-900', ink: 'text-deep-900' },
    { label: 'Money added', value: YEAR.added, from: YEAR.opening, cls: 'bg-chart-ctx', ink: 'text-copy', sign: true },
    { label: 'Market gain', value: YEAR.gain, from: YEAR.opening + YEAR.added, cls: 'bg-azure', ink: 'text-azure-deep', sign: true },
    { label: 'Today', value: TOTAL, from: 0, cls: 'bg-deep-900', ink: 'text-deep-900' },
  ];
  const H = 260;
  const y = (v: number) => (v / TOTAL) * H;
  return (
    <figure className={cn('ui mt-auto', className)} aria-label={`Sample year: ${cr(YEAR.opening)} at the start, ${cr(YEAR.added)} added, ${cr(YEAR.gain)} market gain, ${cr(TOTAL)} today`}>
      <div className="grid grid-cols-4 items-end gap-3 sm:gap-5" style={{ height: H + 32 }}>
        {bars.map((b, i) => (
          <div key={b.label} className="relative h-full">
            <div className="absolute inset-x-0" style={{ bottom: y(b.from) }}>
              <p className={cn('num mb-2 whitespace-nowrap text-[0.8125rem] font-bold tracking-[-0.03em] sm:text-base', b.ink)}>
                {b.sign && '+'}
                {cr(b.value)}
              </p>
              <div className={cn('bridge-bar w-full rounded-md', b.cls)} style={{ height: y(b.value), '--i': i } as CSSProperties} />
            </div>
            {i < 3 && <span className="absolute left-full h-px w-3 bg-deep-900/30 sm:w-5" style={{ bottom: y(b.from + b.value) }} aria-hidden="true" />}
          </div>
        ))}
      </div>
      <figcaption className="mt-3 grid grid-cols-4 gap-3 text-xs text-copy sm:gap-5 sm:text-sm">
        {bars.map((b) => <span key={b.label}>{b.label}</span>)}
      </figcaption>
      <p className="mt-6 border-t border-deep-900/10 pt-4 text-sm leading-relaxed text-copy">
        The balance rose 41%. The return on the money at work was 13.0%. Illustrative figures.
      </p>
    </figure>
  );
}
