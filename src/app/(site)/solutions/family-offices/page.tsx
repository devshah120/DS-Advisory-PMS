import { pageMetadata } from '@/lib/site/seo';
import { PageHero } from '@/components/site/ui/PageHero';
import { ButtonLink } from '@/components/site/ui/Button';
import { Section, SectionHeader } from '@/components/site/ui/Section';
import { Reveal } from '@/components/site/ui/Motion';
import { CtaBand } from '@/components/site/ui/CtaBand';
import { CapabilityGrid, FeatureBlock } from '@/components/site/sections/Blocks';
import { FamilyPreview, FAMILY } from '@/components/site/previews/FamilyPreview';
import { DualMarket } from '@/components/site/previews/DualMarket';
import { ReviewPackPreview } from '@/components/site/previews/ReviewPackPreview';

export const metadata = pageMetadata({
  title: 'Family Office Portfolio Management',
  path: '/solutions/family-offices',
  description:
    'Family office portfolio management: group members, HUFs and trusts into a household, see merged holdings across Indian and US books, and measure one combined XIRR over every member’s cash flows.',
  keywords: ['Family Office Portfolio Management', 'Household Portfolio Consolidation', 'Multi-Currency Portfolio Management'],
});

const avg = FAMILY.members.reduce((s, m) => s + m.x, 0) / FAMILY.members.length;

export default function FamilyOfficesPage() {
  return (
    <>
      <PageHero
        seal="family"
        crumbs={[
          { label: 'Solutions', href: '/#audiences' },
          { label: 'Family offices', href: '/solutions/family-offices' },
        ]}
        title="See the family whole, and each member too."
        lede="Members, HUFs and trusts each keep their own mandate and ledger. Orbit360 groups them into a household for a merged view, one combined return and one consolidated report."
        actions={
          <>
            <ButtonLink href="/contact" size="lg">
              Request a demo
            </ButtonLink>
            <ButtonLink href="#method" variant="secondary" size="lg">
              How household returns work
            </ButtonLink>
          </>
        }
        visual={<FamilyPreview />}
      />

      <Section tone="white" id="method" aria-labelledby="hh-title">
        <div className="shell grid gap-12 lg:grid-cols-[1fr_1fr] lg:items-center lg:gap-16">
          <SectionHeader
            id="hh-title"
            stacked
            title="Why a family’s return is not an average"
            lede="Averaging member returns treats a member who invested ₹40 lakh last month the same as one who invested ₹6 crore five years ago. Orbit360 instead combines every member’s dated cash flows and values into one XIRR, the return the family’s capital actually earned."
          />
          <Reveal delay={0.1}>
            <div className="rounded-card border border-line bg-paper p-7">
              <p className="text-sm text-muted">Sample household · {FAMILY.name}</p>
              <dl className="mt-5 grid grid-cols-2 gap-4">
                <div className="rounded-lg border border-line bg-white p-4">
                  <dt className="text-xs text-muted">Simple average of members</dt>
                  <dd className="num mt-1 font-display text-2xl font-semibold text-muted line-through decoration-loss/60">{avg.toFixed(1)}%</dd>
                </div>
                <div className="rounded-lg bg-deep-900 p-4 text-white">
                  <dt className="text-xs text-white/60">Household XIRR</dt>
                  <dd className="num mt-1 font-display text-2xl font-semibold">{FAMILY.householdXirr.toFixed(1)}%</dd>
                </div>
              </dl>
              <p className="mt-4 text-xs leading-relaxed text-muted">Illustrative figures. The household XIRR is computed over the combined cash flows of all four members.</p>
            </div>
          </Reveal>
        </div>
      </Section>

      <Section tone="paper" aria-labelledby="fo-cap-title">
        <div className="shell">
          <SectionHeader id="fo-cap-title" title="For families with many accounts" />
          <div className="mt-12">
            <CapabilityGrid
              items={[
                { title: 'Household grouping', body: 'Group individuals, HUFs and trusts into a family; each keeps its own mandate and ledger.' },
                { title: 'Merged holdings', body: 'See the family’s combined positions, de-duplicated across members, alongside each member’s own.' },
                { title: 'Combined XIRR', body: 'One money-weighted return over every member’s cash flows, with member returns beside it.' },
                { title: 'Indian and US books', body: 'Members with Indian and US accounts, each in its own currency, consolidated at a stated rate.' },
                { title: 'Household fee billing', body: 'A household’s bill is the sum of its members’ own fee rows, never a blended rate.' },
                { title: 'Family review packs', body: 'Quarterly review packs for the whole household, with commentary and approval.' },
              ]}
            />
          </div>
        </div>
      </Section>

      <Section tone="white" aria-labelledby="fo-markets-title">
        <div className="shell">
          <SectionHeader
            id="fo-markets-title"
            title="Two countries, two currencies"
            lede="A member’s US brokerage account stays a USD book with US prices and a US benchmark. The household view consolidates it with the Indian books at a stated exchange rate."
          />
          <Reveal className="mt-14">
            <DualMarket />
          </Reveal>
        </div>
      </Section>

      <Section tone="paper" aria-label="Family reporting">
        <div className="shell">
          <FeatureBlock
            title="One report the whole family can read."
            body={<p>Issue a household review pack covering performance, allocation and activity for the family as a whole, with your commentary on the quarter.</p>}
            points={['Household performance and allocation', 'Member detail where it matters', 'Approved before it’s issued']}
            visual={<ReviewPackPreview className="pt-4" />}
          />
        </div>
      </Section>

      <CtaBand title="See your family’s wealth as one picture." />
    </>
  );
}
