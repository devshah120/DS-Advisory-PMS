import Link from 'next/link';
import { BRAND, FOOTER, SIGN_IN_URL } from '@/lib/site/config';
import { Wordmark } from '@/components/site/ui/Wordmark';

export function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="bg-navy-950 text-white" aria-labelledby="footer-title">
      <h2 id="footer-title" className="sr-only">Site footer</h2>
      <div className="shell grid gap-12 py-16 lg:grid-cols-[1.3fr_2fr] lg:py-20">
        <div>
          <Wordmark inverted />
          <p className="mt-5 max-w-xs text-sm leading-relaxed text-muted-dark">
            Portfolio intelligence for wealth managers, portfolio managers and family offices across Indian and US markets.
          </p>
          <p className="mt-6 font-display text-sm font-semibold tracking-wide text-white/90">{BRAND.tagline}</p>
        </div>
        <div className="grid grid-cols-2 gap-10 sm:grid-cols-4">
          {FOOTER.map((col) => (
            <div key={col.title}>
              <h3 className="text-2xs font-semibold uppercase tracking-[0.16em] text-white/45">{col.title}</h3>
              <ul className="mt-4 space-y-2.5">
                {col.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="text-sm text-white/75 transition-colors hover:text-white">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <div>
            <h3 className="text-2xs font-semibold uppercase tracking-[0.16em] text-white/45">Clients</h3>
            <ul className="mt-4 space-y-2.5">
              <li>
                <Link href={SIGN_IN_URL} className="text-sm text-white/75 transition-colors hover:text-white">
                  Sign in to D-Profit
                </Link>
              </li>
              <li>
                <Link href="/contact#talk" className="text-sm text-white/75 transition-colors hover:text-white">
                  Talk to our team
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="shell flex flex-col gap-3 py-6 text-xs text-white/50 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} {BRAND.company}. {BRAND.name} is a product of {BRAND.company}.
          </p>
          <p className="max-w-xl sm:text-right">
            Product previews on this site use illustrative sample data. Third-party names are trademarks of their owners and indicate technical integrations, not endorsement.
          </p>
        </div>
      </div>
    </footer>
  );
}
