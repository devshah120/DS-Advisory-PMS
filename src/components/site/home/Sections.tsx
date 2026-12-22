import Link from 'next/link';
import {
  ArrowRight,
  BarChart3,
  BookOpenCheck,
  Briefcase,
  Building2,
  KeyRound,
  Layers,
  Lock,
  Network,
  ScrollText,
  ShieldCheck,
  UserCheck,
  Users,
  Waypoints,
} from 'lucide-react';
import { cn } from '@/lib/site/cn';
import { FAQ } from '@/lib/site/faq';
import { jsonLd } from '@/lib/site/seo';
import { Section, SectionHeader } from '@/components/site/ui/Section';
import { Reveal, Stagger, StaggerItem } from '@/components/site/ui/Motion';
import { Checklist } from '@/components/site/ui/Checklist';
import { ButtonLink, TextLink } from '@/components/site/ui/Button';
import { Accordion } from '@/components/site/ui/Accordion';
import { SampleNote } from '@/components/site/ui/SampleTag';
import { DualMarket } from '@/components/site/previews/DualMarket';
import { LedgerPreview } from '@/components/site/previews/LedgerPreview';
import { CorporateActionPipeline } from '@/components/site/previews/CorporateActionPipeline';
import { FamilyPreview } from '@/components/site/previews/FamilyPreview';
import { ClientsPreview } from '@/components/site/previews/ClientsPreview';
import { ReviewPackPreview } from '@/components/site/previews/ReviewPackPreview';
import { ReportsPreview } from '@/components/site/previews/ReportsPreview';
import { ResearchPreview } from '@/components/site/previews/ResearchPreview';
import { PerformanceChart } from '@/components/site/charts/PerformanceChart';
import { ValuationVsReturn } from '@/components/site/sections/ValuationVsReturn';
import { IntegrationGrid } from '@/components/site/sections/IntegrationGrid';

/* 02 ─ Brand introduction ─────────────────────────────────────────────── */

const CAPABILITIES = [
  {
    n: '01',
    title: 'Portfolio Management',
    body: 'Manage clients, families, mandates and investments through a centralized platform.',
    href: '/platform/portfolio-management',
    icon: Briefcase,
  },
  {
    n: '02',
    title: 'Transaction Intelligence',
    body: 'Maintain a reliable transaction ledger and derive holdings from recorded investment activity.',
    href: '/platform/portfolio-management#ledger',
    icon: ScrollText,
  },
  {
    n: '03',
    title: 'Performance Analytics',
    body: 'Understand portfolio performance through XIRR, historical valuations and benchmark comparisons.',
    href: '/platform/performance-analytics',
    icon: BarChart3,
  },
  {
    n: '04',
    title: 'Research & Market Intelligence',
    body: 'Access market prices, fundamentals, corporate actions and research information.',
    href: '/platform/market-intelligence',
    icon: Network,
  },
];

