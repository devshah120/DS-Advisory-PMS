import type { CSSProperties } from 'react';
import { ArrowDown } from 'lucide-react';
import { cn } from '@/lib/site/cn';
import { Reveal } from '@/components/site/ui/Motion';
import { TextLink } from '@/components/site/ui/Button';
import { Mark } from '@/components/site/ui/Wordmark';

/** Only sources the product reads today. x and y are positions on the 1200 × 600 stage. */
const SOURCES = [
  { title: 'Broker accounts', body: 'Zerodha Kite, trades of the day', x: 60, y: 40 },
  { title: 'Broker files', body: 'Excel and CSV trade files', x: 0, y: 156 },
  { title: 'Contract notes', body: 'Kotak Neo PDF statements', x: 92, y: 272 },
  { title: 'Mutual funds', body: 'CAMS and KFintech statements', x: 24, y: 388 },
  { title: 'Demat statements', body: 'NSDL and CDSL, to check against', x: 76, y: 504 },
];
const OUTPUTS = [
  { title: 'Returns', to: 'Client review pack', y: 100 },
  { title: 'Allocation', to: 'Holdings statement', y: 233 },
  { title: 'Capital gains', to: 'Tax schedules', y: 366 },
  { title: 'Exposure', to: 'Risk report', y: 499 },
];
const STAGES = [
  { title: 'Data collection', body: 'Sync or drop in a file. You preview it before it is saved.' },
  { title: 'Portfolio consolidation', body: 'Each entry is dated, matched to its security and added to the ledger.' },
  { title: 'Investment analysis', body: 'Holdings, value and returns are worked out from the ledger.' },
  { title: 'Reports & insights', body: 'Every report draws on the same figures you see on screen.' },
];
const W = 236;
const HUB = { x: 560, y: 300 };

