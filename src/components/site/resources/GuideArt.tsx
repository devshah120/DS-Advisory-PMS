/** A small drawing of the idea behind each guide, in the site's own shapes. */
const line = { fill: 'none', stroke: '#101B2D', strokeWidth: 2 } as const;
const ART: Record<string, React.ReactNode> = {
  'xirr-explained': (
    <>
      <path d="M20 130V60M110 130V60" stroke="#A3B0C3" strokeWidth="2" strokeDasharray="4 5" />
      <path d="M20 118C70 104 130 84 180 40" {...line} stroke="#356AE6" strokeWidth="4" />
      <path d="M110 118C135 112 158 104 180 92" {...line} stroke="#1BA896" strokeWidth="4" />
      <circle cx="20" cy="118" r="7" fill="#356AE6" /><circle cx="110" cy="118" r="7" fill="#1BA896" />
      <path d="M10 130H190" {...line} />
    </>
  ),
  'why-family-returns-are-not-averages': (
    <>
      {[58, 42, 32, 24].map((r, i) => <circle key={r} cx="100" cy={138 - r} r={r} {...line} fill={i === 3 ? '#356AE6' : 'none'} fillOpacity="0.9" />)}
      <circle cx="100" cy="138" r="7" fill="#23B6A5" />
    </>
  ),
  'splits-bonuses-and-demergers': (
    <>
      <rect x="24" y="30" width="48" height="100" rx="4" fill="#356AE6" />
      <rect x="92" y="80" width="96" height="50" rx="4" fill="#356AE6" fillOpacity="0.35" />
      <path d="M140 80v50" stroke="#fff" strokeWidth="3" />
      <path d="M10 130H194" {...line} />
    </>
  ),
  'checking-a-demat-statement': (
    <>
      {[36, 60, 84, 108].map((y, i) => (
        <g key={y}>
          <rect x="20" y={y} width="66" height="14" rx="4" fill="#356AE6" fillOpacity={i === 2 ? 1 : 0.3} />
          <rect x="114" y={y} width={i === 2 ? 40 : 66} height="14" rx="4" fill={i === 2 ? '#C98A1B' : '#356AE6'} fillOpacity={i === 2 ? 1 : 0.3} />
        </g>
      ))}
      <path d="M100 24v110" {...line} strokeDasharray="4 5" />
    </>
  ),
  'which-shares-did-you-sell': (
    <>
      <rect x="16" y="50" width="70" height="64" rx="6" fill="#356AE6" />
      <rect x="92" y="50" width="36" height="64" rx="6" fill="#C98A1B" />
      <rect x="134" y="50" width="50" height="64" rx="6" {...line} strokeDasharray="4 5" />
      <path d="M16 132H128M120 125l8 7-8 7" {...line} strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
};
export function GuideArt({ slug, className }: { slug: string; className?: string }) {
  return <svg viewBox="0 0 200 160" className={className} aria-hidden="true">{ART[slug]}</svg>;
}
