import Link from 'next/link';
import { BRAND, FOOTER, SIGN_IN_URL } from '@/lib/site/config';
import { Wordmark } from '@/components/site/ui/Wordmark';

export function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="bg-white" aria-labelledby="footer-title">
      <h2 id="footer-title" className="sr-only">Site footer</h2>
      <div className="shell grid gap-12 py-16 lg:grid-cols-[1.3fr_2fr] lg:py-20">
        <div>
          <Wordmark />
          <p className="mt-5 max-w-xs text-sm leading-relaxed text-muted">
            Portfolio management software for wealth managers, portfolio managers and family offices across Indian and US markets.
          </p>
          <p className="mt-6 font-display text-sm font-semibold tracking-wide text-deep-900">{BRAND.tagline}</p>
        </div>
        <div className="grid grid-cols-2 gap-10 sm:grid-cols-4">
          {FOOTER.map((col) => (
            <div key={col.title}>
              <h3 className="text-sm font-semibold text-deep-900">{col.title}</h3>
              <ul className="mt-4 space-y-2.5">
                {col.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="text-sm text-muted transition-colors hover:text-azure">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <div>
            <h3 className="text-sm font-semibold text-deep-900">Clients</h3>
            <ul className="mt-4 space-y-2.5">
              <li>
                <Link href={SIGN_IN_URL} className="text-sm text-muted transition-colors hover:text-azure">
                  Sign in to Orbit360
                </Link>
              </li>
              <li>
                <Link href="/contact#talk" className="text-sm text-muted transition-colors hover:text-azure">
                  Talk to our team
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </div>
      <div className="border-t border-line">
        <div className="shell flex flex-col gap-3 py-6 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} {BRAND.company}
          </p>
          <p className="max-w-xl sm:text-right">
            Product previews on this site use illustrative sample data. Third-party names are trademarks of their owners and indicate technical integrations, not endorsement.
          </p>
        </div>
      </div>
    </footer>
  );
}
