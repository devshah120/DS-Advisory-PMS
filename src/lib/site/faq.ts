/**
 * FAQ copy for the resources page. Every answer describes what the product
 * does today; keep it that way: no client counts, certifications or
 * performance claims.
 */
export const FAQ: { q: string; a: string }[] = [
  {
    q: 'What does Orbit 360 do?',
    a: 'It keeps a dated record of every transaction in a portfolio and works everything else out from that record: what is held, what it’s worth, how it has done, what tax schedules need, and the reports that explain it.',
  },
  {
    q: 'Who is it for?',
    a: 'Individual investors, family offices, wealth managers, financial advisors, and CA and trusteeship firms. The same record serves all of them; what differs is how many portfolios they look after and who else needs to see them.',
  },
  {
    q: 'Which markets and investments are covered?',
    a: 'Shares and ETFs listed in India and the United States, and Indian mutual funds. Each portfolio is kept in its own currency, and a combined view converts them at the rate shown on screen.',
  },
  {
    q: 'How do my investments get in?',
    a: 'By uploading a file, by connecting a Zerodha account, or by hand. Spreadsheets and CSV files from any broker work once you’ve matched their columns. CAMS and KFintech mutual fund statements and Kotak Neo equity transaction statements are read directly.',
  },
  {
    q: 'Does it connect to my broker automatically?',
    a: 'Only to Zerodha, through Kite Connect. Zerodha asks the account holder to sign in each trading day before the day’s trades can be collected. For every other broker, you upload a file.',
  },
  {
    q: 'How are returns calculated?',
    a: 'They are money-weighted, so they reflect when each amount went in or came out. For a year or longer you see XIRR, as a yearly rate. For anything shorter you see the return for that period, without stretching it to a year.',
  },
  {
    q: 'What happens when a company splits its shares or pays a dividend?',
    a: 'Ordinary dividends and confirmed splits are entered for every portfolio that held the share. Bonuses, demergers, rights issues, buybacks and mergers wait for someone to approve them first.',
  },
  {
    q: 'Can my family or clients log in?',
    a: 'Yes. A read-only login shows a household its own portfolios and nothing else. It can’t be used to change anything.',
  },
  {
    q: 'Does Orbit 360 file tax returns or give investment advice?',
    a: 'No. It prepares capital gains and foreign asset schedules as Excel files for you or your accountant to check and file. It doesn’t recommend investments.',
  },
  {
    q: 'How is my information protected?',
    a: 'Each person sees only the portfolios they’re allowed to see. Two-factor authentication is available, sessions can be ended remotely, broker credentials are encrypted when stored, and changes are written to an audit record.',
  },
];
