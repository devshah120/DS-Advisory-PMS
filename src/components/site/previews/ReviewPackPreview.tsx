import { cn } from '@/lib/site/cn';
import { SampleTag } from '@/components/site/ui/SampleTag';

/** Stacked report pages in the review-pack house style: serif, monochrome navy. */
function Page({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <div className={cn('aspect-[1/1.414] w-full rounded-[6px] bg-white p-[7%] shadow-[0_1px_2px_rgba(18,40,76,0.08),0_18px_40px_-18px_rgba(18,40,76,0.35)] ring-1 ring-deep-900/5', className)}>
      {children}
    </div>
  );
}

const serif = 'font-[Georgia,"Times_New_Roman",serif]';

export function ReviewPackPreview({ className, dark = false }: { className?: string; dark?: boolean }) {
  return (
    <figure className={cn('relative', className)} aria-label="Sample quarterly client review pack: cover, performance summary and commentary pages">
      <div className="absolute -top-8 right-0 z-30"><SampleTag dark={dark} /></div>
      <div className="relative mx-auto grid max-w-[700px] grid-cols-3 items-end gap-3 sm:gap-4">
        <Page className="z-10 translate-y-6 -rotate-2">
          <div className={cn('flex h-full flex-col text-deep-900', serif)}>
            <div className="h-1 w-8 bg-deep-900" />
            <p className="mt-[18%] text-[0.4rem] uppercase tracking-[0.2em] text-deep-900/60 sm:text-[0.5rem]">Quarterly client review</p>
            <p className="mt-1 text-[0.7rem] leading-tight sm:text-[0.95rem]">Mehta Family Trust</p>
            <p className="mt-1 text-[0.4rem] text-deep-900/60 sm:text-[0.5rem]">Q3 FY2026–27 · Oct–Dec 2026</p>
            <div className="mt-auto space-y-1">
              <div className="h-px bg-deep-900/15" />
              <p className="text-[0.38rem] text-deep-900/50 sm:text-[0.45rem]">Prepared with Orbit360</p>
            </div>
          </div>
        </Page>
        <Page className="z-20 -translate-y-1">
          <div className={cn('text-deep-900', serif)}>
            <p className="text-[0.5rem] sm:text-[0.6rem]">Performance summary</p>
            <div className="mt-1 h-px bg-deep-900/20" />
            <table className="num mt-2 w-full text-[0.38rem] sm:text-[0.46rem]">
              <tbody>
                {[
                  ['Quarter (period)', '4.82%'],
                  ['Financial year to date', '9.37%'],
                  ['1 year (p.a.)', '13.04%'],
                  ['Since inception (p.a.)', '12.51%'],
                ].map(([k, v]) => (
                  <tr key={k} className="border-b border-deep-900/10">
                    <td className="py-[3px]">{k}</td>
                    <td className="py-[3px] text-right">{v}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-3 text-[0.45rem] sm:text-[0.52rem]">Allocation</p>
            <div className="mt-1 flex h-1.5 overflow-hidden">
              <span className="w-[49%] bg-deep-900" />
              <span className="w-[29%] bg-deep-900/60" />
              <span className="w-[12%] bg-deep-900/35" />
              <span className="w-[10%] bg-deep-900/15" />
            </div>
            <div className="mt-3 space-y-[3px]">
              {[78, 64, 70, 52, 60].map((w, i) => (
                <div key={i} className="flex justify-between gap-2">
                  <span className="h-[3px] rounded bg-deep-900/25" style={{ width: `${w * 0.6}%` }} />
                  <span className="h-[3px] w-[14%] rounded bg-deep-900/40" />
                </div>
              ))}
            </div>
          </div>
        </Page>
        <Page className="z-10 translate-y-6 rotate-2">
          <div className={cn('text-deep-900', serif)}>
            <p className="text-[0.5rem] sm:text-[0.6rem]">Investment commentary</p>
            <div className="mt-1 h-px bg-deep-900/20" />
            <p className="mt-2 text-[0.38rem] leading-[1.5] text-deep-900/80 sm:text-[0.45rem]">
              The portfolio’s financial-services weight was trimmed during the quarter, with proceeds directed to industrials…
            </p>
            <div className="mt-2 space-y-[3px]">
              {[100, 92, 96, 70, 98, 88, 60].map((w, i) => (
                <span key={i} className="block h-[3px] rounded bg-deep-900/15" style={{ width: `${w}%` }} />
              ))}
            </div>
            <p className="mt-3 text-[0.4rem] text-deep-900/60 sm:text-[0.45rem]">Status: Approved</p>
          </div>
        </Page>
      </div>
    </figure>
  );
}
