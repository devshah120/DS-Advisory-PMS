import { linePath, toPoints } from './geometry';

/** Single-series sparkline; direction carried by sign text beside it, not colour alone. */
export function Sparkline({ values, className, positive = true, width = 96, height = 28 }: { values: number[]; className?: string; positive?: boolean; width?: number; height?: number }) {
  const pts = toPoints(values, { w: width, h: height, top: 3, bottom: 3, left: 1, right: 3 });
  const last = pts[pts.length - 1];
  const color = positive ? '#16866A' : '#B4413C';
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className={className} aria-hidden="true" preserveAspectRatio="none">
      <path d={linePath(pts)} fill="none" stroke={color} strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      <circle cx={last[0]} cy={last[1]} r="2" fill={color} />
    </svg>
  );
}
