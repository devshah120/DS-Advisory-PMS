import { ImageResponse } from 'next/og';

export const dynamic = 'force-static';

/** 1200×630 social card, rendered once at build time to /og.png. */
export function GET() {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', background: '#101B2D', padding: 72, color: '#fff' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <svg width="56" height="56" viewBox="0 0 32 32">
            <rect width="32" height="32" rx="7" fill="#FFFFFF" />
            <path d="M9 8h6.6c5.2 0 8.4 3.2 8.4 8s-3.2 8-8.4 8H9V8Z" fill="none" stroke="#101B2D" strokeWidth="2.6" strokeLinejoin="round" />
            <path d="M11.5 19.5 15 16l2.2 2.1 4.3-4.6" fill="none" stroke="#16866A" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <div style={{ display: 'flex', fontSize: 30, fontWeight: 800, letterSpacing: 6 }}>D — PROFIT</div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ fontSize: 76, fontWeight: 800, lineHeight: 1.04, letterSpacing: -2 }}>Every Portfolio.</div>
          <div style={{ fontSize: 76, fontWeight: 800, lineHeight: 1.04, letterSpacing: -2, color: '#3CC39D' }}>One Clear Perspective.</div>
          <div style={{ marginTop: 28, fontSize: 28, color: '#A9B4C2' }}>Portfolio management software for Indian and US markets</div>
        </div>
        <svg width="1056" height="80" viewBox="0 0 1056 80">
          <path d="M0 70 120 62 220 66 330 48 430 52 540 34 650 40 760 24 870 28 1056 6" fill="none" stroke="#3CC39D" strokeWidth="3" />
        </svg>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
