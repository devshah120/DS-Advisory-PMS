import type { Metadata } from 'next';
import { Manrope } from 'next/font/google';
import { Nav } from '@/components/site/layout/Nav';
import { Footer } from '@/components/site/layout/Footer';
import { MotionRoot } from '@/components/site/layout/MotionRoot';
import { DEMO_URL } from '@/lib/site/config';
import { ButtonLink } from '@/components/site/ui/Button';

// Declared here, not imported from lib/site/font: the build leaves the shared
// font's stylesheet out of the root 404 page.
const notFoundFont = Manrope({ subsets: ['latin', 'latin-ext'], variable: '--font-manrope', display: 'swap' });

export const metadata: Metadata = { title: 'Page not found | Orbit 360', robots: { index: false } };

export default function NotFound() {
  return (
    <div className={`site ${notFoundFont.variable} min-h-screen`}>
      <MotionRoot>
        <Nav />
        <main id="main" className="flex min-h-[72vh] items-center pt-[var(--nav-h)]">
          <div className="shell max-w-3xl">
            <h1 className="text-display-lg font-bold text-balance">This page isn’t in the ledger.</h1>
            <p className="lede mt-5">The address may have changed. Start from the homepage, log in to Orbit 360, or request a demo.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="/" arrow>
                Back to Home
              </ButtonLink>
              <ButtonLink href={DEMO_URL} variant="secondary">
                Request a Demo
              </ButtonLink>
            </div>
          </div>
        </main>
        <Footer />
      </MotionRoot>
    </div>
  );
}