export function BrandIntro() {
  return (
    <Section tone="paper" aria-labelledby="intro-title">
      <div className="shell grid gap-14 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
        <div className="lg:sticky lg:top-32 lg:self-start">
          <SectionHeader
            id="intro-title"
            index="01"
            eyebrow="The platform"
            title="Complex Portfolios. Simplified Intelligence."
            lede="Managing wealth requires more than tracking numbers. It requires a connected view of clients, transactions, holdings, performance and market intelligence."
          />
          <Reveal delay={0.1}>
            <p className="mt-6 max-w-measure text-[0.9375rem] leading-relaxed text-copy/80">
              Orbit360 brings those pieces into one system of record for portfolio operations — so the number in a client report, the position on screen and the transaction that created it always agree.
            </p>
            <TextLink href="/platform" className="mt-8">
              Explore the platform
            </TextLink>
          </Reveal>
        </div>
        <Stagger className="grid gap-px overflow-hidden rounded-[18px] border border-line bg-line sm:grid-cols-2">
          {CAPABILITIES.map((c, i) => (
            <StaggerItem key={c.n} className={cn(i % 3 === 0 ? 'bg-white' : 'bg-[#FCFBF9]')}>
              <Link href={c.href} className="group flex h-full min-h-[15rem] flex-col p-7 transition-colors hover:bg-paper sm:p-8">
                <div className="flex items-center justify-between">
                  <span className="num font-display text-4xl font-extrabold text-navy-900/10 transition-colors group-hover:text-emerald/30">{c.n}</span>
                  <c.icon className="h-5 w-5 text-emerald-deep" strokeWidth={1.75} aria-hidden="true" />
                </div>
                <h3 className="mt-auto pt-10 text-lg font-bold">{c.title}</h3>
                <p className="mt-2 text-[0.9375rem] leading-relaxed text-muted">{c.body}</p>
                <span className="mt-5 inline-flex items-center gap-1.5 text-[0.8125rem] font-semibold text-navy-900 opacity-70 transition-opacity group-hover:opacity-100">
                  Learn more <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </span>
              </Link>
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </Section>
  );
}

/* 03 ─ Two markets ─────────────────────────────────────────────────────── */

export function TwoMarkets() {
  return (
    <Section tone="navy" id="markets" aria-labelledby="markets-title" className="overflow-hidden">
      <div className="dot-grid-dark pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_bottom,black,transparent)]" aria-hidden="true" />
      <div className="shell relative">
        <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr] lg:items-end">
          <SectionHeader
            id="markets-title"
            index="02"
            eyebrow="India · United States"
            title="One Platform. Two Markets. Complete Visibility."
            dark
          />
          <Reveal>
            <p className="lede text-muted-dark lg:pb-2">
              Manage Indian and US investment portfolios with dedicated currency-aware portfolio accounting and consolidated visibility.
            </p>
          </Reveal>
        </div>
        <Reveal className="mt-14">
          <DualMarket />
        </Reveal>
      </div>
    </Section>
  );
}

/* 04 ─ Portfolio intelligence ─────────────────────────────────────────── */

const INTEL = [
  'Money-weighted returns (XIRR)',
  'Daily portfolio valuation',
  'Historical portfolio reconstruction',
  'Benchmark comparisons',
  'Asset allocation',
  'Sector exposure',
  'Client-level performance',
  'Family-level consolidated performance',
  'Historical snapshots',
];

export function PortfolioIntelligence() {
  return (
    <Section tone="white" aria-labelledby="intel-title">
      <div className="shell grid gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:items-center lg:gap-16">
        <div>
          <SectionHeader
            id="intel-title"
            index="03"
            eyebrow="Portfolio intelligence"
            title="Understand Performance Beyond Numbers."
            lede="See how every investment contributes to the overall performance of a portfolio."
          />
          <Reveal delay={0.1}>
            <ul className="mt-8 flex flex-wrap gap-2">
              {INTEL.map((t) => (
                <li key={t} className="rounded-full border border-line bg-paper px-3.5 py-1.5 text-[0.8125rem] font-medium text-copy/85">
                  {t}
                </li>
              ))}
            </ul>
            <TextLink href="/platform/performance-analytics" className="mt-8">
              How returns are calculated
            </TextLink>
          </Reveal>
        </div>
        <Reveal delay={0.1}>
          <PerformanceChart />
        </Reveal>
      </div>
    </Section>
  );
}

/* 05 ─ Transaction ledger ─────────────────────────────────────────────── */

const LEDGER_POINTS = [
  'Buy transactions',
  'Sell transactions',
  'Dividends',
  'Splits',
  'Bonuses',
  'Demergers',
  'Transaction imports',
  'Contract-note processing',
  'Demat reconciliation',
  'Ledger replay and holdings reconstruction',
];

export function TransactionLedger() {
  return (
    <Section tone="paper" aria-labelledby="ledger-title">
      <div className="shell">
        <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr] lg:items-end">
          <SectionHeader id="ledger-title" index="04" eyebrow="Transaction ledger" title="Every Investment Has a Story. Track Every Transaction." />
          <Reveal>
            <p className="lede lg:pb-2">Build a reliable foundation for portfolio reporting with a transaction-ledger-first architecture.</p>
          </Reveal>
        </div>
        <div className="mt-14 grid gap-10 lg:grid-cols-[1.45fr_1fr] lg:gap-14">
          <Reveal>
            <LedgerPreview />
            <SampleNote className="mt-3">Real corporate actions (Bajaj Finance 4:1 bonus and 1:2 split, June 2025); trades, prices and client are illustrative.</SampleNote>
          </Reveal>
          <Reveal delay={0.1}>
            <div className="rounded-[16px] border border-line bg-white p-7">
              <p className="font-display text-base font-bold text-navy-900">Holdings are an output, not an input.</p>
              <p className="mt-3 text-[0.9375rem] leading-relaxed text-muted">
                A position is the sum of its fills and corporate actions. Correct the transaction and Orbit360 recomputes the holding — quantity, FIFO cost and value stay traceable to the entries that produced them.
              </p>
              <Checklist items={LEDGER_POINTS} columns={2} className="mt-7 border-t border-line pt-7" />
            </div>
          </Reveal>
        </div>
      </div>
    </Section>
  );
}

/* 06 ─ Corporate actions ─────────────────────────────────────────────── */

export function CorporateActions() {
  return (
    <Section tone="navy" aria-labelledby="ca-title">
      <div className="shell grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:items-center lg:gap-16">
        <div>
          <SectionHeader
            id="ca-title"
            index="05"
            eyebrow="Corporate actions"
            title="Stay Ahead of Every Corporate Action."
            lede="Track and process important corporate events with structured detection, booking and auditability."
            dark
          />
          <Reveal delay={0.1}>
            <Checklist
              dark
              columns={2}
              className="mt-8"
              items={['Corporate-action detection', 'Stock splits', 'Bonus shares', 'Dividends', 'Demergers', 'Automated booking', 'Corporate-action review gates', 'Audit history']}
            />
            <TextLink href="/platform/corporate-actions" dark className="mt-9">
              See the booking workflow
            </TextLink>
          </Reveal>
        </div>
        <Reveal delay={0.1}>
          <CorporateActionPipeline dark />
        </Reveal>
      </div>
    </Section>
  );
}

/* 07 ─ Client & family ───────────────────────────────────────────────── */

export function ClientFamily() {
  return (
    <Section tone="paper" aria-labelledby="family-title">
      <div className="shell">
        <SectionHeader
          id="family-title"
          index="06"
          eyebrow="Clients & families"
          title="Every Client. Every Family. One Consolidated View."
          lede="Organize client relationships, mandates and household investments with a structured portfolio management workflow."
        />
        <div className="mt-14 grid gap-10 lg:grid-cols-[1fr_1.15fr] lg:items-start lg:gap-14">
          <Reveal className="order-2 lg:order-1">
            <Checklist
              columns={2}
              items={[
                'Client management',
                'Family and household grouping',
                'Portfolio mandates',
                'Cash tracking',
                'Fee schedules',
                'Portfolio manager ownership',
                'Consolidated household reporting',
                'Client-specific portfolio access',
              ]}
            />
            <div className="mt-9 border-l-2 border-emerald pl-5">
              <p className="font-display text-base font-bold text-navy-900">How household returns are calculated</p>
              <p className="mt-2 text-[0.9375rem] leading-relaxed text-muted">
                A household’s return is one XIRR over the combined, dated cash flows of every member — the same method used for a single client. It is never an average of member returns, which would ignore when and how much each member invested.
              </p>
            </div>
            <div className="mt-8">
              <ClientsPreview />
            </div>
          </Reveal>
          <Reveal className="order-1 lg:order-2 lg:sticky lg:top-28" delay={0.1}>
            <FamilyPreview />
            <SampleNote className="mt-3" />
          </Reveal>
        </div>
      </div>
    </Section>
  );
}

/* 08 ─ Performance & analytics ──────────────────────────────────────── */

export function PerformanceAnalytics() {
  return (
    <Section tone="white" aria-labelledby="perf-title">
      <div className="shell">
        <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr] lg:items-end">
          <SectionHeader id="perf-title" index="07" eyebrow="Performance & analytics" title="Make Every Portfolio Decision More Informed." />
          <Reveal>
            <p className="lede lg:pb-2">
              Portfolio XIRR, period performance, daily snapshots, historical valuation, benchmark comparisons, sector exposure, asset allocation and combined household returns — on one consistent basis.
            </p>
          </Reveal>
        </div>
        <Reveal className="mt-14">
          <ValuationVsReturn />
        </Reveal>
      </div>
    </Section>
  );
}

