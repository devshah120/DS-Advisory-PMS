import type { Metadata } from 'next';
import Link from 'next/link';
import { DEMO_URL } from '@/lib/site/config';
import { siteFont } from '@/lib/site/font';
import { Orbits } from '@/components/site/ui/Orbits';
import { TextLink } from '@/components/site/ui/Button';
import { Wordmark } from '@/components/site/ui/Wordmark';

export const metadata: Metadata = {
  title: 'Log in | Orbit 360',
  description: 'Log in to your Orbit 360 workspace.',
};

/**
 * Sign-in screens, drawn with the website's identity (the `.site` scope). A
 * layout rather than a wrapper component, so the drawing keeps moving when the
 * user goes on to the password reset.
 */
export default function AuthRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`site ${siteFont.variable} flex min-h-dvh flex-col lg:grid lg:grid-cols-[1.15fr_1fr]`}>
      <header className="relative isolate flex flex-col overflow-hidden bg-azure-soft px-5 py-6 sm:px-8 max-lg:h-32 lg:p-12 xl:p-14">
        <Orbits
          meet={135}
          satellites={[
            { orbit: 0, period: 72 },
            { orbit: 2, period: 36, accent: true },
            { orbit: 5, period: 24 },
          ]}
          className="absolute -right-32 -top-52 -z-10 w-[30rem] text-azure/45 lg:-right-[34%] lg:-top-[34%] lg:w-[108%]"
        />
        <Link href="/" aria-label="Orbit 360 home" className="self-start rounded-md">
          <Wordmark />
        </Link>
        <p className="mt-auto hidden text-[clamp(2.75rem,4.6vw,4.75rem)] font-bold leading-[1] tracking-[-0.055em] text-deep-900 lg:block">
          Your wealth.
          <br />
          Connected.
          <br />
          Understood.
          <br />
          In control.
        </p>
      </header>

      <div className="flex flex-1 flex-col bg-white px-5 py-10 sm:px-8 lg:px-14 lg:py-12">
        <main className="rise mx-auto flex w-full max-w-[25rem] flex-1 flex-col lg:justify-center">{children}</main>
        <footer className="mx-auto mt-12 flex w-full max-w-[25rem] flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-line pt-5 text-sm text-muted">
          <span className="flex flex-wrap items-center gap-x-2">
            New here? <TextLink href={DEMO_URL}>Request a demo</TextLink>
          </span>
          <span className="flex gap-4">
            <Link href="/privacy" className="py-2 transition-colors hover:text-deep-900">Privacy</Link>
            <Link href="/terms" className="py-2 transition-colors hover:text-deep-900">Terms</Link>
          </span>
        </footer>
      </div>
    </div>
  );
}
