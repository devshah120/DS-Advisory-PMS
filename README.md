# Orbit360 — Frontend

**Orbit360** is a portfolio management system. Advisors use it to run client mandates across an **Indian book (INR)** and a **US book (USD)**. It covers holdings, transactions, performance, reports, research and broker sync.

This repo holds two things: the public marketing website (served at `/`) and the signed-in web app (`/dashboard` and the other app routes). The app talks to the NestJS API in [DS-Advisory-PMS-API](https://github.com/devshah120/DS-Advisory-PMS-API), which owns the database, pricing, corporate actions and scheduled jobs.

```
Browser ──► Next.js app (this repo, :3000) ──► NestJS API (/api, :5000) ──► MongoDB (Prisma)
                                                    │
                                                    └─► Yahoo, AMFI, NSE/BSE, OpenFIGI, Zerodha Kite…
```

## Tech stack

- **Next.js 15** (App Router) and **React 19**, written in TypeScript
- **Tailwind CSS** for styling, **lucide-react** for icons, **framer-motion** for animation
- **TanStack Query and Table**, plus **zustand** for state and data
- **Recharts**, **lightweight-charts** and TradingView embeds for charts
- **ExcelJS** for workbook exports, **jsPDF** with **jspdf-autotable** for PDF reports

## Getting started

Prerequisites: **Node 20**, and the API running locally (see the API README).

```bash
npm install
```

Create `.env.local`:

```bash
# The NestJS API. Everything is served under /api.
NEXT_PUBLIC_API_URL=http://localhost:5000/api
# Mock mode is ON by default. It must be the literal string "false" to use the real API.
NEXT_PUBLIC_USE_MOCK=false
```

```bash
npm run dev          # http://localhost:3000
```

`/` is the marketing site. Sign in at `/auth/login`, or go straight to `/dashboard` once you're signed in.

Without `.env.local` the app runs on the in-memory fixtures in `src/lib/mockData.ts`. You'll see three invented clients, and the market selector will appear to do nothing.

> **Be careful which database the API points at.** If your local API `.env` points at the shared Atlas cluster, every edit you make in the UI (trades, security master changes, deletes) is a production write. Browsing pages and downloading exports is read-only.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Development server with hot reload |
| `npm run build` / `npm start` | Production build and serve |
| `npm run type-check` | `tsc --noEmit`, the main correctness gate |
ESLint isn't configured yet, so `npm run lint` starts an interactive setup. Jest and Playwright are installed (`npm test`, `npm run test:e2e`), but no tests have been written yet.

## Features

| Area | Route | Notes |
|---|---|---|
| Dashboard | `/dashboard` | Book-wide value, movers, sector exposure (ETFs looked through), top holdings |
| Holdings & Allocations | `/holdings` | By symbol, client, sector or position. Client and family drill-downs, lot history, as-of-date statements, xlsx export |
| Clients | `/clients` | Mandates, families (households), cash, fee schedules |
| Transactions | `/transactions` | The ledger. Positions are derived from it |
| Performance | `/performance` | Money-weighted (XIRR) returns, period matrix, attribution, benchmarks |
| Reports | `/reports` | Holdings Statement (xlsx), Risk & Exposure (PDF), Client Review Pack (PDF with AI commentary), tax reports |
| Reconcile Holdings | `/reconciliation` | Diff a broker or demat file against the ledger replay |
| Broker API Sync | `/zerodha` | Zerodha Kite login and trade import (Indian book) |
| Event Center | `/events` | Corporate actions: splits, bonuses, dividends, demergers |
| Watchlist, News, Market Scanner | various | Research tools for both books |
| Portfolio Managers, Subscription | `/users`, `/subscription` | Super Admin only: users, impersonation, seats, Razorpay |

**Roles:** `super_admin`, `admin`, `portfolio_manager`, `research_analyst` and `viewer` (a client portal login, which sees only its own book). A manager sees only the clients they own.

## Project layout

```
src/
  app/(app)/<route>/page.tsx   One folder per screen
  app/(site)/                  Marketing website (home, platform, solutions, pricing, resources, forms, legal)
  components/
    site/                      Marketing site only: layout, sections, previews, charts, interactive examples, forms
    ui/                        Shared primitives (Card, DataTable, Drawer, HoldingLabel…)
    layout/                    App shell plus context: Session, Market (book), Asset Scope, Page header
    holdings/ reports/ …       Feature components
  lib/
    site/                      Marketing site config, SEO helpers, form rules, FAQ, glossary and sample data
    *.api.ts                   One typed client per API area (axios via lib/api.ts)
    allocation.ts              Asset classes and two-tier allocation weights
    asset-class.ts             Equity vs mutual fund vehicle, display names
    holdingsExport.ts          Holdings statement workbook (formula-driven)
    riskReportPdf.ts           Risk & Exposure report and the shared analyseRisk()
    pdfChrome.ts, excelFont.ts House style for PDFs and workbooks
  types/index.ts               Shared domain types
public/fonts/                  Perpetua, embedded in every PDF
```

## Marketing website

The public site lives in `src/app/(site)` and `src/components/site`. It ships in the same static export as the app.

| Route | Page |
|---|---|
| `/` | Home, fourteen sections |
| `/platform` and `/platform/*` | Features index, Portfolio management, Investment tracking, Portfolio analytics, Tax and capital gains, Reporting, Corporate actions, Market intelligence |
| `/integrations` | Data sources and file formats |
| `/solutions/*` | Individual investors, Family offices, Wealth managers, Financial advisors, CA and trusteeship firms |
| `/pricing` | Pricing by request: no prices are published |
| `/resources`, `/resources/[slug]` | Guides, glossary and FAQ |
| `/request-a-demo`, `/contact` | The two forms |
| `/about`, `/careers` | Company |
| `/privacy`, `/terms`, `/disclaimer` | Legal pages (draft: see below) |

Generated with the pages: `sitemap.xml`, `robots.txt`, `og.png` (social preview image) and `icon.svg`.

**Environment** (both are read at build time):

```bash
# Public origin of the site, used for canonical URLs, Open Graph tags, sitemap.xml and robots.txt.
NEXT_PUBLIC_SITE_URL=https://www.example.com
# Where the demo and contact forms POST. Leave unset and both forms say they can't send, before anyone fills them in.
NEXT_PUBLIC_DEMO_REQUEST_ENDPOINT=https://api.example.com/api/demo-requests
```

Without `NEXT_PUBLIC_SITE_URL`, canonical and Open Graph URLs point at `http://localhost:3000`. Set it before any public deploy.

**Form contract.** No backend endpoint exists yet. Both forms POST JSON to the same address with `Content-Type: application/json`. A demo request looks like this:

```json
{
  "kind": "demo",
  "organizationType": "Wealth management firm",
  "fullName": "Aarti Sharma",
  "businessEmail": "aarti@example.com",
  "company": "Example Advisors",
  "designation": "Partner",
  "phone": "+91 98200 12345",
  "portfolioSize": "₹50 crore to ₹500 crore",
  "message": "",
  "consent": true,
  "source": "orbit360-website",
  "page": "/request-a-demo",
  "submittedAt": "2026-12-25T10:00:00.000Z"
}
```

A contact message has `"kind": "contact"` and sends `topic`, `fullName`, `businessEmail`, `company`, `message` and `consent`, with the same last three fields. The allowed values, required fields and limits are in `src/lib/site/lead.ts`. `company` and `designation` may be empty for an individual investor, and `portfolioSize` is always optional.

The visitor sees success only on a 2xx response. A 429 shows a "too many requests" message; any other status, a network failure, or no reply within 15 seconds shows an error, and the visitor's entries stay in the form. The endpoint must allow CORS from the site's origin.

Spam protection on the client: a hidden honeypot field, which is never sent, and a minimum fill time of 2.5 seconds. Add rate limiting and validation on the server as well.

**Content rules for the site.**
- Every product preview uses invented data and says so in its caption. The sample household in `src/lib/site/demo-book.ts` is shared by every page, and `site.spec.ts` checks that its totals and returns agree.
- No testimonials, customer logos, client counts, AUM, awards, certifications or regulatory claims.
- A capability statement must match what the code does (for example, corporate-action rollback exists for demergers only).
- Third-party names are listed as technical integrations, with a trademark disclaimer.

**Before launch:**
- Have the privacy policy, terms and disclaimer reviewed by a lawyer, and add the registered company details (legal name, address, CIN/GST). These are deliberately left out rather than invented.
- Set both environment variables.
- Connect the form endpoint.
- Fill in `SOCIAL` and `CONTACT_DETAILS` in `src/lib/site/config.ts`, and the verified figures and testimonials in `src/lib/site/proof.ts`. Each stays off the site until it has a value.

## Conventions

- **Allocation has two tiers.** Asset classes (Equity, Fixed Income / Debt, Commodities, Cash) are weighted against the whole portfolio, cash included. Each position is weighted against its own asset class ("% of Sleeve"). Sector and Market Cap tables cover equities only ("% of Equity"). Use the helpers in `lib/allocation.ts` and never compute a weight inside a component.
- **Weights** show two decimals. A held position below 0.01% reads `<0.01%`, never `0%`.
- **Holdings show name first:** the company or scheme name leads, with the ticker small underneath (`HoldingLabel`, `holdingName()`).
- **Export house style:** Perpetua type, monochrome navy `#1B365D`, no "INR" prefix, a one-line footer. PDFs must `await loadPdfFonts()` before building. The Perpetua font has no `₹` glyph and no arrows.
- **Workbooks are formulas, not pasted values,** so a reader can reconcile them in Excel.
- **Position edits go through the ledger.** Fix the transaction and let the position recompute; never edit a holding directly.
- **Market:** every page reads the selected book from `useMarket()`. Currency formatting follows it.
- **Asset View:** All, Equities Only or Mutual Funds Only, from `useAssetScope()`. Holdings, Performance and Reports all follow it.
- **Encoding:** source files are UTF-8 and full of `—`, `×` and `₹`. Edit them with an editor, not PowerShell `Set-Content`, which corrupts them.

## Deployment

Every push to `main` runs `.github/workflows/deploy.yml`: the type check, the tests and a build on GitHub, then, only if they pass, the deploy on the server over SSH. A pull request runs the checks without deploying. If the install or the build fails, the previous `out/` is put back and the run shows red.

- **Repository secrets:** `SERVER_HOST`, `SERVER_USER`, `SERVER_SSH_KEY` and `SERVER_PORT`. All four are required.
- **Going back:** open an earlier green run under Actions and choose "Re-run all jobs". It deploys that run's commit.
- **API address:** `NEXT_PUBLIC_API_URL` is read from `.env.production.local` on the server at build time.
- **Both repositories changed?** Push the API first and wait for its run to finish, then push the frontend.

`Dockerfile` builds a two-stage Node 20 image and serves `next start` on port 3000. Set `NEXT_PUBLIC_API_URL` at **build** time, because Next.js inlines it into the bundle.
