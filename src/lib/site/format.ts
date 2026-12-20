const inr = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });
const usd = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

/** ₹ in crore with two decimals: 318425000 → "₹31.84 Cr". */
export const crore = (v: number, dp = 2) => `₹${(v / 1e7).toFixed(dp)} Cr`;
/** ₹ in lakh: 4158000 → "₹41.58 L". */
export const lakh = (v: number, dp = 2) => `₹${(v / 1e5).toFixed(dp)} L`;
export const rupees = (v: number) => `₹${inr.format(Math.round(v))}`;
export const dollars = (v: number) => `$${usd.format(Math.round(v))}`;
export const usdM = (v: number, dp = 2) => `$${(v / 1e6).toFixed(dp)}M`;
export const pct = (v: number, dp = 2, sign = true) => `${sign && v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toFixed(dp)}%`;
export const qty = (v: number) => inr.format(v);