export function Consolidation() {
  return (
    <section aria-labelledby="consolidation-title" className="bg-white py-20 sm:py-28 lg:py-36">
      <div className="shell">
        <Reveal className="lg:text-center">
          <h2 id="consolidation-title" className="text-display-xl font-bold text-balance lg:mx-auto lg:max-w-[18ch]">
            Scattered investments. One connected view.
          </h2>
          <p className="lede mt-7 max-w-measure lg:mx-auto">Less copying from statements into spreadsheets. Connect an account or bring the file you already receive, and the rest follows from it.</p>
          <TextLink href="/integrations" className="mt-4">
            Every source we read
          </TextLink>
        </Reveal>

        <Reveal className="mt-16 max-lg:hidden">
          <figure aria-label="Broker accounts, broker files, contract notes, mutual fund statements and demat holdings flow into Orbit 360, which works out returns, allocation, capital gains and exposure and turns them into reports.">
            <div className="relative aspect-[2/1]" aria-hidden="true">
              <svg viewBox="0 0 1200 600" className="absolute inset-0 h-full w-full overflow-visible">
                {SOURCES.map((s, i) => {
                  const d = `M${s.x + W} ${s.y + 36}C${s.x + W + 130} ${s.y + 36} ${HUB.x - 190} ${HUB.y} ${HUB.x} ${HUB.y}`;
                  return <Flow key={s.title} d={d} i={i} ink="#356AE6" />;
                })}
                {OUTPUTS.map((o, i) => (
                  <Flow key={o.title} d={`M${HUB.x} ${HUB.y}C${HUB.x + 160} ${HUB.y} ${HUB.x + 120} ${o.y} ${HUB.x + 270} ${o.y}H960`} i={i + 2} ink="#23B6A5" />
                ))}
                {[128, 104, 82, 62].map((r, i) => (
                  <circle key={r} cx={HUB.x - (128 - r)} cy={HUB.y} r={r} fill={i === 0 ? '#FFFFFF' : 'none'} stroke="#101B2D" strokeOpacity={i === 0 ? 1 : 0.22} strokeWidth={i === 0 ? 1.5 : 1.2} />
                ))}
              </svg>
              <div className="absolute grid -translate-x-1/2 -translate-y-1/2 place-items-center" style={{ left: `${(HUB.x / 1200) * 100}%`, top: '50%' }}>
                <Mark className="h-16 w-16" />
              </div>
              {SOURCES.map((s) => (
                <div key={s.title} className="absolute flex h-[12%] flex-col justify-center rounded-xl border border-line-strong bg-white px-4" style={{ left: `${(s.x / 1200) * 100}%`, top: `${(s.y / 600) * 100}%`, width: `${(W / 1200) * 100}%` }}>
                  <p className="font-bold leading-tight tracking-[-0.02em] text-deep-900">{s.title}</p>
                  <p className="mt-0.5 whitespace-nowrap text-[0.8125rem] leading-tight text-muted">{s.body}</p>
                </div>
              ))}
              {OUTPUTS.map((o) => (
                <div key={o.title}>
                  <p className="absolute -translate-x-1/2 -translate-y-1/2 rounded-lg bg-white px-3 py-1 text-[0.9375rem] font-bold tracking-[-0.02em] text-deep-900" style={{ left: `${(870 / 1200) * 100}%`, top: `${(o.y / 600) * 100}%` }}>{o.title}</p>
                  <div className="absolute flex h-[13%] -translate-y-1/2 items-center gap-3.5 rounded-xl bg-deep-900 pl-4 pr-3 text-white" style={{ left: '80%', top: `${(o.y / 600) * 100}%`, width: '20%' }}>
                    <svg viewBox="0 0 20 26" className="h-8 w-6 shrink-0" fill="none" stroke="#A9C2FA" strokeWidth="1.3">
                      <path d="M1 1h12l6 6v18H1Z" strokeLinejoin="round" />
                      <path d="M5 12h10M5 16h10M5 20h6" />
                    </svg>
                    <span className="font-bold leading-tight tracking-[-0.02em]">{o.to}</span>
                  </div>
                </div>
              ))}
            </div>
          </figure>
        </Reveal>

        {/* The same journey as a column on small screens. */}
        <div className="mt-12 lg:hidden">
          <ul className="grid gap-2.5 sm:grid-cols-2">
            {SOURCES.map((s) => (
              <li key={s.title} className="rounded-xl border border-line-strong bg-white px-4 py-3">
                <p className="font-bold tracking-[-0.02em] text-deep-900">{s.title}</p>
                <p className="text-sm text-muted">{s.body}</p>
              </li>
            ))}
          </ul>
          <Down />
          <div className="flex items-center justify-center gap-4 rounded-2xl border border-deep-900 bg-white py-6">
            <Mark className="h-11 w-11" />
            <p className="max-w-[12rem] font-bold leading-snug tracking-[-0.02em] text-deep-900">One dated ledger for every account</p>
          </div>
          <Down />
          <ul className="grid gap-2.5 sm:grid-cols-2">
            {OUTPUTS.map((o) => (
              <li key={o.title} className="flex items-center justify-between rounded-xl bg-deep-900 px-4 py-4 text-white">
                <span className="text-sm text-muted-dark">{o.title}</span>
                <span className="font-bold tracking-[-0.02em]">{o.to}</span>
              </li>
            ))}
          </ul>
        </div>

        <ol className="mt-14 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:mt-16 lg:grid-cols-4">
          {STAGES.map((s) => (
            <li key={s.title} className="border-t-2 border-deep-900 pt-4">
              <h3 className="text-lg font-bold tracking-[-0.025em]">{s.title}</h3>
              <p className="mt-1.5 text-[0.9375rem] leading-[1.6] text-copy">{s.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Flow({ d, i, ink }: { d: string; i: number; ink: string }) {
  return (
    <>
      <path d={d} fill="none" stroke="#C6D0DD" strokeWidth="1.5" />
      <path d={d} pathLength={100} className="packet" fill="none" stroke={ink} strokeWidth="4.5" strokeLinecap="round" style={{ '--period': `${4 + (i % 3) * 0.8}s`, '--delay': `${-i * 1.3}s` } as CSSProperties} />
    </>
  );
}

function Down() {
  return <ArrowDown className={cn('mx-auto my-4 h-6 w-6 text-azure')} aria-hidden="true" />;
}
