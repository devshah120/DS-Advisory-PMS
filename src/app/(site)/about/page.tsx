import { Compass, Eye, Globe2, ScrollText } from 'lucide-react';
import { pageMetadata } from '@/lib/site/seo';
import { PageHero } from '@/components/site/ui/PageHero';
import { ButtonLink } from '@/components/site/ui/Button';
import { Section, SectionHeader } from '@/components/site/ui/Section';
import { Reveal } from '@/components/site/ui/Motion';
import { CtaBand } from '@/components/site/ui/CtaBand';
import { CapabilityGrid, Principle } from '@/components/site/sections/Blocks';

export const metadata = pageMetadata({
  title: 'About Giriraj Global Consultants',
  path: '/about',
  description: 'D-Profit is developed by Giriraj Global Consultants, built around the work of managing client portfolios across Indian and US markets.',
});

export default function AboutPage() {
  return (
    <>
      <PageHero
        crumbs={[{ label: 'About us', href: '/about' }]}
        eyebrow="About us"
        title="Built by people who manage portfolios."
        lede="D-Profit is developed by Giriraj Global Consultants. It is built around the day-to-day work of running client mandates across an Indian book in rupees and a US book in dollars — and the need for one record that could be trusted across both."
        actions={
          <ButtonLink href="/contact" size="lg" arrow>
            Request a Private Demo
          </ButtonLink>
        }
      />

      <Section tone="white" bordered aria-labelledby="story-title">
        <div className="shell grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
          <SectionHeader id="story-title" eyebrow="Why D-Profit exists" title="Portfolio software should be as careful as the people using it." />
          <Reveal delay={0.1} className="space-y-5 text-[1.0625rem] leading-[1.8] text-copy/85">
            <p>
              Managing other people’s money is detailed work. Corporate actions change quantities overnight. Contributions arrive mid-quarter and distort simple returns. Families hold accounts in more than one name and more than one country.
            </p>
            <p>
              D-Profit was built to handle that detail properly: a transaction ledger as the single source of truth, returns that account for the timing of money, corporate actions booked consistently across every portfolio, and reports that agree with the screens they came from.
            </p>
            <p>Giriraj Global Consultants continues to develop D-Profit for wealth managers, portfolio managers, family offices and advisory firms who need the same rigour.</p>
          </Reveal>
        </div>
      </Section>

      <Section tone="paper" aria-labelledby="values-title">
        <div className="shell">
          <SectionHeader id="values-title" eyebrow="How we build" title="Four principles behind the product." />
          <div className="mt-12">
            <CapabilityGrid
              columns={4}
              items={[
                { icon: ScrollText, title: 'The ledger is the truth', body: 'Holdings, values and reports are derived from recorded transactions, never edited around them.' },
                { icon: Compass, title: 'Methods are stated', body: 'How a return is calculated is documented and consistent, so a figure can always be explained.' },
                { icon: Globe2, title: 'Two markets, properly', body: 'Indian and US books keep their own currency, prices and benchmarks rather than being forced into one.' },
                { icon: Eye, title: 'Claims we can stand behind', body: 'We describe what the product does today. Previews use labelled sample data, never client results.' },
              ]}
            />
          </div>
        </div>
      </Section>

      <Section tone="white" aria-label="Principle">
        <div className="shell">
          <Principle attribution="Clarity. Control. Confidence.">“Every portfolio. One clear perspective.”</Principle>
        </div>
      </Section>

      <CtaBand title="Let’s talk about your portfolios." primary="Request a Private Demo" />
    </>
  );
}