/* 09 ─ Reporting ─────────────────────────────────────────────────────── */

export function Reporting() {
  return (
    <Section tone="sand" aria-labelledby="reports-title" className="overflow-hidden">
      <div className="shell">
        <div className="grid gap-14 lg:grid-cols-[1fr_1.1fr] lg:items-center lg:gap-16">
          <div>
            <SectionHeader
              id="reports-title"
              index="08"
              eyebrow="Reporting & review packs"
              title="Turn Portfolio Data Into Meaningful Decisions."
              lede="Deliver structured investment insights through professional portfolio reports and client review packs."
            />
            <Reveal delay={0.1}>
              <Checklist
                columns={2}
                className="mt-8"
                items={['Portfolio statements', 'Fee reports', 'Tax reports', 'Quarterly client review packs', 'Performance summaries', 'Investment commentary', 'PDF exports', 'Excel exports']}
              />
              <TextLink href="/platform/reporting" className="mt-9">
                Explore reporting
              </TextLink>
            </Reveal>
          </div>
          <Reveal delay={0.1} className="py-6">
            <ReviewPackPreview />
          </Reveal>
        </div>
        <Reveal className="mt-14">
          <ReportsPreview />
        </Reveal>
      </div>
    </Section>
  );
}

/* 10 ─ Market & research ─────────────────────────────────────────────── */

