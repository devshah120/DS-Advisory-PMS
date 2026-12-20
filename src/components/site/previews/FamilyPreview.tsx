import { Users } from 'lucide-react';
import { Frame, Panel } from './Frame';

export const FAMILY = {
  name: 'Mehta household',
  members: [
    { n: 'Rajiv Mehta', role: 'Individual', v: 61_200_000, x: 18.4, share: 59.4 },
    { n: 'Anita Mehta', role: 'Individual', v: 24_800_000, x: 11.2, share: 24.1 },
    { n: 'Mehta HUF', role: 'HUF', v: 13_100_000, x: 9.1, share: 12.7 },
    { n: 'Aarav Mehta', role: 'Individual', v: 3_900_000, x: 21.6, share: 3.8 },
  ],
  householdXirr: 15.6,
};

const avg = FAMILY.members.reduce((s, m) => s + m.x, 0) / FAMILY.members.length;
const total = FAMILY.members.reduce((s, m) => s + m.v, 0);
const COLORS = ['#2F64A8', '#16866A', '#D08A2E', '#A0559A'];

export function FamilyPreview({ className }: { className?: string }) {
  return (
    <Frame title={FAMILY.name} path="Families" active="clients" market="IN" label="Sample household view combining four family members" className={className}>
      <div className="grid gap-2 sm:grid-cols-[1.1fr_1fr]">
        <Panel>
          <p className="text-[0.6875rem] text-muted">Combined value</p>
          <p className="num font-display text-2xl font-extrabold text-navy-900">₹{(total / 1e7).toFixed(2)} Cr</p>
          <div className="mt-3 flex h-2.5 overflow-hidden rounded-full" role="img" aria-label="Share of household value by member">
            {FAMILY.members.map((m, i) => (
              <span key={m.n} style={{ width: `${m.share}%`, background: COLORS[i] }} className="h-full border-r-2 border-white last:border-0" />
            ))}
          </div>
          <p className="mt-2 text-[0.625rem] text-muted">Positions merged and de-duplicated across 4 mandates</p>
        </Panel>
        <div className="rounded-xl bg-navy-900 p-3 text-white">
          <p className="text-[0.6875rem] text-white/60">Household XIRR · since inception</p>
          <p className="num font-display text-2xl font-extrabold">{FAMILY.householdXirr.toFixed(1)}% <span className="text-sm font-semibold text-white/60">p.a.</span></p>
          <p className="mt-2 text-[0.625rem] leading-relaxed text-white/70">
            One XIRR over every member’s dated cash flows. A simple average of member XIRRs would read{' '}
            <span className="num font-semibold text-white">{avg.toFixed(1)}%</span> — and be wrong.
          </p>
        </div>
      </div>
      <Panel className="mt-2" title="Members" aside={<Users className="h-3.5 w-3.5 text-muted" aria-hidden="true" />}>
        <ul className="divide-y divide-line/80">
          {FAMILY.members.map((m, i) => (
            <li key={m.n} className="grid grid-cols-[auto_1fr_auto_auto] items-center gap-3 py-2 text-[0.6875rem]">
              <span className="h-2 w-2 rounded-[2px]" style={{ background: COLORS[i] }} aria-hidden="true" />
              <span>
                <span className="font-semibold text-copy">{m.n}</span>
                <span className="ml-1.5 text-muted">{m.role}</span>
              </span>
              <span className="num text-right font-semibold text-navy-900">₹{(m.v / 1e7).toFixed(2)} Cr</span>
              <span className="num w-14 text-right text-copy/75">{m.x.toFixed(1)}%</span>
            </li>
          ))}
        </ul>
      </Panel>
    </Frame>
  );
}
