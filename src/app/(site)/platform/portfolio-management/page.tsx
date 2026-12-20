import { Banknote, FileInput, FileSearch2, Receipt, ScanLine, ShieldCheck, Users, Wallet } from 'lucide-react';
import { pageMetadata } from '@/lib/site/seo';
import { PageHero } from '@/components/site/ui/PageHero';
import { ButtonLink } from '@/components/site/ui/Button';
import { Section, SectionHeader } from '@/components/site/ui/Section';
import { CtaBand } from '@/components/site/ui/CtaBand';
import { SampleNote } from '@/components/site/ui/SampleTag';
import { CapabilityGrid, FeatureBlock, Steps } from '@/components/site/sections/Blocks';
import { ClientsPreview } from '@/components/site/previews/ClientsPreview';
import { FamilyPreview } from '@/components/site/previews/FamilyPreview';
import { LedgerPreview } from '@/components/site/previews/LedgerPreview';
import { HoldingsPreview } from '@/components/site/previews/HoldingsPreview';

export const metadata = pageMetadata({
  title: 'Portfolio Management — Clients, Families & Transaction Ledger',
  path: '/platform/portfolio-management',
  description:
    'Manage client mandates, families, cash and fee schedules on a transaction ledger. D-Profit derives holdings and FIFO cost from recorded activity, with contract-note import and demat reconciliation.',
  keywords: ['Portfolio Management Software', 'Wealth Manager Software', 'Investment Portfolio Tracking'],
});

export default function PortfolioManagementPage() {
  return (
    <>
      <PageHero
        crumbs={[
          { label: 'Platform', href: '/platform' },
          { label: 'Portfolio management', href: '/platform/portfolio-management' },
        ]}
        eyebrow="Portfolio management"
        title="Clients, families and mandates — on one reliable ledger."
        lede="Every client in D-Profit has a mandate, a market, an owner and a ledger. Holdings, cost and cash follow from what is recorded, so the book you manage is always the book you can explain."
        actions={
          <>
            <ButtonLink href="/contact" size="lg" arrow>
              Request a Private Demo
            </ButtonLink>
            <ButtonLink href="#ledger" variant="secondary" size="lg">
              How the ledger works
            </ButtonLink>
          </>
        }
        visual={
          <div>
            <ClientsPreview />
            <SampleNote className="mt-3" />
          </div>
        }
      />

      <Section tone="white" bordered aria-label="Clients and mandates">
        <div className="shell space-y-24 lg:space-y-32">
          <FeatureBlock
            eyebrow="Clients & mandates"
            title="A structured record for every relationship."
            body={
              <>
                <p>Each client is set up with its mandate details, broker account, market (India or US), risk profile, status and the portfolio manager who owns it.</p>
                <p>Portfolio managers see the clients they own. Administrators work across the firm, and read-only roles can view without changing anything.</p>
              </>
            }
            points={['Client profiles and broker accounts', 'Portfolio mandates and risk profiles', 'Portfolio manager ownership', 'Client-specific portfolio access']}
            visual={<FamilyPreview />}
            flip
          />
          <FeatureBlock
            id="ledger"
            eyebrow="Transaction ledger"
            title="Holdings are replayed from the ledger, never typed in."
            body={
              <>
                <p>Buys, sells, cash movements, fees, dividends and corporate actions are dated rows in the client’s ledger. D-Profit replays them in order to produce quantity per lot, FIFO cost basis and cash.</p>
                <p>When something is wrong, you correct the transaction. The holding is recomputed from the ledger — there is no separate number to drift out of step.</p>
              </>
            }
            points={['Buy, sell, transfer, cash deposit and withdrawal', 'Dividends, splits, bonuses and demergers', 'FIFO lots with cost carried through actions', 'Historical holdings for any past date']}
            visual={
              <div>
                <LedgerPreview />
                <SampleNote className="mt-3">Real corporate actions (Bajaj Finance, June 2025); trades and client illustrative.</SampleNote>
              </div>
            }
          />
          <FeatureBlock
            eyebrow="Holdings"
            title="Positions that explain themselves."
            body={<p>Holdings lead with the company name, show quantity, average cost, price, gain and weight, and export to Excel with live formulas so a reviewer can reconcile every figure.</p>}
            points={['Name-first holdings with exchange and ticker', 'Weights of the client’s total value', 'Asset class, sector and market-cap tags', 'Excel export with working formulas']}
            visual={<HoldingsPreview />}
            flip
          />
        </div>
      </Section>

      <Section tone="paper" aria-labelledby="imports-title">
        <div className="shell">
          <SectionHeader
            id="imports-title"
            eyebrow="Getting activity in"
            title="Imports and reconciliation, without retyping."
            lede="Bring activity into the ledger from the sources you already have, then check the result against the depository record."
          />
          <div className="mt-12">
            <CapabilityGrid
              columns={4}
              items={[
                { icon: FileInput, title: 'Contract-note import', body: 'Read trades from broker contract notes in supported formats, with ISINs mapped through exchange security masters.' },
                { icon: Receipt, title: 'Mutual fund statements', body: 'Import mutual fund transactions from statements; funds are identified by ISIN and valued at AMFI NAVs.' },
                { icon: ScanLine, title: 'Zerodha Kite sync', body: 'Connect a client’s Zerodha account to bring the day’s trades into the ledger after the daily Kite sign-in.' },
                { icon: FileSearch2, title: 'Demat reconciliation', body: 'Compare a demat holdings file with the ledger replay and see each difference, then resolve it with a dated entry.' },
              ]}
            />
          </div>
        </div>
      </Section>

      <Section tone="white" aria-labelledby="ops-title">
        <div className="shell">
          <SectionHeader id="ops-title" eyebrow="Operations" title="Cash, fees and the daily routine." />
          <div className="mt-12">
            <CapabilityGrid
              items={[
                { icon: Wallet, title: 'Cash tracking', body: 'Deposits, withdrawals, dividends and trade settlement move the client’s cash balance through the ledger.' },
                { icon: Banknote, title: 'Fee schedules', body: 'Per-client fee schedules feed fee reports; a household’s bill sums its members’ own fee rows.' },
                { icon: Users, title: 'Families & households', body: 'Group mandates into a household for a merged, de-duplicated view and one combined return.' },
                { icon: ShieldCheck, title: 'Controlled edits', body: 'Changes go through dated transactions, so the history of a position stays intact.' },
              ]}
              columns={4}
            />
          </div>
          <div className="mt-16">
            <Steps
              steps={[
                { title: 'Onboard the client', body: 'Mandate, market, owner, fee schedule and family grouping.' },
                { title: 'Bring activity in', body: 'Contract notes, statements, broker sync or manual entry.' },
                { title: 'Reconcile', body: 'Compare against the demat record and resolve each difference.' },
                { title: 'Value and report', body: 'Daily valuation feeds analytics and client reporting.' },
              ]}
            />
          </div>
        </div>
      </Section>

      <CtaBand title="Bring your client books into one ledger." />
    </>
  );
}
