'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Loader2, RotateCcw } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { cn } from '@/lib/site/cn';
import { DEMO_ENDPOINT } from '@/lib/site/config';

export const INTERESTS = ['Portfolio Management', 'Performance Analytics', 'Corporate Actions', 'Client & Family Management', 'Reporting', 'Complete Platform'] as const;
const PORTFOLIOS = ['1–10', '11–50', '51–200', '201–500', 'More than 500'];
const COUNTRIES = ['India', 'United States', 'United Arab Emirates', 'United Kingdom', 'Singapore', 'Other'];

type Values = {
  fullName: string;
  workEmail: string;
  phone: string;
  company: string;
  designation: string;
  portfolios: string;
  country: string;
  interest: string;
  message: string;
  consent: boolean;
  website: string; // honeypot — real visitors never see or fill it
};
type Field = Exclude<keyof Values, 'website'>;
type Errors = Partial<Record<Field, string>>;
type Status = 'idle' | 'submitting' | 'success' | 'error';

const EMPTY: Values = {
  fullName: '',
  workEmail: '',
  phone: '',
  company: '',
  designation: '',
  portfolios: '',
  country: 'India',
  interest: 'Complete Platform',
  message: '',
  consent: false,
  website: '',
};

const ORDER: Field[] = ['fullName', 'workEmail', 'phone', 'company', 'designation', 'portfolios', 'country', 'interest', 'message', 'consent'];
const LABELS: Record<Field, string> = {
  fullName: 'Full name',
  workEmail: 'Work email',
  phone: 'Phone number',
  company: 'Company name',
  designation: 'Designation',
  portfolios: 'Number of clients / portfolios',
  country: 'Country',
  interest: 'Interested in',
  message: 'Additional message',
  consent: 'Consent',
};

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MAX_MESSAGE = 1000;
const MIN_FILL_MS = 2500;

function validate(field: Field, v: Values): string | undefined {
  const val = v[field];
  switch (field) {
    case 'fullName':
      return String(val).trim().length < 2 ? 'Enter your full name.' : undefined;
    case 'workEmail':
      if (!String(val).trim()) return 'Enter your work email.';
      return EMAIL.test(String(val).trim()) ? undefined : 'Enter an email address in the format name@company.com.';
    case 'phone': {
      const raw = String(val).trim();
      if (!raw) return 'Enter a phone number so we can arrange the demo.';
      if (!/^\+?[\d\s\-().]+$/.test(raw)) return 'Use digits, spaces and an optional leading + only.';
      const digits = raw.replace(/\D/g, '').length;
      return digits < 7 || digits > 15 ? 'Enter a phone number of 7 to 15 digits, including the country code.' : undefined;
    }
    case 'company':
      return String(val).trim().length < 2 ? 'Enter your company or firm name.' : undefined;
    case 'designation':
      return String(val).trim().length < 2 ? 'Enter your role, for example Portfolio Manager.' : undefined;
    case 'portfolios':
      return val ? undefined : 'Choose the number of clients or portfolios you manage.';
    case 'country':
      return val ? undefined : 'Choose your country.';
    case 'interest':
      return val ? undefined : 'Choose what you’d like to see.';
    case 'message':
      return String(val).length > MAX_MESSAGE ? `Keep the message under ${MAX_MESSAGE} characters.` : undefined;
    case 'consent':
      return val ? undefined : 'Please confirm we may contact you about your request.';
  }
}

