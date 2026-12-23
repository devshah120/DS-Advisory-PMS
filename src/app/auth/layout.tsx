import type { Metadata } from 'next';
import Link from 'next/link';
import { archivo } from '@/lib/site/font';
import { Rosette } from '@/components/site/ui/Rosette';
import { TextLink } from '@/components/site/ui/Button';
import { Wordmark } from '@/components/site/ui/Wordmark';

export const metadata: Metadata = {
  title: 'Sign in | Orbit360',
  description: 'Sign in to your Orbit360 workspace.',
};

/**
 * Sign-in screens, drawn with the website's identity (the `.site` scope): the
 * two currency engravings on pale blue, and the form on white. A layout rather
 * than a wrapper component, so the engraving is not redrawn when the form
 * hydrates or the user moves to the password reset.
 */
export default function AuthRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`site ${archivo.variable} flex min-h-dvh flex-col lg:grid lg:grid-cols-[1.15fr_1fr]`}>
      <div className="relative flex flex-col overflow-hidden bg-mist px-5 py-6 sm:px-8 max-lg:h-36 lg:p-12 xl:p-14">
        <Rosette
          seal="dollar"
          className="absolute -right-56 -top-40 w-[34rem] text-azure/50 lg:-right-[52%] lg:-top-[8%] lg:w-[112%]"
        />
        <Rosette
          seal="rupee"
          className="absolute -right-24 -top-24 w-[24rem] text-aqua/50 lg:left-[16%] lg:right-auto lg:top-[2%] lg:w-[80%] lg:[mask-image:linear-gradient(to_bottom,black_55%,transparent_88%)]"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-mist from-20% to-transparent to-60% lg:bg-gradient-to-t lg:from-mist lg:from-25% lg:to-transparent lg:to-60%" aria-hidden="true" />
        {/* Keeps the engraving clear of the wordmark. */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,theme(colors.mist)_11.5rem,transparent_16rem)] lg:bg-[radial-gradient(circle_at_top_left,theme(colors.mist)_15rem,transparent_27rem)]" aria-hidden="true" />

        <Link href="/" aria-label="Orbit360 home" className="relative self-start rounded-md">
          <Wordmark />
        </Link>
        <div className="relative mt-auto hidden lg:block">
          <p className="max-w-[13ch] font-display text-[clamp(2.75rem,4.6vw,4.75rem)] font-semibold leading-[0.98] tracking-[-0.035em] text-deep-900">
            Know what every portfolio really earned.
          </p>
          <p className="mt-6 max-w-[30rem] text-lg leading-[1.6] text-copy/90">
            Your Indian and US client books, on one dated ledger.
          </p>
        </div>
      </div>

      <div className="flex flex-1 flex-col bg-white px-5 py-10 sm:px-8 lg:px-14 lg:py-12">
        <main className="rise mx-auto flex w-full max-w-[25rem] flex-1 flex-col lg:justify-center">{children}</main>
        <footer className="mx-auto mt-12 flex w-full max-w-[25rem] flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-line pt-5 text-sm text-muted">
          <span className="flex flex-wrap items-center gap-x-2">
            New to Orbit360? <TextLink href="/contact">Request a demo</TextLink>
          </span>
          <span className="flex gap-4">
            <Link href="/privacy" className="transition-colors hover:text-deep-900">Privacy</Link>
            <Link href="/terms" className="transition-colors hover:text-deep-900">Terms</Link>
          </span>
        </footer>
      </div>
    </div>
  );
}
