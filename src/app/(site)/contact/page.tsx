import Link from 'next/link';
import { pageMetadata } from '@/lib/site/seo';
import { Breadcrumbs } from '@/components/site/ui/PageHero';
import { Rosette } from '@/components/site/ui/Rosette';
import { Reveal } from '@/components/site/ui/Motion';
import { DemoForm } from '@/components/site/forms/DemoForm';
import { SIGN_IN_URL } from '@/lib/site/config';

export const metadata = pageMetadata({
  title: 'Request a Demo',
  path: '/contact',
  description: 'Request a private demonstration of Orbit360, portfolio management software for wealth managers, portfolio managers and family offices in India and the US.',
  keywords: ['Wealth Management Software Demo', 'Portfolio Management Software'],
});

const EXPECT = [
  { title: 'A short conversation', body: 'We learn how your practice runs today: markets, number of portfolios and how you report.' },
  { title: 'A private walkthrough', body: 'A live demonstration focused on the modules you selected, using sample data.' },
  { title: 'Next steps, if it fits', body: 'Questions answered, and a plan for bringing your books onto Orbit360.' },
];

export default function ContactPage() {
  return (
    <section className="relative overflow-x-clip bg-paper pb-24 pt-[calc(var(--nav-h)+3rem)]" aria-labelledby="contact-title">
      <Rosette seal="rupee" className="absolute -left-[22rem] -top-[26rem] w-[50rem] text-azure/25 [mask-image:linear-gradient(to_bottom,black_52%,transparent_62%)]" />
      <div className="shell relative">
        <Breadcrumbs items={[{ label: 'Request a demo', href: '/contact' }]} />
        <div className="grid gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
          <Reveal className="lg:sticky lg:top-28 lg:self-start">
            <h1 id="contact-title" className="text-display-lg font-semibold text-balance">
              See Orbit360 on the books you manage.
            </h1>
            <p className="lede mt-6">Tell us a little about your firm and what you’d like to see. Our team will arrange a private demonstration.</p>
            <ol className="mt-10 space-y-6">
              {EXPECT.map((e) => (
                <li key={e.title} className="border-t border-line-strong pt-4">
                  <p className="font-display font-semibold text-deep-900">{e.title}</p>
                  <p className="mt-1 text-sm leading-relaxed text-muted">{e.body}</p>
                </li>
              ))}
            </ol>
            <div id="talk" className="mt-10 scroll-mt-28 rounded-card border border-line bg-white p-6">
              <p className="font-display text-base font-semibold text-deep-900">Talk to our team</p>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                Prefer a conversation before a demo? Use the form and say so in your message. Choose “Complete Platform” if you’re not sure yet. Existing users can{' '}
                <Link href={SIGN_IN_URL} className="font-semibold text-azure underline underline-offset-2">
                  sign in to Orbit360
                </Link>
                .
              </p>
            </div>
          </Reveal>
          <Reveal delay={0.1}>
            <DemoForm />
          </Reveal>
        </div>
      </div>
    </section>
  );
}
