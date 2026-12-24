import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { pageMetadata } from '@/lib/site/seo';
import { CONTACT_DETAILS, DEMO_URL, SIGN_IN_URL } from '@/lib/site/config';
import { Breadcrumbs } from '@/components/site/ui/PageHero';
import { Reveal } from '@/components/site/ui/Motion';
import { LeadForm } from '@/components/site/forms/LeadForm';

export const metadata = pageMetadata({
  title: 'Contact',
  path: '/contact',
  description: 'Get in touch with Orbit 360 about pricing, the product, moving from another system, or privacy and security.',
});

const DOORS = [
  { href: DEMO_URL, t: 'I’d like to see it working', b: 'Request a personal demo', cls: 'bg-azure text-white hover:bg-azure-deep' },
  { href: '/pricing', t: 'I want to know what it costs', b: 'See what a quote depends on', cls: 'bg-aqua-soft text-deep-900 hover:bg-[#CDEDE8]' },
  { href: SIGN_IN_URL, t: 'I already use Orbit\u00a0360', b: 'Log in to your workspace', cls: 'bg-deep-900 text-white hover:bg-deep-700' },
];

export default function ContactPage() {
  const { email, phone, address } = CONTACT_DETAILS;
  const direct = [
    email && { k: 'Email', v: email, href: `mailto:${email}` },
    phone && { k: 'Phone', v: phone, href: `tel:${phone.replace(/[^\d+]/g, '')}` },
    address && { k: 'Office', v: address },
  ].filter(Boolean) as { k: string; v: string; href?: string }[];
  return (
    <>
      <header className="bg-white pt-[calc(var(--nav-h)+2rem)]">
        <div className="shell">
          <Breadcrumbs items={[{ label: 'Contact', href: '/contact' }]} />
          <h1 className="rise mt-10 text-[clamp(3rem,9vw,8.5rem)] font-bold leading-[0.95] tracking-[-0.06em] lg:mt-16">Talk to us</h1>
          <nav aria-label="Common reasons to get in touch" className="on-dark rise mt-12 grid gap-2 pb-16 md:grid-cols-3 lg:mt-16 lg:pb-24" style={{ animationDelay: '90ms' }}>
            {DOORS.map((d) => (
              <Link key={d.href} href={d.href} className={`group flex min-h-[11rem] flex-col justify-between gap-8 rounded-3xl p-7 transition-colors duration-200 lg:min-h-[15rem] lg:p-9 ${d.cls}`}>
                <span className="flex items-start justify-between gap-4">
                  <span className="max-w-[14ch] text-2xl font-bold leading-[1.15] tracking-[-0.04em] lg:text-[1.875rem]">{d.t}</span>
                  <ArrowUpRight className="h-7 w-7 shrink-0 transition-transform duration-200 group-hover:-translate-y-1 group-hover:translate-x-1" aria-hidden="true" />
                </span>
                <span>{d.b}</span>
              </Link>
            ))}
          </nav>
        </div>
      </header>
      <section aria-labelledby="write-title" className="bg-sand py-20 sm:py-28">
        <div className="shell grid gap-12 lg:grid-cols-[1fr_1.4fr] lg:gap-20">
          <Reveal className="lg:sticky lg:top-32 lg:self-start">
            <h2 id="write-title" className="text-display-lg font-bold text-balance">Anything else, write it here</h2>
            <p className="mt-5 max-w-measure text-lg leading-[1.65] text-copy">Please leave out client names, account numbers and holdings. We won’t need them to answer you.</p>
            {direct.length > 0 && (
              <dl className="mt-10 border-b border-deep-900/20">
                {direct.map((d) => (
                  <div key={d.k} className="border-t border-deep-900/20 py-5">
                    <dt className="text-sm text-muted">{d.k}</dt>
                    <dd className="mt-1 whitespace-pre-line text-lg font-bold tracking-[-0.02em] text-deep-900">{d.href ? <a href={d.href} className="hover:text-azure-deep">{d.v}</a> : d.v}</dd>
                  </div>
                ))}
              </dl>
            )}
          </Reveal>
          <LeadForm kind="contact" />
        </div>
      </section>
    </>
  );
}
