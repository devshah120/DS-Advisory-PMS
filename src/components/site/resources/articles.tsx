import Link from 'next/link';
import { ActionExplorer } from '@/components/site/interactive/ActionExplorer';
import { HouseholdComposer } from '@/components/site/interactive/HouseholdComposer';
import { LotExplorer } from '@/components/site/interactive/LotExplorer';
import { Reconciler } from '@/components/site/interactive/Reconciler';
import { XirrExplorer } from '@/components/site/interactive/XirrExplorer';

/** Breaks out of the reading column for a working example. */
function Wide({ children }: { children: React.ReactNode }) {
  return <div className="not-prose my-14 lg:-mx-40 lg:my-20 xl:-mx-52">{children}</div>;
}

export const ARTICLES: Record<string, React.ReactNode> = {
  'xirr-explained': (
    <>
      <p>Suppose you invest ₹10 lakh on the first day of the year, and another ₹10 lakh on the first of July. A year after you started, it’s all worth ₹22 lakh. How did you do?</p>
      <p>The quick answer is 10%. You put in ₹20 lakh and made ₹2 lakh. That is a true statement about your profit. It says very little about how well the money was invested, because half of it was only there for six months.</p>
      <h2>What the second deposit changes</h2>
      <p>The first ₹10 lakh had a whole year to grow. The second had half a year. For the two together to become ₹22 lakh, they must have been growing faster than 10% a year: about 13.4%, in fact.</p>
      <p>That figure is the XIRR. It is the one yearly rate which, applied to each deposit from the day it was made, gets you exactly to today’s value.</p>
      <p>Try it with a rising and falling market. The market does the same thing every time. All you’re changing is how much more goes in, and when.</p>
      <Wide><XirrExplorer /></Wide>
      <h2>Why not use the simple percentage?</h2>
      <p>Because deposits spoil it. Put a large amount in the day before you measure and the simple percentage drops, although nothing has gone wrong. Take money out and it jumps, although nothing has gone right. XIRR allows for both, since it knows when the money moved.</p>
      <h2>When XIRR misleads</h2>
      <ul>
        <li><strong>Over short periods.</strong> A 3% gain in one month becomes more than 40% as a yearly rate. Nobody earned 40%. For anything under a year, look at the return for the period itself. Orbit 360 switches to that automatically.</li>
        <li><strong>When comparing fund managers.</strong> A manager doesn’t choose when you deposit money, so a time-weighted return is the fairer test of their skill. XIRR answers a different question: how did <em>my</em> money do?</li>
        <li><strong>When a transaction is missing.</strong> An unrecorded deposit looks like growth. If an XIRR seems too good, check the entries first.</li>
      </ul>
      <h2>In short</h2>
      <p>Use profit to say how much you made. Use XIRR to say how hard your money worked, over a year or more. And be wary of any return quoted without saying which of the two it is.</p>
    </>
  ),
  'why-family-returns-are-not-averages': (
    <>
      <p>A family has four portfolios. They returned 18.4%, 11.2%, 9.1% and 21.6% a year. Add them up, divide by four, and the family earned 15.1%.</p>
      <p>It’s neat, and it’s wrong. The four didn’t have the same amount of money in them, and the money didn’t go in on the same day.</p>
      <h2>Two things an average ignores</h2>
      <p><strong>Size.</strong> The best return came from the trust, which holds ₹6.78 crore. The largest portfolio holds ₹21.36 crore. An average gives each of them one vote.</p>
      <p><strong>Time.</strong> Some of the money has been invested for over two years, and some for a few months. Weighting by size alone still misses this.</p>
      <h2>One calculation instead of four</h2>
      <p>The way out is to stop combining results and combine the cash flows. Take every deposit and withdrawal from every member, on its own date, as though they had all been made into one large account. Take the total value today. Then find the single yearly rate that connects them. For this family it’s 15.6%.</p>
      <p>Tick and untick the members to see how far apart the two answers can be.</p>
      <Wide><div className="rounded-[2rem] bg-azure-soft p-5 sm:p-10 lg:p-14"><HouseholdComposer /></div></Wide>
      <h2>Money that moves within the family</h2>
      <p>If a father transfers ₹50 lakh to his daughter’s portfolio, that’s a withdrawal for him and a deposit for her. For the family it’s nothing at all: the same day, the same amount, in opposite directions. Calculated together, the two cancel out. Averages have no way to do that.</p>
      <h2>What to ask for</h2>
      <p>When someone shows you a household return, ask how it was put together. If the answer has the word “average” in it, weighted or not, ask to see it worked out from the cash flows. More on how Orbit 360 handles this is on the <Link href="/solutions/family-offices">family offices page</Link>.</p>
    </>
  ),
  'splits-bonuses-and-demergers': (
    <>
      <p>You open your account and a share you own has halved overnight. Before you ring anyone, check whether the company split its shares. If it did, you have twice as many, and you’re exactly as well off as you were yesterday.</p>
      <h2>Think of a holding as a rectangle</h2>
      <p>Its width is the number of shares you own. Its height is what you paid for each. The area, one times the other, is what you paid in total. Most corporate actions change the shape of the rectangle and leave its area alone.</p>
      <Wide><ActionExplorer /></Wide>
      <h2>Stock split</h2>
      <p>Each share becomes several. In a split of one into two, 400 shares that cost ₹1,400 each become 800 shares that cost ₹700 each. You paid ₹5.6 lakh before and after.</p>
      <h2>Bonus issue</h2>
      <p>You’re given extra shares free, in proportion to what you hold. For tracking your investment, the cost is commonly spread over the larger number. Indian tax rules take a different view and generally treat the bonus shares themselves as having cost nothing. The two approaches give different gains when you sell, so it matters which one a report is using.</p>
      <h2>Demerger</h2>
      <p>One company separates into two, and you end up with shares in both. What you originally paid is divided between them, in a proportion the company announces. Forget this step, and your records show a loss on the old company and a free gift in the new one. Neither is real.</p>
      <h2>The date that decides</h2>
      <p>Entitlement depends on what you held just before the ex-date, not on what you hold when the shares or the money arrive. Sell on the ex-date itself and the benefit is still yours. Buy that morning, and it isn’t.</p>
      <h2>If you keep records by hand</h2>
      <ul>
        <li>Enter the action on its own date, as an entry of its own. Don’t go back and edit the original purchase.</li>
        <li>Keep the original purchase dates. A split doesn’t restart the clock on how long you’ve held a share.</li>
        <li>Check the new quantity against your demat statement a few days later.</li>
      </ul>
      <p>Orbit 360 does this for each portfolio that held the share. The <Link href="/platform/corporate-actions">corporate actions page</Link> shows what is entered automatically and what waits for approval.</p>
    </>
  ),
  'checking-a-demat-statement': (
    <>
      <p>Your own records say what you believe you own. The depository’s statement says what is actually in the account. When they agree, every value and return built on your records has something solid under it. When they don’t, you want to know this quarter, not at tax time.</p>
      <h2>Set it up properly</h2>
      <ol>
        <li><strong>Use the same date.</strong> Compare your records as at the statement’s date, not today’s. Most apparent differences are only a week’s trades.</li>
        <li><strong>Match on ISIN.</strong> Names are spelt differently and ticker symbols change. The twelve-character ISIN identifies one security, though it can change after a split.</li>
        <li><strong>Compare quantities only.</strong> Prices are a separate question. If the number of shares agrees, the rest can be checked later.</li>
      </ol>
      <h2>See it done</h2>
      <p>Here are five holdings, as the records have them and as the statement does. One doesn’t agree. Put it right and see what changes.</p>
      <Wide><Reconciler /></Wide>
      <h2>The five usual suspects</h2>
      <ul>
        <li><strong>A split or bonus you didn’t record.</strong> The statement has a neat multiple of your number: twice as many, or one and a half times.</li>
        <li><strong>A trade that hasn’t settled.</strong> You sold yesterday and the shares haven’t left yet. Wait a day and look again.</li>
        <li><strong>A purchase from another broker.</strong> The shares are there, but the contract note never reached you.</li>
        <li><strong>A transfer.</strong> Shares moved in from another account. It isn’t a purchase, and needs its original cost and date.</li>
        <li><strong>A renamed or merged company.</strong> One line is missing and an unfamiliar one has appeared, often for a similar quantity.</li>
      </ul>
      <h2>Fix the cause, not the total</h2>
      <p>It’s tempting to type the right quantity over the wrong one. The number will be correct and the history won’t, and the next gain you calculate will be wrong for reasons nobody can trace. Add the missing entry, with its real date, and let the total correct itself.</p>
      <p>Once a quarter is enough for most portfolios. Do it before you prepare a report, not after you’ve sent it.</p>
    </>
  ),
  'which-shares-did-you-sell': (
    <>
      <p>You bought 100 shares of a company in 2024, 50 more this March and another 120 in July. In November you sell 150. Which ones?</p>
      <p>They’re identical, so it seems not to matter. It matters a good deal. Each purchase had its own price, which sets the gain, and its own date, which decides whether that gain is long term or short term. The two are taxed differently.</p>
      <h2>The rule</h2>
      <p>For shares held in a demat account in India, the ones that came in first are treated as going out first. You can’t choose to sell the July shares because it would suit you better. The method is called first in, first out, or FIFO.</p>
      <p>So the sale of 150 uses all 100 from 2024, and then 50 from March. The July purchase isn’t touched. Slide to sell a different number and see which purchases are used.</p>
      <Wide><LotExplorer /></Wide>
      <h2>Why an average cost won’t do</h2>
      <p>Many apps show one average price for a holding. It’s a fair way to see whether you’re ahead. It can’t be used for a tax return, because it blends purchases that the rules keep apart: old and new, long term and short term.</p>
      <h2>What you need for each sale</h2>
      <ul>
        <li>The date and price of every purchase the sale used up.</li>
        <li>How many shares came from each.</li>
        <li>How long each had been held on the day of the sale. For listed shares, more than twelve months makes it long term.</li>
        <li>For anything bought before February 2018, its market value on 31 January 2018, since gains up to that day are protected.</li>
      </ul>
      <h2>More than one demat account</h2>
      <p>First in, first out applies to each account separately. If the same share sits in two accounts, a sale from one uses the purchases in that one, even if the other holds older shares. Keep the accounts apart in your records.</p>
      <p>This is a general explanation and not tax advice. Rules change, and your situation may have details that matter, so check with your accountant before filing. The <Link href="/platform/tax-reporting">tax reporting page</Link> shows what Orbit 360 prepares for them.</p>
    </>
  ),
};
