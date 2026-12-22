import { ImageResponse } from 'next/og';

export const dynamic = 'force-static';

function ring(petals: number, radius: number, depth: number, turn: number) {
  let d = '';
  const steps = petals * 14;
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const r = radius + depth * Math.cos(a * petals + turn);
    d += `${i ? 'L' : 'M'}${(300 + Math.cos(a) * r).toFixed(1)} ${(300 + Math.sin(a) * r).toFixed(1)}`;
  }
  return `${d}Z`;
}

const LINES = Array.from({ length: 18 }, (_, k) => (k / 18) * Math.PI * 2);
const engraving = (petals: number) => LINES.map((t) => ring(petals, 235, 52, t) + ring(petals, 130, 34, t)).join('');

/** 1200×630 social card, rendered once at build time to /og.png. */
export function GET() {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', background: '#E8F1FC', padding: 72, color: '#12284C', position: 'relative' }}>
        <svg width="720" height="720" viewBox="0 0 600 600" style={{ position: 'absolute', right: -330, top: -170 }}>
          <path d={engraving(16)} fill="none" stroke="#1F5FBF" strokeOpacity="0.55" strokeWidth="0.8" />
        </svg>
        <svg width="600" height="600" viewBox="0 0 600 600" style={{ position: 'absolute', right: -40, top: 20 }}>
          <path d={engraving(12)} fill="none" stroke="#0B7285" strokeOpacity="0.55" strokeWidth="0.9" />
        </svg>
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <svg width="56" height="56" viewBox="0 0 32 32">
            <rect width="32" height="32" rx="4" fill="#12284C" />
            <circle cx="16" cy="16" r="8.5" fill="none" stroke="#FFFFFF" strokeWidth="2.6" strokeLinejoin="round" />
            <path d="M11.5 19.5 15 16l2.2 2.1 4.3-4.6" fill="none" stroke="#A9CCF7" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <div style={{ display: 'flex', fontSize: 30, fontWeight: 800, letterSpacing: 1 }}>ORBIT360</div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', width: 760, fontSize: 84, fontWeight: 800, lineHeight: 1.02, letterSpacing: -3 }}>Know what every portfolio really earned.</div>
          <div style={{ marginTop: 28, fontSize: 28, color: '#52617A' }}>Portfolio management software for Indian and US markets</div>
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
