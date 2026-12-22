import { ArrowLeftRight, Coins, GitFork, Gift, RotateCcw, Scissors, ShieldCheck, Undo2 } from 'lucide-react';
import { pageMetadata } from '@/lib/site/seo';
import { PageHero } from '@/components/site/ui/PageHero';
import { ButtonLink } from '@/components/site/ui/Button';
import { Section, SectionHeader } from '@/components/site/ui/Section';
import { Reveal } from '@/components/site/ui/Motion';
import { CtaBand } from '@/components/site/ui/CtaBand';
import { SampleNote } from '@/components/site/ui/SampleTag';
import { CapabilityGrid, FeatureBlock, Steps } from '@/components/site/sections/Blocks';
import { CorporateActionPipeline } from '@/components/site/previews/CorporateActionPipeline';
import { LedgerPreview } from '@/components/site/previews/LedgerPreview';

export const metadata = pageMetadata({
  title: 'Corporate Actions — Splits, Bonuses, Dividends & Demergers',
  path: '/platform/corporate-actions',
  description:
    'Orbit360 detects corporate actions, checks them through automated gates and books them into each affected ledger lot by lot, with cost basis carried and an audit history kept.',
  keywords: ['Corporate Action Processing', 'Portfolio Management System India', 'Stock Split Accounting'],
});

export default function CorporateActionsPage() {
  return (
    <>
      <PageHero
        dark
        crumbs={[
          { label: 'Platform', href: '/platform' },
          { label: 'Corporate actions', href: '/platform/corporate-actions' },
        ]}
        eyebrow="Corporate actions"
        title="Every split, bonus and demerger — booked where it belongs."
        lede="Corporate actions change quantities, cost and cash across many portfolios at once. Orbit360 detects them, checks them through automated gates, and writes them into each affected ledger with a history you can audit."
        actions={
          <>
            <ButtonLink href="/contact" variant="accent" size="lg" arrow>
              Request a Private Demo
            </ButtonLink>
            <ButtonLink href="#workflow" variant="outline-light" size="lg">
              The booking workflow
            </ButtonLink>
          </>
        }
        visual={<CorporateActionPipeline dark />}
      />

      <Section tone="paper" aria-labelledby="types-title">
        <div className="shell">
          <SectionHeader id="types-title" eyebrow="Coverage" title="The events that move a portfolio." />
          <div className="mt-12">
            <CapabilityGrid
              columns={3}
              items={[
                { icon: Scissors, title: 'Stock splits', body: 'Share count multiplied, cost per share divided, total cost unchanged. Split rows record the change in shares.' },
                { icon: Undo2, title: 'Reverse splits', body: 'Share count reduced by the ratio, with cost basis carried to the consolidated holding.' },
                { icon: Gift, title: 'Bonus issues', body: 'New shares at zero cost added to each lot, so per-share cost falls and total cost holds.' },
                { icon: Coins, title: 'Dividends', body: 'Entitlement taken from the shares held on the eve of the ex-date, then credited to cash.' },
                { icon: GitFork, title: 'Demergers', body: 'New-company shares booked lot by lot, with cost apportioned from the parent using the basis factor.' },
                { icon: ArrowLeftRight, title: 'Symbol & name changes', body: 'Renames carried through the ledger so history and holdings stay joined to the same security.' },
              ]}
            />
          </div>
        </div>
      </Section>

      <Section tone="white" id="workflow" aria-labelledby="wf-title">
        <div className="shell">
          <SectionHeader
            id="wf-title"
            eyebrow="Booking workflow"
            title="Detected, gated, booked, audited."
            lede="Due actions are booked automatically once they clear the gates. The gates exist so that a wrong ratio or an unconfirmed event never reaches a client ledger."
          />
          <div className="mt-12">
            <Steps
              steps={[
                { title: 'Detect', body: 'Announcements arrive from market data and exchange sources and are matched to every portfolio holding the security.' },
                { title: 'Gate', body: 'Automated review gates check the record — for example, a single-source split books only once the ex-date price confirms the ratio.' },
                { title: 'Book', body: 'Dated rows are written to each affected ledger, per lot, and holdings are recomputed from the ledger.' },
                { title: 'Audit', body: 'The action, ratio, source and before/after quantities are kept, and every booked row is tied back to the action that wrote it.' },
              ]}
            />
          </div>
        </div>
      </Section>

      <Section tone="paper" aria-label="Ledger effect">
        <div className="shell space-y-24">
          <FeatureBlock
            eyebrow="Ledger effect"
            title="A bonus and a split, the same day, handled in order."
            body={
              <p>
                When Bajaj Finance issued a 4:1 bonus and a 1:2 split with the same record date in June 2025, a holding of 80 shares became 800. Orbit360 records each as its own dated row, so the quantity, the FIFO cost per lot and every later sale stay correct.
              </p>
            }
            points={['Each action is its own ledger row', 'Cost basis carried per lot', 'Later sales relieve the right cost']}
            visual={
              <div>
                <LedgerPreview />
                <SampleNote className="mt-3">Real corporate actions; trades, prices and client are illustrative.</SampleNote>
              </div>
            }
          />
          <Reveal>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-[16px] border border-line bg-white p-7">
                <ShieldCheck className="h-5 w-5 text-emerald-deep" strokeWidth={1.75} aria-hidden="true" />
                <h3 className="mt-5 text-lg font-bold">Entitlement from the right day</h3>
                <p className="mt-2 text-[0.9375rem] leading-relaxed text-muted">
                  Splits and dividends are applied to the shares held at the close before the ex-date, so a purchase on the ex-date itself is not credited with an entitlement it never had.
                </p>
              </div>
              <div className="rounded-[16px] border border-line bg-white p-7">
                <RotateCcw className="h-5 w-5 text-emerald-deep" strokeWidth={1.75} aria-hidden="true" />
                <h3 className="mt-5 text-lg font-bold">Demergers can be rolled back</h3>
                <p className="mt-2 text-[0.9375rem] leading-relaxed text-muted">
                  If a provider revises a demerger’s terms, the booked rows can be rolled back and the action rebooked, with both steps kept in the audit history.
                </p>
              </div>
            </div>
          </Reveal>
        </div>
      </Section>

      <CtaBand title="Stop booking corporate actions by hand." />
    </>
  );
}
