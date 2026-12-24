import { cn } from '@/lib/site/cn';

const serif = 'font-[Georgia,"Times_New_Roman",serif]';

/** Three report pages lying on a desk; they spread when the card is pointed at. */
export function ReportFan({ className }: { className?: string }) {
  const page = 'absolute bottom-0 left-1/2 aspect-[1/1.32] w-[54%] -translate-x-1/2 rounded-[6px] bg-white p-[6%] text-deep-900 shadow-[0_24px_48px_-20px_rgba(0,0,0,0.55)] transition-transform duration-500 ease-smooth';
  return (
    <div className={cn('relative -mb-20', className)} aria-hidden="true">
      <div className="relative mx-auto h-[19rem] max-w-[25rem]">
        <div className={cn(page, serif, '-rotate-6 -translate-x-[88%] translate-y-5 group-hover:-translate-x-[102%] group-hover:-rotate-[9deg]')}>
          <p className="text-[0.7rem]">Holdings</p>
          <Rules widths={[90, 84, 88, 76, 86, 72, 80]} />
        </div>
        <div className={cn(page, serif, 'translate-y-5 -translate-x-[12%] rotate-6 group-hover:translate-x-[2%] group-hover:rotate-[9deg]')}>
          <p className="text-[0.7rem]">Commentary</p>
          <Rules widths={[96, 92, 98, 60, 94, 97, 48]} plain />
        </div>
        <div className={cn(page, serif, 'group-hover:-translate-y-3')}>
          <div className="h-1 w-7 bg-deep-900" />
          <p className="mt-4 text-[0.95rem] leading-tight">Quarterly review</p>
          <p className="mt-1 text-[0.6rem] text-deep-900/60">Mehta household, sample</p>
          <svg viewBox="0 0 120 44" className="mt-4 w-full">
            <path d="M0 38 14 33 26 35 40 24 54 27 68 17 82 20 96 9 108 12 120 4" fill="none" stroke="#1B365D" strokeWidth="1.6" strokeLinejoin="round" />
            <path d="M0 43.5H120" stroke="#1B365D" strokeOpacity="0.3" />
          </svg>
          <Rules widths={[88, 80, 84, 70]} />
        </div>
      </div>
    </div>
  );
}

function Rules({ widths, plain = false }: { widths: number[]; plain?: boolean }) {
  return (
    <div className="mt-4 space-y-2">
      {widths.map((w, i) => (
        <span key={i} className="flex justify-between gap-3">
          <span className="h-[3px] rounded bg-deep-900/15" style={{ width: `${plain ? w : w * 0.6}%` }} />
          {!plain && <span className="h-[3px] w-[18%] rounded bg-deep-900/35" />}
        </span>
      ))}
    </div>
  );
}