export function MarketResearch() {
  return (
    <Section tone="paper" aria-labelledby="research-title">
      <div className="shell grid gap-12 lg:grid-cols-[1.2fr_0.8fr] lg:items-center lg:gap-16">
        <Reveal className="order-2 lg:order-1">
          <ResearchPreview />
          <SampleNote className="mt-3">Identifiers and classification shown are factual; price, ratios and dates are illustrative.</SampleNote>
        </Reveal>
        <div className="order-1 lg:order-2">
          <SectionHeader
            id="research-title"
            index="09"
            eyebrow="Market & research"
            title="Market Intelligence That Complements Portfolio Intelligence."
          />
          <Reveal delay={0.1}>
            <Checklist
              className="mt-8"
              items={[
                'Market prices from public data providers, refreshed through the day where supported',
                'Security master with identifier resolution (ISIN, exchange codes, FIGI)',
                'Company fundamentals and market capitalisation bands',
                'Sector classification with manual overrides',
                'Exchange filings and news feeds',
                'Watchlists and a market scanner for India and the US',
              ]}
            />
            <p className="mt-6 text-xs leading-relaxed text-muted">Price timeliness depends on the provider and exchange; quotes may be delayed.</p>
          </Reveal>
        </div>
      </div>
    </Section>
  );
}

/* 11 ─ Integrations ──────────────────────────────────────────────────── */

export function Integrations() {
  return (
    <Section tone="white" aria-labelledby="integrations-title">
      <div className="shell">
        <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr] lg:items-end">
          <SectionHeader id="integrations-title" index="10" eyebrow="Integrations" title="Connected to the Financial Ecosystem." />
          <Reveal>
            <p className="lede lg:pb-2">Market data, reference data, a broker connection and payments — each kept to the job it does.</p>
          </Reveal>
        </div>
        <Reveal className="mt-14">
          <IntegrationGrid />
        </Reveal>
      </div>
    </Section>
  );
}

