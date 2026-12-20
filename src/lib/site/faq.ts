/**
 * FAQ copy. Every answer describes documented product behaviour; keep it that
 * way — no client counts, certifications or performance claims.
 */
export const FAQ: { q: string; a: string }[] = [
  {
    q: 'What is D-Profit?',
    a: 'D-Profit is a portfolio management system developed by Giriraj Global Consultants. It keeps a transaction ledger for each client, derives holdings from that ledger, values portfolios daily and produces performance analytics, corporate-action processing and client reporting for Indian and US investments.',
  },
  {
    q: 'Who is D-Profit designed for?',
    a: 'Wealth managers, portfolio managers, family offices and investment advisory firms that look after several client portfolios and need consistent records, performance figures and reports across them.',
  },
  {
    q: 'Does D-Profit support Indian and US markets?',
    a: 'Yes. Each client book is scoped to a market: Indian books are accounted in INR and cover NSE and BSE securities and Indian mutual funds, while US books are accounted in USD and cover US-listed securities. Benchmarks are set per market, and the books can be viewed together for a consolidated picture.',
  },
  {
    q: 'Can I manage multiple client portfolios?',
    a: 'Yes. Each client has its own mandate, ledger, holdings, cash and fee schedule. Portfolio managers see the clients they own, and administrators can work across the firm.',
  },
  {
    q: 'Does D-Profit support family portfolio consolidation?',
    a: 'Yes. Client mandates can be grouped into a family or household. The household view merges members’ positions, and household performance is calculated as one money-weighted return over the combined cash flows of every member — not as an average of individual returns.',
  },
  {
    q: 'How is portfolio performance calculated?',
    a: 'Returns are money-weighted, so they reflect the timing and size of contributions and withdrawals. For windows of a year or longer D-Profit reports an annualised XIRR; for shorter windows it reports the period’s money-weighted return without annualising it. Valuation (what the portfolio is worth) is shown separately from return (how well the invested capital has done).',
  },
  {
    q: 'Does D-Profit support XIRR?',
    a: 'Yes. XIRR is calculated from the dated cash flows recorded in the ledger and the portfolio’s valuation at the end of the window. It is available for individual clients and for combined households.',
  },
  {
    q: 'Can I import contract notes and investment statements?',
    a: 'Yes, for supported formats. D-Profit includes contract-note import for supported broker formats, a mutual fund statement importer, and demat holdings reconciliation that compares a holdings file against the ledger and shows the differences to resolve.',
  },
  {
    q: 'Does D-Profit support corporate actions?',
    a: 'Yes. Stock splits, bonus issues, dividends and demergers are detected and booked into the ledger as dated transactions once they pass automated checks such as price confirmation. Demergers carry cost basis across lot by lot, and booked actions keep an audit history.',
  },
  {
    q: 'Can I generate PDF and Excel reports?',
    a: 'Yes. Portfolio statements, performance summaries, fee reports, tax reports and quarterly client review packs export to PDF, and holdings and other tables export to Excel with live formulas for reconciliation.',
  },
  {
    q: 'Does D-Profit integrate with Zerodha?',
    a: 'Yes. A Zerodha Kite connection can be set up for a client account so that trades from the broker are brought into the ledger. Kite sessions require the account holder to sign in each trading day, as set by the broker.',
  },
  {
    q: 'How can I request a product demonstration?',
    a: 'Use the Request a Demo page. Tell us about your firm and the portfolios you manage, and our team will arrange a private walkthrough of the platform.',
  },
];
