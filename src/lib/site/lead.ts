/**
 * What the request-a-demo and contact forms ask, how each answer is checked,
 * and what is sent. Kept apart from the component so the rules can be tested.
 */

export const ORG_TYPES = ['Individual investor', 'Family office', 'Wealth management firm', 'Financial advisory firm', 'CA or trusteeship firm', 'Other'] as const;
export const PORTFOLIO_SIZES = ['Up to ₹5 crore', '₹5 crore to ₹50 crore', '₹50 crore to ₹500 crore', 'Above ₹500 crore', 'I’d rather not say'] as const;
export const TOPICS = ['Pricing', 'A question about the product', 'Moving from another system', 'Privacy or security', 'Something else'] as const;

export type LeadKind = 'demo' | 'contact';
export type LeadValues = {
  organizationType: string;
  topic: string;
  fullName: string;
  businessEmail: string;
  company: string;
  designation: string;
  phone: string;
  portfolioSize: string;
  message: string;
  consent: boolean;
};
export type LeadField = keyof LeadValues;

export const EMPTY_LEAD: LeadValues = { organizationType: '', topic: '', fullName: '', businessEmail: '', company: '', designation: '', phone: '', portfolioSize: '', message: '', consent: false };

export const LEAD_FIELDS: Record<LeadKind, LeadField[]> = {
  demo: ['organizationType', 'fullName', 'businessEmail', 'company', 'designation', 'phone', 'portfolioSize', 'message', 'consent'],
  contact: ['topic', 'fullName', 'businessEmail', 'company', 'message', 'consent'],
};

export const LEAD_LABELS: Record<LeadField, string> = {
  organizationType: 'Type of organization',
  topic: 'What is it about?',
  fullName: 'Full name',
  businessEmail: 'Business email',
  company: 'Company name',
  designation: 'Designation',
  phone: 'Phone number',
  portfolioSize: 'Approximate portfolio size',
  message: 'Message',
  consent: 'Permission to contact you',
};

export const MAX_MESSAGE = 1000;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const isIndividual = (v: LeadValues) => v.organizationType === 'Individual investor';

/** An individual has no company to name, so those two fields relax for them. */
export function isRequired(field: LeadField, v: LeadValues, kind: LeadKind): boolean {
  switch (field) {
    case 'portfolioSize':
      return false;
    case 'message':
      return kind === 'contact';
    case 'company':
      return kind === 'demo' && !isIndividual(v);
    case 'designation':
      return !isIndividual(v);
    default:
      return true;
  }
}

export function validateLead(field: LeadField, v: LeadValues, kind: LeadKind): string | undefined {
  const raw = v[field];
  const text = String(raw).trim();
  if (field === 'consent') return raw ? undefined : 'Tick the box so we’re allowed to reply.';
  if (!text) {
    if (!isRequired(field, v, kind)) return undefined;
    return {
      organizationType: 'Choose the option closest to you.',
      topic: 'Choose what this is about.',
      fullName: 'Enter your full name.',
      businessEmail: 'Enter your business email.',
      company: 'Enter your company’s name.',
      designation: 'Enter your role, for example Partner.',
      phone: 'Enter a phone number we can reach you on.',
      portfolioSize: undefined,
      message: 'Write a line or two so the right person replies.',
    }[field];
  }
  if (field === 'fullName' && text.length < 2) return 'Enter your full name.';
  if (field === 'businessEmail' && !EMAIL.test(text)) return 'Check the address. It should look like name@company.com.';
  if (field === 'phone') {
    if (!/^\+?[\d\s\-().]+$/.test(text)) return 'Use digits, with a + in front of the country code if you need one.';
    const digits = text.replace(/\D/g, '').length;
    if (digits < 7 || digits > 15) return 'Enter 7 to 15 digits, including the country code.';
  }
  if (field === 'message' && text.length > MAX_MESSAGE) return `Shorten this to ${MAX_MESSAGE} characters or fewer.`;
  return undefined;
}

export function leadErrors(v: LeadValues, kind: LeadKind) {
  const out: Partial<Record<LeadField, string>> = {};
  for (const f of LEAD_FIELDS[kind]) {
    const e = validateLead(f, v, kind);
    if (e) out[f] = e;
  }
  return out;
}

/** Only the fields that form shows are sent, trimmed. */
export function leadPayload(v: LeadValues, kind: LeadKind, page: string, now = new Date()) {
  const fields = Object.fromEntries(LEAD_FIELDS[kind].map((f) => [f, typeof v[f] === 'string' ? (v[f] as string).trim() : v[f]]));
  return { kind, ...fields, businessEmail: v.businessEmail.trim().toLowerCase(), source: 'orbit360-website', page, submittedAt: now.toISOString() };
}