export function DemoForm() {
  const uid = useId();
  const [values, setValues] = useState<Values>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [touched, setTouched] = useState<Partial<Record<Field, boolean>>>({});
  const [status, setStatus] = useState<Status>('idle');
  const [serverError, setServerError] = useState<string>('');
  const [showSummary, setShowSummary] = useState(false);
  const mountedAt = useRef<number>(0);
  const summaryRef = useRef<HTMLDivElement>(null);
  const statusRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    mountedAt.current = Date.now();
  }, []);

  const id = (f: string) => `${uid}-${f}`;

  const set = <K extends keyof Values>(k: K, v: Values[K]) => {
    setValues((prev) => {
      const next = { ...prev, [k]: v };
      // Once a field has been left with an error, re-check it as the visitor fixes it.
      if (k !== 'website' && touched[k as Field]) setErrors((e) => ({ ...e, [k]: validate(k as Field, next) }));
      return next;
    });
  };

  const blur = (f: Field) => {
    setTouched((t) => ({ ...t, [f]: true }));
    setErrors((e) => ({ ...e, [f]: validate(f, values) }));
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const all: Errors = {};
    for (const f of ORDER) {
      const err = validate(f, values);
      if (err) all[f] = err;
    }
    setErrors(all);
    setTouched(Object.fromEntries(ORDER.map((f) => [f, true])));
    const firstInvalid = ORDER.find((f) => all[f]);
    if (firstInvalid) {
      setShowSummary(true);
      requestAnimationFrame(() => summaryRef.current?.focus());
      return;
    }
    setShowSummary(false);
    setServerError('');

    // Spam checks: a filled honeypot or an implausibly fast submission is not sent.
    if (values.website || Date.now() - mountedAt.current < MIN_FILL_MS) {
      setStatus('error');
      setServerError('We couldn’t send your request. Please wait a moment and try again.');
      requestAnimationFrame(() => statusRef.current?.focus());
      return;
    }

    if (!DEMO_ENDPOINT) {
      setStatus('error');
      setServerError('Online demo requests are not enabled on this site yet, so your request has not been sent. Your details are still in the form.');
      requestAnimationFrame(() => statusRef.current?.focus());
      return;
    }

    setStatus('submitting');
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
      const { website: _honeypot, ...payload } = values;
      void _honeypot;
      const res = await fetch(DEMO_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          ...payload,
          fullName: payload.fullName.trim(),
          workEmail: payload.workEmail.trim().toLowerCase(),
          phone: payload.phone.trim(),
          company: payload.company.trim(),
          designation: payload.designation.trim(),
          message: payload.message.trim(),
          source: 'd-profit-website',
          page: typeof window !== 'undefined' ? window.location.pathname : '/contact',
          submittedAt: new Date().toISOString(),
        }),
        signal: controller.signal,
      });
      if (!res.ok) {
        throw new Error(res.status === 429 ? 'Too many requests were sent from this connection. Please try again in a few minutes.' : `The server could not accept the request (error ${res.status}). Please try again.`);
      }
      setStatus('success');
      requestAnimationFrame(() => statusRef.current?.focus());
    } catch (err) {
      setStatus('error');
      setServerError(
        err instanceof DOMException && err.name === 'AbortError'
          ? 'The request timed out before we heard back, so we can’t confirm it was received. Please try again.'
          : err instanceof Error && err.message && !/fetch|network/i.test(err.message)
            ? err.message
            : 'We couldn’t reach the server. Check your connection and try again.',
      );
      requestAnimationFrame(() => statusRef.current?.focus());
    } finally {
      clearTimeout(timer);
    }
  };

  const errorList = ORDER.filter((f) => errors[f]);

  if (status === 'success') {
    return (
      <motion.div
        ref={statusRef}
        tabIndex={-1}
        role="status"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-[18px] border border-line bg-white p-8 text-center shadow-card outline-none sm:p-12"
      >
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-emerald-soft text-emerald-deep">
          <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
        </span>
        <h2 className="mt-6 text-2xl font-bold">Request received</h2>
        <p className="mx-auto mt-3 max-w-md text-[0.9375rem] leading-relaxed text-muted">
          Thank you, {values.fullName.trim().split(' ')[0]}. Our team will contact you at <span className="font-semibold text-copy">{values.workEmail.trim()}</span> to arrange a private demonstration of D-Profit.
        </p>
        <button
          type="button"
          onClick={() => {
            setValues(EMPTY);
            setErrors({});
            setTouched({});
            setStatus('idle');
            mountedAt.current = Date.now();
          }}
          className="mt-8 cursor-pointer text-sm font-semibold text-emerald-deep underline-offset-4 hover:underline"
        >
          Submit another request
        </button>
      </motion.div>
    );
  }

  const inputCls = (f: Field) =>
    cn(
      'mt-2 block h-12 w-full rounded-lg border bg-white px-3.5 text-[0.9375rem] text-copy shadow-[inset_0_1px_2px_rgba(16,27,45,0.04)] transition-[border-color,box-shadow] duration-200 placeholder:text-muted-soft focus:outline-none focus:ring-4',
      errors[f] ? 'border-loss focus:border-loss focus:ring-loss/15' : 'border-line-strong hover:border-navy-900/30 focus:border-navy-900 focus:ring-navy-900/10',
    );

  const FieldError = ({ f }: { f: Field }) =>
    errors[f] ? (
      <p id={id(`${f}-err`)} className="mt-1.5 flex items-start gap-1.5 text-[0.8125rem] font-medium text-loss">
        <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        {errors[f]}
      </p>
    ) : null;

  const Label = ({ f, optional = false }: { f: Field; optional?: boolean }) => (
    <label htmlFor={id(f)} className="text-sm font-semibold text-navy-900">
      {LABELS[f]}
      {optional ? <span className="ml-1 font-normal text-muted">(optional)</span> : <span className="ml-0.5 text-loss" aria-hidden="true">*</span>}
    </label>
  );

  const textField = (f: 'fullName' | 'workEmail' | 'phone' | 'company' | 'designation', type: string, autoComplete: string, placeholder: string, extra?: Partial<React.InputHTMLAttributes<HTMLInputElement>>) => (
    <div>
      <Label f={f} />
      <input
        id={id(f)}
        name={f}
        type={type}
        autoComplete={autoComplete}
        placeholder={placeholder}
        value={values[f]}
        onChange={(e) => set(f, e.target.value)}
        onBlur={() => blur(f)}
        aria-invalid={Boolean(errors[f])}
        aria-describedby={errors[f] ? id(`${f}-err`) : undefined}
        required
        className={inputCls(f)}
        {...extra}
      />
      <FieldError f={f} />
    </div>
  );

  return (
    <form noValidate onSubmit={onSubmit} aria-describedby={id('req')} className="rounded-[18px] border border-line bg-white p-6 shadow-card sm:p-8">
      <AnimatePresence>
        {showSummary && errorList.length > 0 && (
          <motion.div
            ref={summaryRef}
            tabIndex={-1}
            role="alert"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="mb-6 rounded-xl border border-loss/30 bg-loss-soft p-4 outline-none"
          >
            <p className="text-sm font-semibold text-loss">Please check {errorList.length === 1 ? 'one field' : `${errorList.length} fields`}:</p>
            <ul className="mt-2 space-y-1">
              {errorList.map((f) => (
                <li key={f}>
                  <a href={`#${id(f)}`} className="text-sm text-loss underline underline-offset-2" onClick={(e) => { e.preventDefault(); document.getElementById(id(f))?.focus(); }}>
                    {LABELS[f]}: {errors[f]}
                  </a>
                </li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>

      {status === 'error' && serverError && (
        <div ref={statusRef} tabIndex={-1} role="alert" className="mb-6 flex gap-3 rounded-xl border border-loss/30 bg-loss-soft p-4 outline-none">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-loss" aria-hidden="true" />
          <div>
            <p className="text-sm font-semibold text-loss">Your request was not sent</p>
            <p className="mt-1 text-sm text-copy/85">{serverError}</p>
          </div>
        </div>
      )}

      <p id={id('req')} className="mb-6 text-xs text-muted">
        Fields marked <span className="text-loss">*</span> are required.
      </p>

      <fieldset className="grid gap-5 sm:grid-cols-2">
        <legend className="sr-only">About you</legend>
        {textField('fullName', 'text', 'name', 'Aarti Sharma')}
        {textField('workEmail', 'email', 'email', 'aarti@yourfirm.com', { inputMode: 'email', spellCheck: false })}
        {textField('phone', 'tel', 'tel', '+91 98200 00000', { inputMode: 'tel' })}
        {textField('company', 'text', 'organization', 'Your firm')}
        {textField('designation', 'text', 'organization-title', 'Portfolio Manager')}
        <div>
          <Label f="portfolios" />
          <select
            id={id('portfolios')}
            name="portfolios"
            value={values.portfolios}
            onChange={(e) => set('portfolios', e.target.value)}
            onBlur={() => blur('portfolios')}
            aria-invalid={Boolean(errors.portfolios)}
            aria-describedby={errors.portfolios ? id('portfolios-err') : undefined}
            required
            className={cn(inputCls('portfolios'), 'cursor-pointer', !values.portfolios && 'text-muted-soft')}
          >
            <option value="" disabled>
              Select a range
            </option>
            {PORTFOLIOS.map((p) => (
              <option key={p} value={p} className="text-copy">
                {p}
              </option>
            ))}
          </select>
          <FieldError f="portfolios" />
        </div>
        <div className="sm:col-span-2">
          <Label f="country" />
          <select
            id={id('country')}
            name="country"
            autoComplete="country-name"
            value={values.country}
            onChange={(e) => set('country', e.target.value)}
            onBlur={() => blur('country')}
            aria-invalid={Boolean(errors.country)}
            required
            className={cn(inputCls('country'), 'cursor-pointer')}
          >
            {COUNTRIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <FieldError f="country" />
        </div>
      </fieldset>

      <fieldset className="mt-7" aria-describedby={errors.interest ? id('interest-err') : undefined}>
        <legend className="text-sm font-semibold text-navy-900">
          {LABELS.interest}
          <span className="ml-0.5 text-loss" aria-hidden="true">*</span>
        </legend>
        <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {INTERESTS.map((opt) => {
            const checked = values.interest === opt;
            return (
              <label
                key={opt}
                className={cn(
                  'flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border px-3.5 py-2.5 text-sm transition-colors has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-navy-900/10',
                  checked ? 'border-navy-900 bg-navy-900 text-white' : 'border-line-strong bg-white text-copy hover:border-navy-900/40',
                )}
              >
                <input type="radio" name="interest" value={opt} checked={checked} onChange={() => set('interest', opt)} className="sr-only" />
                <span className={cn('grid h-4 w-4 shrink-0 place-items-center rounded-full border', checked ? 'border-emerald-bright' : 'border-line-strong')} aria-hidden="true">
                  {checked && <span className="h-2 w-2 rounded-full bg-emerald-bright" />}
                </span>
                {opt}
              </label>
            );
          })}
        </div>
        <FieldError f="interest" />
      </fieldset>

      <div className="mt-7">
        <Label f="message" optional />
        <textarea
          id={id('message')}
          name="message"
          rows={4}
          value={values.message}
          onChange={(e) => set('message', e.target.value)}
          onBlur={() => blur('message')}
          maxLength={MAX_MESSAGE + 200}
          aria-invalid={Boolean(errors.message)}
          aria-describedby={`${id('message-help')}${errors.message ? ` ${id('message-err')}` : ''}`}
          placeholder="The markets you cover, how you track portfolios today, or anything you’d like the demo to focus on."
          className={cn(inputCls('message'), 'h-auto resize-y py-3 leading-relaxed')}
        />
        <p id={id('message-help')} className={cn('num mt-1.5 text-right text-xs', values.message.length > MAX_MESSAGE ? 'text-loss' : 'text-muted')}>
          {values.message.length}/{MAX_MESSAGE}
        </p>
        <FieldError f="message" />
      </div>

      {/* Honeypot: hidden from people and assistive technology. */}
      <div className="absolute -left-[9999px] h-px w-px overflow-hidden" aria-hidden="true">
        <label htmlFor={id('website')}>Website</label>
        <input id={id('website')} name="website" type="text" tabIndex={-1} autoComplete="off" value={values.website} onChange={(e) => set('website', e.target.value)} />
      </div>

      <div className="mt-6">
        <label className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed text-copy/85">
          <input
            id={id('consent')}
            type="checkbox"
            checked={values.consent}
            onChange={(e) => set('consent', e.target.checked)}
            onBlur={() => blur('consent')}
            aria-invalid={Boolean(errors.consent)}
            aria-describedby={errors.consent ? id('consent-err') : undefined}
            className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer rounded border-line-strong accent-[#101B2D]"
          />
          <span>
            I agree that Giriraj Global Consultants may use these details to contact me about a D-Profit demonstration, as described in the{' '}
            <a href="/privacy" className="font-semibold text-emerald-deep underline underline-offset-2">
              privacy policy
            </a>
            .<span className="ml-0.5 text-loss" aria-hidden="true">*</span>
          </span>
        </label>
        <FieldError f="consent" />
      </div>

      <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="submit"
          disabled={status === 'submitting'}
          aria-busy={status === 'submitting'}
          className="inline-flex h-12 cursor-pointer items-center justify-center gap-2 rounded-lg bg-navy-900 px-6 text-[0.9375rem] font-semibold text-white shadow-[0_8px_20px_-10px_rgba(16,27,45,0.6)] transition-colors hover:bg-navy-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {status === 'submitting' ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Sending request…
            </>
          ) : status === 'error' ? (
            <>
              <RotateCcw className="h-4 w-4" aria-hidden="true" /> Try again
            </>
          ) : (
            'Request a Private Demo'
          )}
        </button>
        <p className="text-xs text-muted">We use your details only to respond to this request.</p>
      </div>
    </form>
  );
}