/* 12 ─ Security ──────────────────────────────────────────────────────── */

export const SECURITY = [
  { icon: KeyRound, title: 'JWT-based authentication', body: 'Signed access tokens paired with refresh tokens; every API request is authenticated.' },
  { icon: Lock, title: 'Two-factor authentication', body: 'Time-based one-time codes (TOTP) from an authenticator app, enforced at sign-in once enabled.' },
  { icon: UserCheck, title: 'Role-based access', body: 'Super admin, admin, portfolio manager, research analyst and viewer roles, each with defined permissions.' },
  { icon: Layers, title: 'Ownership isolation', body: 'Portfolio managers see the clients they own; derived and firm-wide views are scoped the same way.' },
  { icon: ShieldCheck, title: 'Encrypted integration settings', body: 'Stored integration secrets are encrypted with AES-256-GCM, so the database alone does not reveal them.' },
  { icon: Waypoints, title: 'Session management', body: 'Each sign-in is a recorded session; revoking one ends that device’s ability to refresh.' },
  { icon: BookOpenCheck, title: 'Operational auditability', body: 'Booked corporate actions keep an audit history, and positions change only through dated ledger entries.' },
];

export function Security() {
  return (
    <Section tone="navy" aria-labelledby="security-title">
      <div className="shell grid gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:gap-20">
        <div className="lg:sticky lg:top-32 lg:self-start">
          <SectionHeader
            id="security-title"
            index="11"
            eyebrow="Security & access"
            title="Professional Portfolio Management Requires Professional Controls."
            lede="Plainly stated: how Orbit360 authenticates people, limits what they can see and protects the settings it stores."
            dark
          />
        </div>
        <Stagger className="divide-y divide-white/10 border-y border-white/10">
          {SECURITY.map((s) => (
            <StaggerItem key={s.title} className="grid gap-3 py-6 sm:grid-cols-[2.5rem_14rem_1fr] sm:gap-5">
              <s.icon className="h-5 w-5 text-emerald-bright" strokeWidth={1.75} aria-hidden="true" />
              <h3 className="text-[0.9375rem] font-bold text-white">{s.title}</h3>
              <p className="text-[0.9375rem] leading-relaxed text-muted-dark">{s.body}</p>
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </Section>
  );
}

/* 13 ─ Audiences ─────────────────────────────────────────────────────── */

const AUDIENCES = [
  {
    icon: Briefcase,
    title: 'Wealth Managers',
    body: 'Manage multiple client portfolios, track investment performance and produce professional reports.',
    cta: 'For wealth managers',
    href: '/solutions/wealth-managers',
    tone: 'bg-navy-900 text-white',
    visual: 'stack',
  },
  {
    icon: ScrollText,
    title: 'Portfolio Managers',
    body: 'Maintain investment ledgers, holdings and portfolio analytics with structured operational controls.',
    cta: 'Portfolio management',
    href: '/platform/portfolio-management',
    tone: 'bg-white',
    visual: 'ledger',
  },
  {
    icon: Users,
    title: 'Family Offices',
    body: 'Get consolidated visibility across family members, accounts and investment markets.',
    cta: 'For family offices',
    href: '/solutions/family-offices',
    tone: 'bg-emerald-soft',
    visual: 'tree',
  },
  {
    icon: Building2,
    title: 'Investment Advisory Firms',
    body: 'Organize client relationships, monitor portfolio performance and streamline reporting workflows.',
    cta: 'Reporting tools',
    href: '/platform/reporting',
    tone: 'bg-sand',
    visual: 'pages',
  },
] as const;

function AudienceVisual({ kind, dark }: { kind: (typeof AUDIENCES)[number]['visual']; dark: boolean }) {
  const s = dark ? 'stroke-white/30' : 'stroke-navy-900/20';
  const f = dark ? 'fill-white/10' : 'fill-navy-900/[0.06]';
  const a = dark ? 'fill-emerald-bright' : 'fill-emerald';
  if (kind === 'stack')
    return (
      <svg viewBox="0 0 160 80" className="h-20 w-40" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <rect key={i} x={10 + i * 12} y={8 + i * 14} width="110" height="26" rx="5" className={cn(f, s)} />
        ))}
        <rect x="44" y="44" width="26" height="4" rx="2" className={a} />
      </svg>
    );
  if (kind === 'ledger')
    return (
      <svg viewBox="0 0 160 80" className="h-20 w-40" aria-hidden="true">
        <line x1="14" x2="14" y1="8" y2="74" className={s} />
        {[12, 32, 52, 70].map((y, i) => (
          <g key={y}>
            <circle cx="14" cy={y} r="4" className={i === 3 ? a : f} />
            <rect x="28" y={y - 3} width={70 - i * 8} height="6" rx="3" className={f} />
            <rect x="120" y={y - 3} width="26" height="6" rx="3" className={i === 3 ? a : f} />
          </g>
        ))}
      </svg>
    );
  if (kind === 'tree')
    return (
      <svg viewBox="0 0 160 80" className="h-20 w-40" aria-hidden="true">
        <path d="M80 22v14M30 36h100M30 36v12M80 36v12M130 36v12" fill="none" className="stroke-navy-900/25" />
        <rect x="62" y="6" width="36" height="16" rx="8" className="fill-navy-900" />
        {[14, 64, 114].map((x) => (
          <rect key={x} x={x} y="50" width="32" height="16" rx="8" className="fill-white stroke-navy-900/20" />
        ))}
      </svg>
    );
  return (
    <svg viewBox="0 0 160 80" className="h-20 w-40" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <g key={i} transform={`translate(${16 + i * 44} ${10 + (i % 2) * 6}) rotate(${(i - 1) * 4})`}>
          <rect width="38" height="54" rx="3" className="fill-white stroke-navy-900/15" />
          {[10, 18, 26, 34].map((y) => (
            <rect key={y} x="6" y={y} width={y === 10 ? 18 : 26} height="3" rx="1.5" className="fill-navy-900/20" />
          ))}
        </g>
      ))}
    </svg>
  );
}

