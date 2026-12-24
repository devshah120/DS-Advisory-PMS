/**
 * Illustrative sample data for product previews. Nothing here is client data
 * or a real track record: every preview that uses it is labelled as a sample.
 *
 * Series are generated from a fixed seed so the server render and the browser
 * render produce identical numbers (no hydration mismatch, no flicker).
 */

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gaussian(rand: () => number) {
  const u = Math.max(rand(), 1e-12);
  const v = rand();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

export type Point = { t: number; p: number; b: number };

export const SERIES_START = Date.UTC(2021, 6, 1);
export const SERIES_END = Date.UTC(2026, 11, 18);

/** Business-day series, portfolio (p) and benchmark (b), both indexed to 100. */
function buildSeries(): Point[] {
  const rand = mulberry32(1017);
  const out: Point[] = [];
  let p = 100;
  let b = 100;
  const day = 86400000;
  const muP = 0.118 / 252;
  const muB = 0.098 / 252;
  const sP = 0.135 / Math.sqrt(252);
  const sB = 0.148 / Math.sqrt(252);
  const rho = 0.86;
  for (let t = SERIES_START; t <= SERIES_END; t += day) {
    const dow = new Date(t).getUTCDay();
    if (dow === 0 || dow === 6) continue;
    if (out.length) {
      const z1 = gaussian(rand);
      const z2 = rho * z1 + Math.sqrt(1 - rho * rho) * gaussian(rand);
      b *= Math.exp(muB - (sB * sB) / 2 + sB * z1);
      p *= Math.exp(muP - (sP * sP) / 2 + sP * z2);
    }
    out.push({ t, p, b });
  }
  return out;
}

export const SERIES: Point[] = buildSeries();

export const RANGES = ['1M', '3M', '6M', '1Y', '3Y', 'ALL'] as const;
export type Range = (typeof RANGES)[number];

const MONTHS: Record<Exclude<Range, 'ALL'>, number> = { '1M': 1, '3M': 3, '6M': 6, '1Y': 12, '3Y': 36 };

/** Slice for a range, rebased to 100 at the window's opening close, thinned for drawing. */
export function seriesFor(range: Range, maxPoints = 160): Point[] {
  let slice = SERIES;
  if (range !== 'ALL') {
    const end = new Date(SERIES_END);
    const start = Date.UTC(end.getUTCFullYear(), end.getUTCMonth() - MONTHS[range], end.getUTCDate());
    // Windows open on the prior close, so the first point is the last close before the start date.
    const firstIdx = Math.max(0, SERIES.findIndex((d) => d.t >= start) - 1);
    slice = SERIES.slice(firstIdx);
  }
  const p0 = slice[0].p;
  const b0 = slice[0].b;
  const step = Math.max(1, Math.ceil(slice.length / maxPoints));
  const thinned = slice.filter((_, i) => i % step === 0 || i === slice.length - 1);
  return thinned.map((d) => ({ t: d.t, p: (d.p / p0) * 100, b: (d.b / b0) * 100 }));
}

/** Years spanned by a series. */
export function yearsSpanned(points: Point[]) {
  return (points[points.length - 1].t - points[0].t) / (365.25 * 86400000);
}

/**
 * Headline returns for a window. With no external flows in the sample, the
 * money-weighted return equals the simple period return. Following Orbit 360's
 * reporting basis, windows under a year are reported as period returns and
 * windows of a year or more are annualised.
 */
export function windowStats(points: Point[]) {
  const first = points[0];
  const last = points[points.length - 1];
  const years = yearsSpanned(points);
  const annualise = years >= 0.999;
  // Points are rebased to 100 at the window's opening close.
  const r = (end: number, start: number) =>
    annualise ? (Math.pow(end / start, 1 / years) - 1) * 100 : (end / start - 1) * 100;
  const port = r(last.p, first.p);
  const bench = r(last.b, first.b);
  return { port, bench, excess: port - bench, annualise, years };
}

/** Small deterministic sparkline, for tiles and tables. */
export function sparkline(seed: number, n = 28, drift = 0.004, vol = 0.018) {
  const rand = mulberry32(seed);
  let v = 100;
  return Array.from({ length: n }, () => (v *= Math.exp(drift + vol * gaussian(rand))));
}

/** Hero dashboard figures (sample). */
export const SAMPLE_BOOK = {
  fx: 88.4,
  india: { value: 318_425_000, invested: 258_130_000, xirr: 17.2 },
  us: { value: 1_918_400, invested: 1_571_200, xirr: 14.6 },
};
export const consolidated = () => {
  const usInr = SAMPLE_BOOK.us.value * SAMPLE_BOOK.fx;
  const usInv = SAMPLE_BOOK.us.invested * SAMPLE_BOOK.fx;
  const value = SAMPLE_BOOK.india.value + usInr;
  const invested = SAMPLE_BOOK.india.invested + usInv;
  return { value, invested, gain: value - invested, gainPct: ((value - invested) / invested) * 100, usInr };
};
