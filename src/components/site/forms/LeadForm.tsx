'use client';

import { useEffect, useId, useRef, useState } from 'react';
import Link from 'next/link';
import { AlertCircle, Loader2, RotateCcw } from 'lucide-react';
import { cn } from '@/lib/site/cn';
import { DEMO_ENDPOINT } from '@/lib/site/config';
import { EMPTY_LEAD, LEAD_FIELDS, LEAD_LABELS, MAX_MESSAGE, ORG_TYPES, PORTFOLIO_SIZES, TOPICS, isRequired, leadErrors, leadPayload, validateLead, type LeadField, type LeadKind, type LeadValues } from '@/lib/site/lead';
import { buttonBase, buttonSizes, buttonVariants } from '@/components/site/ui/Button';

type Errors = Partial<Record<LeadField, string>>;
type Status = 'idle' | 'sending' | 'sent' | 'failed';
const MIN_FILL_MS = 2500;
const TIMEOUT_MS = 15000;

const TEXT: Partial<Record<LeadField, { type: string; autoComplete: string; inputMode?: 'email' | 'tel' }>> = {
  fullName: { type: 'text', autoComplete: 'name' },
  businessEmail: { type: 'email', autoComplete: 'email', inputMode: 'email' },
  company: { type: 'text', autoComplete: 'organization' },
  designation: { type: 'text', autoComplete: 'organization-title' },
  phone: { type: 'tel', autoComplete: 'tel', inputMode: 'tel' },
};
const COPY = {
  demo: { button: 'Request a Demo', hint: 'What do you use today, and what would you like to see?', again: 'Send another request' },
  contact: { button: 'Send Message', hint: 'Tell us what you’d like to know.', again: 'Send another message' },
};

/**
 * One form for demo requests and general enquiries. "Sent" is shown only after
 * the endpoint answers with a 2xx. With no endpoint set, the form says so
 * before anyone fills it in and never pretends otherwise.
 */