export function Audiences() {
  return (
    <Section tone="paper" id="audiences" aria-labelledby="audiences-title">
      <div className="shell">
        <SectionHeader id="audiences-title" index="12" eyebrow="Who uses Orbit360" title="Designed for Professionals Who Manage Wealth." />
        <Stagger className="mt-14 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {AUDIENCES.map((a, i) => {
            const dark = a.tone.includes('navy');
            return (
              <StaggerItem key={a.title} className={cn('h-full', i % 2 === 1 && 'lg:mt-10')}>
                <Link
                  href={a.href}
                  className={cn(
                    'group flex h-full flex-col rounded-[16px] border p-7 transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-float',
                    a.tone,
                    dark ? 'border-navy-900' : 'border-line',
                  )}
                >
                  <a.icon className={cn('h-5 w-5', dark ? 'text-emerald-bright' : 'text-emerald-deep')} strokeWidth={1.75} aria-hidden="true" />
                  <div className="mt-8">
                    <AudienceVisual kind={a.visual} dark={dark} />
                  </div>
                  <h3 className={cn('mt-8 text-xl font-bold', dark && 'text-white')}>{a.title}</h3>
                  <p className={cn('mt-3 flex-1 text-[0.9375rem] leading-relaxed', dark ? 'text-muted-dark' : 'text-muted')}>{a.body}</p>
                  <span className={cn('mt-7 inline-flex items-center gap-1.5 text-sm font-semibold', dark ? 'text-emerald-bright' : 'text-navy-900')}>
                    {a.cta}
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                  </span>
                </Link>
              </StaggerItem>
            );
          })}
        </Stagger>
      </div>
    </Section>
  );
}

/* 14 ─ Why Orbit360 ──────────────────────────────────────────────────── */

