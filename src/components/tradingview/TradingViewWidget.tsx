'use client';

import { useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';

/** The embeds this app uses, by TradingView's script name. */
export type TradingViewEmbed = 'symbol-info' | 'advanced-chart' | 'financials' | 'symbol-profile' | 'ticker-tape';

/**
 * One official TradingView embed.
 *
 * The embed script finds its container through its own <script> tag's parent
 * when it runs, which is after a network round trip. So each mount builds a
 * self-contained node and cleanup detaches that whole node: a script that
 * lands after the reader has moved on writes into a detached tree instead of
 * into the next symbol's widget, or throwing on a missing parent. The short
 * delay means a mount that is undone at once (Strict Mode, a fast tab change)
 * never requests the script.
 *
 * `config` must be JSON-serialisable: its serialised form is the remount key.
 */
export function TradingViewWidget({
  embed,
  config,
  className,
  height,
  link,
}: {
  embed: TradingViewEmbed;
  config: Record<string, unknown>;
  className?: string;
  height?: number | string;
  /** Attribution target. TradingView's terms require the link to stay visible. */
  link?: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  const serialised = JSON.stringify(config);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let node: HTMLDivElement | null = null;

    const timer = setTimeout(() => {
      node = document.createElement('div');
      node.className = 'tradingview-widget-container';
      node.style.cssText = 'width:100%;height:100%';
      const target = document.createElement('div');
      target.className = 'tradingview-widget-container__widget';
      target.style.cssText = 'width:100%;height:100%';
      const script = document.createElement('script');
      script.type = 'text/javascript';
      script.async = true;
      script.src = `https://s3.tradingview.com/external-embedding/embed-widget-${embed}.js`;
      script.text = serialised;
      node.append(target, script);
      el.appendChild(node);
    }, 30);

    return () => {
      clearTimeout(timer);
      node?.remove();
    };
  }, [embed, serialised]);

  return (
    <div className={className}>
      <div ref={host} className="w-full overflow-hidden" style={{ height }} />
      {link && (
        <p className={cn('mt-1 text-right text-2xs text-ink-tertiary')}>
          <a href={link} target="_blank" rel="noopener nofollow noreferrer" className="hover:text-ink-secondary hover:underline">
            Market data by TradingView
          </a>
        </p>
      )}
    </div>
  );
}
