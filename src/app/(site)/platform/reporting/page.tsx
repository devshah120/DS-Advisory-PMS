import { FileSpreadsheet, FileText, Landmark, PenLine, Receipt, Users } from 'lucide-react';
import { pageMetadata } from '@/lib/site/seo';
import { PageHero } from '@/components/site/ui/PageHero';
import { ButtonLink } from '@/components/site/ui/Button';
import { Section, SectionHeader } from '@/components/site/ui/Section';
import { Reveal } from '@/components/site/ui/Motion';
import { CtaBand } from '@/components/site/ui/CtaBand';
import { CapabilityGrid, FeatureBlock, Steps } from '@/components/site/sections/Blocks';
import { ReviewPackPreview } from '@/components/site/previews/ReviewPackPreview';
import { ReportsPreview } from '@/components/site/previews/ReportsPreview';

export const metadata = pageMetadata({
  title: 'Reporting & Client Review Packs',
  path: '/platform/reporting',
  description:
    'Quarterly client review packs with commentary and approval, performance summaries, fee reports, capital gains and Schedule FA tax reports — exported to PDF and Excel.',
  keywords: ['Investment Reporting Software', 'Client Review Pack', 'Portfolio Reporting Software India'],
});

export default function ReportingPage() {
  return (
    <>
      <PageHero
        crumbs={[
          { label: 'Platform', href: '/platform' },
          { label: 'Reporting & review packs', href: '/platform/reporting' },
        ]}
        eyebrow="Reporting & review packs"
        title="Reports your clients read, built from figures you trust."
        lede="Every report in D-Profit is drawn from the same ledger, valuations and returns you see on screen — so the review pack, the fee report and the tax schedule agree with each other and with the portfolio."
        actions={
          <>
            <ButtonLink href="/contact" size="lg" arrow>
              Request a Private Demo
            </ButtonLink>
            <ButtonLink href="#review-packs" variant="secondary" size="lg">
              Review pack workflow
            </ButtonLink>
          </>
        }
        visual={<ReviewPackPreview className="pt-6" />}
      />

      <Section tone="white" id="review-packs" bordered aria-labelledby="rp-title">
        <div className="shell">
          <SectionHeader
            id="rp-title"
            eyebrow="Quarterly client review packs"
            title="From quarter-end to client inbox, with a review step."
            lede="A review pack gathers the quarter’s performance, allocation, holdings and activity for a client or a household, adds your commentary, and is approved before it is issued as a PDF."
          />
          <div className="mt-12">
            <Steps
              steps={[
                { title: 'Generate', body: 'Create the pack for a client or household and period; figures are drawn from the ledger and valuations.' },
                { title: 'Write commentary', body: 'Add investment commentary that explains the quarter in your own words.' },
                { title: 'Approve', body: 'Review and approve the pack. Regenerate it if the underlying data changes.' },
                { title: 'Issue as PDF', body: 'Download a consistently styled PDF for the client.' },
              ]}
            />
          </div>
        </div>
      </Section>

      <Section tone="paper" aria-label="Report library">
        <div className="shell">
          <FeatureBlock
            eyebrow="Report library"
            title="Every report a practice needs, in the format it needs."
            body={<p>PDF where a client reads it; Excel where someone needs to check it. Holdings workbooks carry live formulas, so totals and weights can be reconciled cell by cell.</p>}
            points={['Portfolio statements and holdings', 'Performance summaries', 'Fee reports', 'Capital gains and Schedule FA']}
            visual={<ReportsPreview />}
          />
        </div>
      </Section>

      <Section tone="white" aria-labelledby="detail-title">
        <div className="shell">
          <SectionHeader id="detail-title" eyebrow="In detail" title="The reports behind the practice." />
          <div className="mt-12">
            <CapabilityGrid
              items={[
                { icon: FileText, title: 'Performance summaries', body: 'Period and annualised returns against the benchmark, on the same basis as the analytics screens. PDF and Excel.' },
                { icon: Receipt, title: 'Fee reports', body: 'Fees calculated from each client’s schedule. A household’s total is the sum of its members’ own fee rows — never a blended rate.' },
                { icon: Landmark, title: 'Capital gains', body: 'Realised gains on a FIFO basis with Section 112A detail, including grandfathered cost where applicable. Excel.' },
                { icon: FileSpreadsheet, title: 'Schedule FA', body: 'Foreign asset details for Indian tax filing, converted at SBI telegraphic-transfer reference rates.' },
                { icon: Users, title: 'Household reporting', body: 'Review packs and fee reports for a whole family, consolidated across its members.' },
                { icon: PenLine, title: 'Consistent styling', body: 'PDFs share one typographic house style, so every document from your practice looks like it came from the same desk.' },
              ]}
            />
          </div>
          <Reveal>
            <p className="mt-10 max-w-3xl text-sm leading-relaxed text-muted">
              Tax reports are prepared to help you and your clients’ tax advisers. They are not tax advice, and filings remain the responsibility of the taxpayer and their adviser.
            </p>
          </Reveal>
        </div>
      </Section>

      <CtaBand title="Deliver reports clients actually read." />
    </>
  );
}
