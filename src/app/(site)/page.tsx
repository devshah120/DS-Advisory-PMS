import { pageMetadata } from '@/lib/site/seo';
import { Hero } from '@/components/site/home/Hero';
import {
  Audiences,
  BrandIntro,
  ClientFamily,
  CorporateActions,
  Faq,
  Integrations,
  MarketResearch,
  PerformanceAnalytics,
  PortfolioIntelligence,
  Reporting,
  Security,
  TransactionLedger,
  TwoMarkets,
  WhyOrbit360,
} from '@/components/site/home/Sections';
import { CtaBand } from '@/components/site/ui/CtaBand';

export const metadata = pageMetadata({
  title: 'Portfolio Management Software for Wealth Managers',
  path: '/',
  description:
    'Orbit360 is portfolio management software for wealth managers, portfolio managers and family offices: a transaction ledger, money-weighted XIRR, corporate actions and client reporting across Indian and US markets.',
  keywords: ['Portfolio Management Software', 'Portfolio Management System India', 'Wealth Management Software', 'XIRR Portfolio Management', 'Multi-Currency Portfolio Management'],
});

export default function HomePage() {
  return (
    <>
      <Hero />
      <BrandIntro />
      <TwoMarkets />
      <PortfolioIntelligence />
      <TransactionLedger />
      <CorporateActions />
      <ClientFamily />
      <PerformanceAnalytics />
      <Reporting />
      <MarketResearch />
      <Integrations />
      <Security />
      <Audiences />
      <WhyOrbit360 />
      <Faq />
      <CtaBand />
    </>
  );
}
