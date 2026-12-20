import Link from 'next/link';
import { CalendarCheck2, MessagesSquare, MonitorPlay } from 'lucide-react';
import { pageMetadata } from '@/lib/site/seo';
import { Breadcrumbs } from '@/components/site/ui/PageHero';
import { Reveal } from '@/components/site/ui/Motion';
import { DemoForm } from '@/components/site/forms/DemoForm';
import { SIGN_IN_URL } from '@/lib/site/config';

export const metadata = pageMetadata({
  title: 'Request a Demo',
  path: '/contact',
  description: 'Request a private demonstration of D-Profit, portfolio management software for wealth managers, portfolio managers and family offices in India and the US.',
  keywords: ['Wealth Management Software Demo', 'Portfolio Management Software'],
});

const EXPECT = [
  { icon: MessagesSquare, title: 'A short conversation', body: 'We learn how your practice runs today: markets, number of portfolios and how you report.' },
  { icon: MonitorPlay, title: 'A private walkthrough', body: 'A live demonstration focused on the modules you selected, using sample data.' },
  { icon: CalendarCheck2, title: 'Next steps, if it fits', body: 'Questions answered, and a plan for bringing your books onto D-Profit.' },
];

export default function ContactPage() {
  return (
    <section className="relative bg-paper pb-24 pt-[calc(var(--nav-h)+3rem)]" aria-labelledby="contact-title">
      <div className="rule-grid pointer-events-none absolute inset-0 h-[38rem] [mask-image:linear-gradient(to_bottom,black,transparent)]" aria-hidden="true" />
      <div className="shell relative">
        <Breadcrumbs items={[{ label: 'Request a demo', href: '/contact' }]} />
        <div className="grid gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
          <Reveal className="lg:sticky lg:top-28 lg:self-start">
            <p className="eyebrow">Request a demo</p>
            <h1 id="contact-title" className="mt-5 text-display-lg font-extrabold text-balance">
              See D-Profit on the books you manage.
            </h1>
            <p className="lede mt-6">Tell us a little about your firm and what you’d like to see. Our team will arrange a private demonstration.</p>
            <ol className="mt-10 space-y-6">
              {EXPECT.map((e, i) => (
                <li key={e.title} className="flex gap-4">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-line bg-white text-emerald-deep">
                    <e.icon className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
                  </span>
                  <div>
                    <p className="font-display text-[0.9375rem] font-bold text-navy-900">
                      <span className="num mr-2 text-muted-soft">{String(i + 1).padStart(2, '0')}</span>
                      {e.title}
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-muted">{e.body}</p>
                  </div>
                </li>
              ))}
            </ol>
            <div id="talk" className="mt-10 scroll-mt-28 rounded-[16px] border border-line bg-white p-6">
              <p className="font-display text-base font-bold text-navy-900">Talk to our team</p>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                Prefer a conversation before a demo? Use the form and say so in your message — choose “Complete Platform” if you’re not sure yet. Existing users can{' '}
                <Link href={SIGN_IN_URL} className="font-semibold text-emerald-deep underline underline-offset-2">
                  sign in to D-Profit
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
