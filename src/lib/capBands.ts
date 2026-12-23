/** One crore, in rupees. */
export const CRORE = 10_000_000;

/** The firm's Indian size bands, in INR crore: small up to 5,000; mid 5,001–50,000; large above. */
const SMALL_CAP_MAX_CR = 5_000;
const MID_CAP_MAX_CR = 50_000;

/** The band a rupee market cap falls in. The holdings exports and the Market Scanner share it, so they always agree. */
export function indiaCapBand(marketCapInr: number): 'Small Cap' | 'Mid Cap' | 'Large Cap' {
  const crore = marketCapInr / CRORE;
  if (crore <= SMALL_CAP_MAX_CR) return 'Small Cap';
  if (crore <= MID_CAP_MAX_CR) return 'Mid Cap';
  return 'Large Cap';
}
