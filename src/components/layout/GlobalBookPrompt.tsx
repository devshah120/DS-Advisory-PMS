'use client';

import Link from 'next/link';
import { Globe2 } from 'lucide-react';
import { Button, Card } from '@/components/ui';
import { FlagIcon } from '@/components/ui/FlagIcon';
import { MARKET_META } from '@/lib/market-scope';
import { useMarket } from './MarketContext';

/**
 * Shown in place of a book-only page while the Global Consolidated view is on.
 *
 * The page would otherwise load one book and present it under a "Global"
 * header, or, through the API's US fallback, show the US book to someone who
 * asked for both. Saying so and offering the two books is the honest answer.
 */
export function GlobalBookPrompt() {
  const { allowedMarkets, setMarket, baseCurrency } = useMarket();

  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <Card className="w-full max-w-lg text-center">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-brand-soft">
          <Globe2 className="h-5 w-5 text-brand" />
        </div>
        <h2 className="mt-4 text-[17px] font-semibold text-ink">This page works one book at a time</h2>
        <p className="mt-2 text-[13px] leading-relaxed text-ink-secondary">
          You are in the Global Consolidated view (base {baseCurrency}). Dashboard, Holdings and
          Performance consolidate both books; this page shows a single book. Choose one to continue.
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          {allowedMarkets.map((code) => (
            <Button key={code} variant="outline" size="md" onClick={() => setMarket(code)}>
              <span className="flex items-center gap-2">
                <FlagIcon market={code} />
                {MARKET_META[code].label} ({MARKET_META[code].currency})
              </span>
            </Button>
          ))}
        </div>
        <p className="mt-4 text-[12px] text-ink-tertiary">
          Or stay in Global and open the{' '}
          <Link href="/dashboard" className="font-medium text-brand hover:underline">
            Dashboard
          </Link>
          ,{' '}
          <Link href="/holdings" className="font-medium text-brand hover:underline">
            Holdings
          </Link>{' '}
          or{' '}
          <Link href="/performance" className="font-medium text-brand hover:underline">
            Performance
          </Link>
          .
        </p>
      </Card>
    </div>
  );
}
