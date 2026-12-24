import Link from 'next/link';
import { pageMetadata } from '@/lib/site/seo';
import { LegalDoc } from '@/components/site/sections/LegalDoc';

export const metadata = pageMetadata({
  title: 'Privacy Policy',
  path: '/privacy',
  description: 'How Orbit 360 collects, uses and protects personal information through its website and platform.',
});

const SECTIONS = [
  { id: 'scope', title: 'Scope' },
  { id: 'website', title: 'Information from this website' },
  { id: 'platform', title: 'Information in the platform' },
  { id: 'use', title: 'How we use information' },
  { id: 'sharing', title: 'Service providers' },
  { id: 'security', title: 'Security' },
  { id: 'retention', title: 'Retention' },
  { id: 'rights', title: 'Your choices and rights' },
  { id: 'cookies', title: 'Cookies and local storage' },
  { id: 'changes', title: 'Changes to this policy' },
  { id: 'contact', title: 'Contact' },
];

export default function PrivacyPage() {
  return (
    <LegalDoc title="Privacy Policy" path="/privacy" updated="25 December 2026" sections={SECTIONS}>
      <p className="!mt-0">
        This policy explains how Orbit 360 (“we”, “us”) handles personal information in connection with this website and the Orbit 360 portfolio management platform.
      </p>

      <h2 id="scope">Scope</h2>
      <p>It covers information you give us through this website, such as a demo request, and information processed when a firm uses Orbit 360 to manage its clients’ portfolios.</p>

      <h2 id="website">Information from this website</h2>
      <p>When you request a demo we collect what you enter in the form:</p>
      <ul>
        <li>your name, business email address and phone number;</li>
        <li>the type of organization you belong to, and its name and your designation if you give them;</li>
        <li>the approximate size of the portfolios you look after, if you choose to say;</li>
        <li>any message you include.</li>
      </ul>
      <p>The contact form collects your name, business email address, company if you give it, the subject and your message.</p>
      <p>With either form we also record the page it came from and the time it was sent. We do not ask for financial account details on this website, and please do not include them, or anything about your clients, in a message.</p>


      <h2 id="platform">Information in the platform</h2>
      <p>
        Firms that use Orbit 360 record information about their own clients, for example names, contact details, account identifiers, transactions, holdings and fee arrangements. The firm decides what is recorded and why, and is responsible for having a lawful basis to do so. We process that information to provide the platform to the firm.
      </p>
      <p>Users of the platform also provide account information such as their name, email address and role, and the security settings they enable, such as two-factor authentication.</p>

      <h2 id="use">How we use information</h2>
      <ul>
        <li>to answer your message, or respond to your demo request and arrange a demonstration;</li>
        <li>to provide, secure, support and improve the Orbit 360 platform;</li>
        <li>to manage subscriptions and billing for platform seats;</li>
        <li>to meet legal and regulatory obligations that apply to us.</li>
      </ul>
      <p>We do not sell personal information.</p>

      <h2 id="sharing">Service providers</h2>
      <p>
        We use service providers to run Orbit 360, such as hosting and database infrastructure, email delivery, and payment processing for subscriptions (Razorpay). Where a firm connects a broker account, Orbit 360 exchanges data with that broker (Zerodha Kite) on the firm’s instruction. Market and reference data providers receive security identifiers, not client personal information.
      </p>

      <h2 id="security">Security</h2>
      <p>
        Orbit 360 uses authenticated access with role-based permissions, optional two-factor authentication, session controls, and encryption of stored integration secrets. No system is completely secure, and we cannot guarantee that information will never be accessed without authorisation.
      </p>

      <h2 id="retention">Retention</h2>
      <p>We keep website enquiries for as long as needed to respond and follow up, and platform information for as long as the firm’s account is active or as required by law. Firms can ask us to delete their data when they stop using Orbit 360.</p>

      <h2 id="rights">Your choices and rights</h2>
      <p>
        Depending on where you live, you may have rights to access, correct or delete your personal information, or to withdraw consent. If your information is held in Orbit 360 by a firm you deal with, please contact that firm first; we will help them respond.
      </p>

      <h2 id="cookies">Cookies and local storage</h2>
      <p>This website sets no advertising cookies. The Orbit 360 application stores sign-in tokens and display preferences in your browser’s local storage so that it works as expected.</p>

      <h2 id="changes">Changes to this policy</h2>
      <p>We may update this policy. The date at the top shows when it last changed.</p>

      <h2 id="contact">Contact</h2>
      <p>
        For privacy questions or requests, contact us through the <Link href="/contact">contact page</Link> and mention “privacy” in your message.
      </p>
    </LegalDoc>
  );
}
