import { cn } from '@/lib/site/cn';

const LEVELS = [
  { role: 'Administrator', sees: 'The whole firm', nodes: [{ n: 'Your firm', w: 12, tone: 'deep' }] },
  { role: 'Portfolio manager', sees: 'Only the clients they own', nodes: [{ n: 'Manager A', w: 7, tone: 'blue' }, { n: 'Manager B', w: 5, tone: 'plain' }] },
  { role: 'Family login', sees: 'Their own household, read only', nodes: [{ n: 'Mehta household', w: 4, tone: 'teal' }, { n: 'Kapoor', w: 3, tone: 'plain' }, { n: 'Iyer household', w: 5, tone: 'plain' }] },
  { role: 'Portfolio', sees: 'Its own ledger, cash and fees', nodes: [{ n: 'Rajiv', w: 1 }, { n: 'Anita', w: 1 }, { n: 'HUF', w: 1 }, { n: 'Trust', w: 1 }, { n: 'Rohan', w: 3 }, { n: 'Sunita', w: 3 }, { n: 'Iyer HUF', w: 2 }] },
];

/** The firm as an icicle: each row divides the one above, so ownership is visible as width. */
export function BookTree() {
  return (
    <figure aria-label="How a firm’s book is divided: firm, managers, households, portfolios">
      <div className="space-y-2">
        {LEVELS.map((l) => (
          <div key={l.role} className="grid gap-x-10 gap-y-2 lg:grid-cols-[15rem_1fr] lg:items-center">
            <p className="max-lg:mt-4">
              <span className="block font-bold tracking-[-0.02em] text-deep-900">{l.role}</span>
              <span className="text-sm text-muted">{l.sees}</span>
            </p>
            <div className="grid grid-cols-12 gap-1.5 sm:gap-2" aria-hidden="true">
              {l.nodes.map((n) => {
                const tone = 'tone' in n ? n.tone : 'none';
                return (
                  <span
                    key={n.n}
                    className={cn(
                      'flex h-16 items-center justify-center overflow-hidden rounded-xl px-1 text-center text-[0.6875rem] font-bold leading-tight tracking-[-0.01em] sm:h-20 sm:text-[0.9375rem]',
                      tone === 'deep' && 'bg-deep-900 text-white',
                      tone === 'blue' && 'bg-azure text-white',
                      tone === 'teal' && 'bg-aqua-soft text-emerald-deep ring-1 ring-inset ring-aqua',
                      tone === 'plain' && 'bg-mist text-deep-700',
                      tone === 'none' && 'border border-line-strong bg-white text-copy',
                    )}
                    style={{ gridColumn: `span ${n.w}` }}
                  >
                    <span className={cn(n.w === 1 && 'max-sm:[writing-mode:vertical-rl]')}>{n.n}</span>
                  </span>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      <figcaption className="mt-6 text-xs text-muted">Sample firm with two managers.</figcaption>
    </figure>
  );
}
