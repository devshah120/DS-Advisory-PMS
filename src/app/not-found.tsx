import type { Metadata } from 'next';
import { Archivo } from 'next/font/google';
import { Nav } from '@/components/site/layout/Nav';
import { Footer } from '@/components/site/layout/Footer';
import { MotionRoot } from '@/components/site/layout/MotionRoot';
import { ButtonLink } from '@/components/site/ui/Button';

const archivo = Archivo({ subsets: ['latin', 'latin-ext'], axes: ['wdth'], variable: '--font-archivo', display: 'swap' });

export const metadata: Metadata = { title: 'Page not found | Orbit360', robots: { index: false } };

export default function NotFound() {
  return (
    <div className={`site ${archivo.variable} min-h-screen`}>
      <MotionRoot>
        <Nav />
        <main id="main" className="flex min-h-[72vh] items-center pt-[var(--nav-h)]">
          <div className="shell max-w-3xl">
            <h1 className="mt-5 text-display-lg font-semibold">This page isn’t in the ledger.</h1>
            <p className="lede mt-5">The address may have changed. Start from the homepage, sign in to Orbit360, or request a demo.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="/" arrow>
                Back to home
              </ButtonLink>
              <ButtonLink href="/contact" variant="secondary">
                Request a demo
              </ButtonLink>
            </div>
          </div>
        </main>
        <Footer />
      </MotionRoot>
    </div>
  );
}
