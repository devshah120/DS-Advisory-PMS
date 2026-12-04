'use client';

import { TradingViewWidget } from './TradingViewWidget';

/**
 * TradingView does not license SP:SPX, NASDAQ:NDX or TVC:US10Y to its embeds
 * (each renders as a red "only available on TradingView" mark), so those three
 * use the nearest symbols it does serve: the FOREX.com index CFDs, within a few
 * points of the cash index but also moving out of hours, and the Federal
 * Reserve's daily 10-year yield, a business day behind.
 */
const CONFIG = {
  symbols: [
    { proName: 'FOREXCOM:SPXUSD', title: 'S&P 500' },
    { proName: 'FOREXCOM:NSXUSD', title: 'Nasdaq 100' },
    { proName: 'BSE:SENSEX', title: 'Sensex' },
    { proName: 'FX_IDC:USDINR', title: 'USD/INR' },
    { proName: 'FRED:DGS10', title: 'US 10Y Yield' },
    { proName: 'TVC:GOLD', title: 'Gold' },
  ],
  showSymbolLogo: false,
  isTransparent: true,
  displayMode: 'compact',
  colorTheme: 'light',
  locale: 'en',
};

/** The macro strip above the Watchlist: six benchmarks, nothing else. */
export function MacroTickerTape() {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-white">
      <TradingViewWidget embed="ticker-tape" config={CONFIG} height={84} />
    </div>
  );
}
