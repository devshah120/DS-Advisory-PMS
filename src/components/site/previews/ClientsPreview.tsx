import { Search } from 'lucide-react';
import { Frame, Pill } from './Frame';

const CLIENTS = [
  { n: 'Mehta Family Trust', id: 'O360-IN-0142', pm: 'A. Shah', mk: 'IN', v: '₹9.84 Cr', x: '16.1%', st: 'Active', fam: 'Mehta' },
  { n: 'Rohan Kapoor', id: 'O360-IN-0098', pm: 'A. Shah', mk: 'IN', v: '₹4.12 Cr', x: '13.7%', st: 'Active', fam: '—' },
  { n: 'Sunita Iyer', id: 'O360-US-0031', pm: 'N. Rao', mk: 'US', v: '$842,600', x: '12.9%', st: 'Active', fam: 'Iyer' },
  { n: 'Iyer HUF', id: 'O360-IN-0167', pm: 'N. Rao', mk: 'IN', v: '₹2.36 Cr', x: '10.4%', st: 'Active', fam: 'Iyer' },
  { n: 'Desai Holdings LLP', id: 'O360-IN-0203', pm: 'A. Shah', mk: 'IN', v: '₹6.70 Cr', x: '—', st: 'Onboarding', fam: '—' },
];

export function ClientsPreview({ className }: { className?: string }) {
  return (
    <Frame title="Clients" path="Firm book" active="clients" label="Sample client list with mandates, markets and owners" className={className}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex h-8 w-56 max-w-full items-center gap-2 rounded-lg border border-line px-2.5 text-[0.6875rem] text-muted">
          <Search className="h-3.5 w-3.5" aria-hidden="true" /> Search clients, families, accounts
        </div>
        <div className="flex gap-1.5">
          <Pill tone="mist">All markets</Pill>
          <Pill>India</Pill>
          <Pill>US</Pill>
        </div>
      </div>
      <div className="relative overflow-x-auto">
        <table className="w-full min-w-[520px] text-left text-[0.6875rem]">
          <thead>
            <tr className="border-b border-line text-[0.625rem] uppercase tracking-[0.08em] text-muted">
              <th className="py-2 font-medium">Client</th>
              <th className="py-2 font-medium">Family</th>
              <th className="py-2 font-medium">Manager</th>
              <th className="py-2 font-medium">Book</th>
              <th className="py-2 text-right font-medium">Value</th>
              <th className="py-2 text-right font-medium">XIRR p.a.</th>
              <th className="py-2 text-right font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {CLIENTS.map((c) => (
              <tr key={c.id} className="border-b border-line/70 last:border-0">
                <td className="py-2.5">
                  <p className="font-semibold text-copy">{c.n}</p>
                  <p className="text-[0.625rem] text-muted">{c.id}</p>
                </td>
                <td className="py-2.5 text-copy/80">{c.fam}</td>
                <td className="py-2.5 text-copy/80">{c.pm}</td>
                <td className="py-2.5">
                  <Pill tone={c.mk === 'IN' ? 'blue' : 'green'}>{c.mk === 'IN' ? 'INR' : 'USD'}</Pill>
                </td>
                <td className="num py-2.5 text-right font-semibold text-deep-900">{c.v}</td>
                <td className="num py-2.5 text-right text-copy/80">{c.x}</td>
                <td className="py-2.5 text-right">
                  <Pill tone={c.st === 'Active' ? 'green' : 'amber'}>{c.st}</Pill>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Frame>
  );
}