const WHY = [
  { q: 'Where do holdings come from?', a: 'Ledger-first architecture', d: 'Holdings are replayed from dated transactions and corporate actions, so every position can be traced to the entries that produced it.' },
  { q: 'Can one firm run Indian and US books?', a: 'Indian and US portfolio support', d: 'NSE, BSE and mutual funds alongside US-listed securities, each book with its own prices and benchmark.' },
  { q: 'What currency is a figure in?', a: 'Currency-aware accounting', d: 'Each book is accounted in its own currency (INR or USD); consolidation converts at a stated rate rather than blending silently.' },
  { q: 'How did the family do, together?', a: 'Household-level consolidated XIRR', d: 'One money-weighted return over every member’s combined cash flows, not an average of individual returns.' },
  { q: 'What happens on a split or demerger?', a: 'Corporate-action processing', d: 'Detected, gated and booked into each affected ledger, lot by lot, with cost basis carried and an audit history kept.' },
  { q: 'What did the portfolio look like then?', a: 'Historical reconstruction', d: 'Positions and values can be rebuilt for past dates from the ledger and historical prices.' },
  { q: 'What does the client receive?', a: 'Professional reporting', d: 'Review packs, performance summaries, fee and tax reports, in PDF and Excel.' },
  { q: 'How do broker trades arrive?', a: 'Broker synchronisation', d: 'A Zerodha Kite connection, contract-note import for supported formats and demat reconciliation.' },
  { q: 'Where does market data come from?', a: 'Market and research integrations', d: 'Exchange, AMFI and public market-data sources, identifier resolution and fundamentals providers.' },
];

export function WhyOrbit360() {
  return (
    <Section tone="white" aria-labelledby="why-title">
      <div className="shell">
        <SectionHeader
          id="why-title"
          index="13"
          eyebrow="Why Orbit360"
          title="Built Around the Way Professional Portfolios Actually Work."
          lede="Nine questions every portfolio professional has to answer — and how Orbit360 answers each of them."
        />
        <div className="mt-14 border-t border-navy-900">
          <div className="hidden grid-cols-[1fr_1fr_1.4fr] gap-8 border-b border-line py-3 text-2xs font-semibold uppercase tracking-[0.16em] text-muted md:grid">
            <span>The question</span>
            <span>Orbit360’s answer</span>
            <span>In practice</span>
          </div>
          <Stagger gap={0.04}>
            {WHY.map((w, i) => (
              <StaggerItem key={w.a} className="grid gap-2 border-b border-line py-6 md:grid-cols-[1fr_1fr_1.4fr] md:gap-8">
                <p className="flex gap-3 text-[0.9375rem] text-muted">
                  <span className="num font-display text-xs font-bold text-muted-soft">{String(i + 1).padStart(2, '0')}</span>
                  {w.q}
                </p>
                <h3 className="text-base font-bold">{w.a}</h3>
                <p className="text-[0.9375rem] leading-relaxed text-copy/80">{w.d}</p>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </div>
    </Section>
  );
}

/* 15 ─ FAQ ───────────────────────────────────────────────────────────── */

export function Faq() {
  return (
    <Section tone="paper" id="faq" aria-labelledby="faq-title">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLd({
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: FAQ.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
        })}
      />
      <div className="shell grid gap-12 lg:grid-cols-[0.75fr_1.25fr] lg:gap-20">
        <div className="lg:sticky lg:top-32 lg:self-start">
          <SectionHeader id="faq-title" index="14" eyebrow="Questions" title="Frequently Asked Questions" />
          <Reveal delay={0.1}>
            <p className="mt-5 max-w-sm text-[0.9375rem] leading-relaxed text-muted">Something we haven’t covered? Our team can walk you through it on a private demo.</p>
            <ButtonLink href="/contact" variant="secondary" className="mt-7" arrow>
              Ask our team
            </ButtonLink>
          </Reveal>
        </div>
        <Reveal delay={0.05}>
          <Accordion items={FAQ} />
        </Reveal>
      </div>
    </Section>
  );
}

