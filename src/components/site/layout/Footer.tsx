import Link from 'next/link';
import { BRAND, CONTACT_DETAILS, FOOTER, SOCIAL } from '@/lib/site/config';
import { Wordmark } from '@/components/site/ui/Wordmark';

export function Footer() {
  const social = SOCIAL.filter((s) => s.href);
  const { email, phone, address } = CONTACT_DETAILS;
  return (
    <footer className="on-dark bg-deep-900 text-muted-dark">
      <div className="shell pb-10 pt-16 lg:pt-20">
        <div className="grid gap-12 lg:grid-cols-[1.35fr_3fr] lg:gap-16">
          <div>
            <Link href="/" aria-label="Orbit 360 home" className="inline-block rounded-md">
              <Wordmark inverted />
            </Link>
            <p className="mt-6 max-w-[17rem] text-lg font-semibold leading-snug tracking-[-0.02em] text-white">{BRAND.tagline}</p>
            {(email || phone || address) && (
              <address className="mt-6 space-y-1.5 text-sm not-italic">
                {email && <a className="block hover:text-white" href={`mailto:${email}`}>{email}</a>}
                {phone && <a className="block hover:text-white" href={`tel:${phone.replace(/\s/g, '')}`}>{phone}</a>}
                {address && <span className="block">{address}</span>}
              </address>
            )}
            {social.length > 0 && (
              <ul className="mt-6 flex gap-5 text-sm font-semibold">
                {social.map((s) => (
                  <li key={s.label}>
                    <a href={s.href} rel="noreferrer" target="_blank" className="transition-colors hover:text-white">
                      {s.label}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <nav aria-label="Footer" className="grid grid-cols-2 gap-x-8 gap-y-10 md:grid-cols-4">
            {FOOTER.map((col) => (
              <div key={col.title}>
                <h2 className="text-[0.9375rem] font-bold tracking-[-0.01em] !text-white">{col.title}</h2>
                <ul className="mt-3">
                  {col.links.map((l) => (
                    <li key={l.href}>
                      <Link href={l.href} className="inline-flex min-h-9 items-center text-[0.9375rem] leading-snug transition-colors hover:text-white">
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>
        <div className="mt-16 flex flex-col gap-4 border-t border-white/[0.12] pt-7 text-[0.8125rem] leading-relaxed sm:flex-row sm:justify-between sm:gap-12">
          <p className="shrink-0">© {new Date().getFullYear()} {BRAND.company}</p>
          <p className="max-w-3xl sm:text-right">
            Product previews show illustrative sample data, not client results. Orbit 360 is portfolio software and does not give investment or tax advice. Third-party names are trademarks of their owners and indicate a technical integration, not an endorsement.
          </p>
        </div>
      </div>
    </footer>
  );
}
