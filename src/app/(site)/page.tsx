import { pageMetadata } from '@/lib/site/seo';
import { Hero } from '@/components/site/home/Hero';
import { Proof } from '@/components/site/home/Proof';
import { Advantage } from '@/components/site/home/Advantage';
import { Journeys } from '@/components/site/home/Journeys';
import { Intelligence } from '@/components/site/home/Intelligence';
import { Analytics } from '@/components/site/home/Analytics';
import { Consolidation } from '@/components/site/home/Consolidation';
import { ReportStudio } from '@/components/site/home/ReportStudio';
import { ProductTour } from '@/components/site/home/ProductTour';
import { WhyDial } from '@/components/site/home/WhyDial';
import { Stories } from '@/components/site/home/Stories';
import { CtaBand } from '@/components/site/ui/CtaBand';

export const metadata = pageMetadata({
  title: 'Wealth & Portfolio Management Platform',
  path: '/',
  description:
    'Orbit 360 brings portfolios, performance and reporting together for investors, family offices, wealth managers, advisors and CA firms. Indian and US investments in one consolidated view.',
  keywords: ['Wealth Management Platform', 'Portfolio Management Software', 'Family Office Software India', 'XIRR Portfolio Tracker', 'Capital Gains Reporting'],
});

export default function HomePage() {
  return (
    <>
      <Hero />
      <Proof />
      <Advantage />
      <Journeys />
      <Intelligence />
      <Analytics />
      <Consolidation />
      <ReportStudio />
      <ProductTour />
      <WhyDial />
      <Stories />
      <CtaBand large />
    </>
  );
}
