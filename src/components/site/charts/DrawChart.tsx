import { useId, type CSSProperties } from 'react';
import { cn } from '@/lib/site/cn';
import { areaPath, extent, linePath, toPoints } from './geometry';

/**
 * Portfolio line, area and optional dashed benchmark. Draws itself with CSS,
 * so the finished chart is what the server sends and what reduced motion shows.
 */
export function DrawChart({
  series,
  benchmark,
  width = 640,
  height = 200,
  className,
  label,
  delay = 0,
  color = '#356AE6',
  grid = 3,
  end = true,
}: {
  series: number[];
  benchmark?: number[];
  width?: number;
  height?: number;
  className?: string;
  label: string;
  delay?: number;
  color?: string;
  grid?: number;
  end?: boolean;
}) {
  const id = useId().replace(/:/g, '');
  const domain = extent([...series, ...(benchmark ?? [])], 0.1);
  const box = { w: width, h: height, top: 10, bottom: 6, left: 0, right: 0 };
  const p = toPoints(series, box, domain);
  const b = benchmark ? toPoints(benchmark, box, domain) : null;
  const last = p[p.length - 1];
  return (
    <div className={cn('relative', className)} role="img" aria-label={label}>
      <svg viewBox={`0 0 ${width} ${height}`} className="h-full w-full" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id={`f${id}`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor={color} stopOpacity="0.2" />
            <stop offset="1" stopColor={color} stopOpacity="0" />
          </linearGradient>
          <clipPath id={`c${id}`}>
            <rect className="grow-x" width={width} height={height} style={{ '--delay': `${delay}s`, animationDuration: '1.8s' } as CSSProperties} />
          </clipPath>
        </defs>
        {Array.from({ length: grid }, (_, i) => {
          const y = Math.round((height / (grid + 1)) * (i + 1));
          return <line key={i} x1="0" x2={width} y1={y} y2={y} stroke="#E8EDF4" strokeWidth="1" vectorEffect="non-scaling-stroke" />;
        })}
        <g clipPath={`url(#c${id})`}>
          <path d={areaPath(p, height)} fill={`url(#f${id})`} />
          {b && <path d={linePath(b)} fill="none" stroke="#A3B0C3" strokeWidth="1.5" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />}
          <path d={linePath(p)} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        </g>
      </svg>
      {end && (
        <span
          className="float-in absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white"
          style={{ left: `${(last[0] / width) * 100}%`, top: `${(last[1] / height) * 100}%`, background: color, '--delay': `${delay + 1.2}s` } as CSSProperties}
          aria-hidden="true"
        />
      )}
    </div>
  );
}
