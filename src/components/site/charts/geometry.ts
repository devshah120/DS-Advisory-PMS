export type Box = { w: number; h: number; top?: number; right?: number; bottom?: number; left?: number };

export function extent(values: number[], padRatio = 0.08): [number, number] {
  let min = Infinity;
  let max = -Infinity;
  for (const v of values) {
    if (v < min) min = v;
    if (v > max) max = v;
  }
  const pad = (max - min || 1) * padRatio;
  return [min - pad, max + pad];
}

/** Map values onto an SVG polyline path inside the box. */
export function toPoints(values: number[], box: Box, domain?: [number, number]) {
  const { w, h, top = 0, right = 0, bottom = 0, left = 0 } = box;
  const [min, max] = domain ?? extent(values);
  const iw = w - left - right;
  const ih = h - top - bottom;
  const n = Math.max(values.length - 1, 1);
  // Rounded so the server and browser agree on every digit.
  const r1 = (v: number) => Math.round(v * 10) / 10;
  return values.map((v, i) => [r1(left + (i / n) * iw), r1(top + ih - ((v - min) / (max - min || 1)) * ih)] as const);
}

export function linePath(pts: readonly (readonly [number, number])[]) {
  return pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('');
}

export function areaPath(pts: readonly (readonly [number, number])[], baseY: number) {
  if (!pts.length) return '';
  return `${linePath(pts)}L${pts[pts.length - 1][0].toFixed(1)} ${baseY}L${pts[0][0].toFixed(1)} ${baseY}Z`;
}

/** "Nice" tick values for an axis. */
export function ticks([min, max]: [number, number], count = 4) {
  const span = max - min;
  const raw = span / count;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => span / s <= count) ?? raw;
  const out: number[] = [];
  for (let v = Math.ceil(min / step) * step; v <= max; v += step) out.push(Number(v.toFixed(6)));
  return out;
}
