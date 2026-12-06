import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { holdingCode, holdingName } from '@/lib/asset-class';

/**
 * A holding as every table shows it: the company or scheme name in bold, the
 * ticker (or a fund's ISIN) small beneath it. "Senores Pharmaceuticals Ltd."
 * over "SENORES", never "SENORES.NS" as the headline.
 *
 * `detail` adds to the small line ("· 3 accounts"); `prefix` sits before the
 * name on the first line (a sleeve pill); `suffix` after it (a "sold" tag).
 * With no known name the ticker is the headline and is not repeated.
 */
export function HoldingLabel({
  symbol,
  name,
  detail,
  prefix,
  suffix,
  maxWidth = 280,
  className,
  nameClassName,
}: {
  symbol: string;
  name?: string | null;
  detail?: ReactNode;
  prefix?: ReactNode;
  suffix?: ReactNode;
  maxWidth?: number;
  className?: string;
  nameClassName?: string;
}) {
  const title = holdingName(symbol, name);
  const code = holdingCode(symbol);
  const showCode = code !== title;
  return (
    <div className={cn('min-w-0', className)} style={{ maxWidth }}>
      <p className={cn('flex items-center gap-1.5 font-semibold text-ink', nameClassName)}>
        {prefix}
        <span className="truncate" title={name ? `${title} (${symbol})` : symbol}>
          {title}
        </span>
        {suffix}
      </p>
      {(showCode || detail) && (
        <p className="truncate text-2xs font-normal text-ink-tertiary">
          {showCode && <span className="tracking-wide">{code}</span>}
          {showCode && detail ? ' · ' : null}
          {detail}
        </p>
      )}
    </div>
  );
}