export function LeadForm({ kind }: { kind: LeadKind }) {
  const uid = useId();
  const id = (f: string) => `${uid}${f}`;
  const [v, setV] = useState<LeadValues>(EMPTY_LEAD);
  const [errors, setErrors] = useState<Errors>({});
  const [touched, setTouched] = useState<Partial<Record<LeadField, boolean>>>({});
  const [status, setStatus] = useState<Status>('idle');
  const [problem, setProblem] = useState('');
  const [summary, setSummary] = useState(false);
  const [trap, setTrap] = useState('');
  const opened = useRef(0);
  const notice = useRef<HTMLDivElement>(null);
  const copy = COPY[kind];

  useEffect(() => {
    opened.current = Date.now();
    // Other pages can hand over a topic and a note, such as the pricing request.
    const q = new URLSearchParams(window.location.search);
    const topic = TOPICS.find((t) => t.toLowerCase() === (q.get('topic') ?? '').toLowerCase()) ?? '';
    const organizationType = ORG_TYPES.find((t) => t === q.get('for')) ?? '';
    const message = (q.get('note') ?? '').slice(0, MAX_MESSAGE);
    if (topic || organizationType || message) setV((p) => ({ ...p, topic, organizationType, message }));
  }, []);

  const focusNotice = () => requestAnimationFrame(() => notice.current?.focus());
  const set = (f: LeadField, value: string | boolean) => {
    const next = { ...v, [f]: value };
    setV(next);
    // Re-check fields already visited; choosing "Individual" can clear others.
    setErrors((e) => Object.fromEntries((Object.keys({ ...e, ...(touched[f] ? { [f]: '' } : {}) }) as LeadField[]).map((k) => [k, validateLead(k, next, kind)]).filter(([, m]) => m)));
  };
  const visit = (f: LeadField) => {
    setTouched((t) => ({ ...t, [f]: true }));
    setErrors((e) => {
      const { [f]: _old, ...rest } = e;
      void _old;
      const m = validateLead(f, v, kind);
      return m ? { ...rest, [f]: m } : rest;
    });
  };
  const fail = (message: string) => {
    setProblem(message);
    setStatus('failed');
    focusNotice();
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (status === 'sending') return;
    const found = leadErrors(v, kind);
    setErrors(found);
    setTouched(Object.fromEntries(LEAD_FIELDS[kind].map((f) => [f, true])));
    if (Object.keys(found).length) {
      setStatus('idle');
      setSummary(true);
      focusNotice();
      return;
    }
    setSummary(false);
    if (!DEMO_ENDPOINT) return fail('This form isn’t connected yet, so nothing was sent. What you wrote is still here.');
    if (trap || Date.now() - opened.current < MIN_FILL_MS) return fail('That was too quick for our spam check. Wait a moment and try again.');

    setStatus('sending');
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      const res = await fetch(DEMO_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(leadPayload(v, kind, window.location.pathname)),
        signal: controller.signal,
      });
      if (!res.ok) return fail(res.status === 429 ? 'Too many requests came from this connection. Try again in a few minutes.' : `Our server turned the request down (error ${res.status}). Please try again.`);
      setStatus('sent');
      focusNotice();
    } catch {
      fail(controller.signal.aborted ? 'We didn’t hear back in time, so we can’t be sure it arrived. Please try again.' : 'We couldn’t reach our server. Check your connection and try again.');
    } finally {
      clearTimeout(timer);
    }
  };

  if (status === 'sent') {
    return (
      <div ref={notice} tabIndex={-1} role="status" className="rise rounded-3xl bg-white p-8 shadow-float outline-none sm:p-12">
        <svg viewBox="0 0 80 80" className="h-20 w-20 text-azure" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="40" cy="40" r="36" pathLength="1" className="draw" />
          <path d="m25 41 11 11 20-23" pathLength="1" className="draw" style={{ '--draw-delay': '0.5s', '--draw': '0.6s' } as React.CSSProperties} />
        </svg>
        <h2 className="mt-8 text-display-md font-bold">Thank you, {v.fullName.trim().split(/\s+/)[0]}.</h2>
        <p className="mt-4 max-w-measure text-lg leading-[1.65] text-copy">
          {kind === 'demo' ? 'Your request has reached us. We’ll write to ' : 'Your message has reached us. We’ll reply to '}
          <strong className="break-all font-bold text-deep-900">{v.businessEmail.trim()}</strong>
          {kind === 'demo' ? ' to agree a time.' : '.'}
        </p>
        <button
          type="button"
          onClick={() => {
            setV(EMPTY_LEAD);
            setErrors({});
            setTouched({});
            setStatus('idle');
            opened.current = Date.now();
          }}
          className={cn(buttonBase, buttonVariants.secondary, buttonSizes.md, 'mt-8')}
        >
          {copy.again}
        </button>
      </div>
    );
  }

  const need = (f: LeadField) => isRequired(f, v, kind);
  const box = (f: LeadField) =>
    cn(
      'mt-2 block w-full rounded-xl border bg-white px-4 text-base text-deep-900 transition-[border-color,box-shadow] duration-200 placeholder:text-muted-soft focus:outline-none focus:ring-4',
      errors[f] ? 'border-loss focus:border-loss focus:ring-loss/15' : 'border-line-strong hover:border-deep-900/40 focus:border-azure focus:ring-azure/15',
    );
  const aria = (f: LeadField) => ({ 'aria-invalid': Boolean(errors[f]), 'aria-required': need(f), 'aria-describedby': errors[f] ? id(`${f}-error`) : undefined });
  const label = (f: LeadField) => (
    <>
      {LEAD_LABELS[f]}
      {!need(f) && <span className="font-normal text-muted"> (optional)</span>}
    </>
  );
  const error = (f: LeadField) =>
    errors[f] && (
      <p id={id(`${f}-error`)} className="mt-2 flex items-start gap-1.5 text-sm font-semibold text-loss">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        {errors[f]}
      </p>
    );
  const text = (f: LeadField) => (
    <div key={f}>
      <label htmlFor={id(f)} className="text-sm font-bold text-deep-900">{label(f)}</label>
      <input id={id(f)} name={f} {...TEXT[f]} value={v[f] as string} onChange={(e) => set(f, e.target.value)} onBlur={() => visit(f)} {...aria(f)} className={cn(box(f), 'h-[3.25rem]')} />
      {error(f)}
    </div>
  );
  const choice = (f: 'organizationType' | 'topic', options: readonly string[]) => (
    <fieldset role="radiogroup" {...aria(f)}>
      <legend className="text-sm font-bold text-deep-900">{label(f)}</legend>
      <div className="mt-3 grid gap-2 min-[440px]:grid-cols-2">
        {options.map((o, i) => (
          <label key={o} className={cn('flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border px-4 py-2.5 text-[0.9375rem] font-semibold leading-snug transition-colors has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-azure/25', v[f] === o ? 'border-azure bg-azure text-white' : 'border-line-strong bg-white text-copy hover:border-deep-900/40')}>
            <input id={i === 0 ? id(f) : undefined} type="radio" name={f} value={o} checked={v[f] === o} onChange={() => set(f, o)} className="sr-only" />
            <span className={cn('h-4 w-4 shrink-0 rounded-full border-2', v[f] === o ? 'border-white bg-white shadow-[inset_0_0_0_3px_#356AE6]' : 'border-line-strong')} aria-hidden="true" />
            {o}
          </label>
        ))}
      </div>
      {error(f)}
    </fieldset>
  );
  const wrong = LEAD_FIELDS[kind].filter((f) => errors[f]);

  return (
    <form noValidate onSubmit={submit} className="relative rounded-3xl bg-white p-6 shadow-float sm:p-10" aria-label={kind === 'demo' ? 'Request a demo' : 'Contact us'}>
      {!DEMO_ENDPOINT && status !== 'failed' && (
        <p className="mb-8 rounded-xl bg-loss-soft px-4 py-3.5 text-sm leading-relaxed text-copy">
          <strong className="font-bold text-loss">This form can’t send yet.</strong> Requests haven’t been switched on for this site, so nothing you enter will reach us.
        </p>
      )}
      {(status === 'failed' || (summary && wrong.length > 0)) && (
        <div ref={notice} tabIndex={-1} role="alert" className="mb-8 rounded-xl bg-loss-soft px-4 py-3.5 text-sm leading-relaxed text-copy outline-none">
          {status === 'failed' ? (
            <>
              <strong className="block font-bold text-loss">{kind === 'demo' ? 'Your request was not sent' : 'Your message was not sent'}</strong>
              {problem}
            </>
          ) : (
            <>
              <strong className="block font-bold text-loss">{wrong.length === 1 ? 'One thing to fix' : `${wrong.length} things to fix`}</strong>
              <ul className="mt-1">
                {wrong.map((f) => (
                  <li key={f}>
                    <a href={`#${id(f)}`} className="inline-block py-1 underline underline-offset-4" onClick={(e) => { e.preventDefault(); document.getElementById(id(f))?.focus(); }}>
                      {LEAD_LABELS[f]}
                    </a>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}

      <div className="space-y-7">
        {kind === 'demo' ? choice('organizationType', ORG_TYPES) : choice('topic', TOPICS)}
        <div className="grid gap-x-5 gap-y-6 sm:grid-cols-2">
          {LEAD_FIELDS[kind].filter((f) => TEXT[f] && !(kind === 'contact' && f === 'company')).map(text)}
          {kind === 'contact' && <div className="sm:col-span-2">{text('company')}</div>}
          {kind === 'demo' && (
            <div>
              <label htmlFor={id('portfolioSize')} className="text-sm font-bold text-deep-900">{label('portfolioSize')}</label>
              <select id={id('portfolioSize')} name="portfolioSize" value={v.portfolioSize} onChange={(e) => set('portfolioSize', e.target.value)} className={cn(box('portfolioSize'), 'h-[3.25rem] cursor-pointer', !v.portfolioSize && 'text-muted-soft')}>
                <option value="">Choose a range</option>
                {PORTFOLIO_SIZES.map((s) => <option key={s} className="text-deep-900">{s}</option>)}
              </select>
            </div>
          )}
        </div>
        <div>
          <label htmlFor={id('message')} className="text-sm font-bold text-deep-900">{label('message')}</label>
          <textarea id={id('message')} name="message" rows={5} placeholder={copy.hint} value={v.message} onChange={(e) => set('message', e.target.value)} onBlur={() => visit('message')} {...aria('message')} className={cn(box('message'), 'resize-y py-3.5 leading-relaxed')} />
          {error('message')}
          {v.message.length > MAX_MESSAGE * 0.8 && <p className="num mt-2 text-right text-sm text-muted">{v.message.length} of {MAX_MESSAGE}</p>}
        </div>
        <div>
          <label className="flex cursor-pointer items-start gap-3.5 text-[0.9375rem] leading-relaxed text-copy">
            <input id={id('consent')} type="checkbox" checked={v.consent} onChange={(e) => set('consent', e.target.checked)} {...aria('consent')} className="mt-0.5 h-6 w-6 shrink-0 cursor-pointer accent-[#356AE6]" />
            <span>
              Orbit 360 may use these details to reply to me, as the <Link href="/privacy" className="font-bold text-azure-deep underline underline-offset-4">privacy policy</Link> explains.
            </span>
          </label>
          {error('consent')}
        </div>
      </div>

      {/* A trap for bots: hidden from people and from assistive technology. */}
      <div className="absolute -left-[9999px] h-px w-px overflow-hidden" aria-hidden="true">
        <label htmlFor={id('website')}>Website</label>
        <input id={id('website')} type="text" tabIndex={-1} autoComplete="off" value={trap} onChange={(e) => setTrap(e.target.value)} />
      </div>

      <button type="submit" aria-disabled={status === 'sending'} aria-busy={status === 'sending'} className={cn(buttonBase, buttonVariants.primary, buttonSizes.lg, 'mt-9 w-full aria-disabled:opacity-70 sm:w-auto sm:min-w-[13rem]')}>
        {status === 'sending' && <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />}
        {status === 'failed' && <RotateCcw className="h-4 w-4" aria-hidden="true" />}
        {status === 'sending' ? 'Sending…' : status === 'failed' ? 'Try again' : copy.button}
      </button>
    </form>
  );
}
