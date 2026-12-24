'use client';

import { useId, useState, type InputHTMLAttributes, type ReactNode } from 'react';
import { AlertCircle, CheckCircle2, Eye, EyeOff, Loader2 } from 'lucide-react';
import { cn } from '@/lib/site/cn';

/** Form parts for the sign-in screens, matching the website's forms. */

export function AuthHeading({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mb-9">
      <h1 className="text-[2.5rem] font-bold leading-[1.05] tracking-[-0.045em] text-balance">{title}</h1>
      <p className="mt-3 leading-relaxed text-copy">{children}</p>
    </div>
  );
}

type FieldProps = { label: string } & Omit<InputHTMLAttributes<HTMLInputElement>, 'id'>;

export function AuthField({ label, className, children, ...input }: FieldProps & { children?: ReactNode }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="text-sm font-bold text-deep-900">
        {label}
      </label>
      <div className="relative mt-2">
        <input
          id={id}
          className={cn(
            'block h-[3.25rem] w-full rounded-xl border border-line-strong bg-white px-4 text-base text-copy transition-[border-color,box-shadow] duration-200 placeholder:text-muted-soft hover:border-deep-900/40 focus:border-azure focus:outline-none focus:ring-4 focus:ring-azure/15',
            className,
          )}
          {...input}
        />
        {children}
      </div>
    </div>
  );
}

export function PasswordField(props: Omit<FieldProps, 'type'>) {
  const [show, setShow] = useState(false);
  const Icon = show ? EyeOff : Eye;
  return (
    <AuthField {...props} type={show ? 'text' : 'password'} className="pr-12">
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        aria-label={show ? 'Hide password' : 'Show password'}
        className="absolute inset-y-0 right-0 grid w-12 cursor-pointer place-items-center text-muted transition-colors hover:text-deep-900 focus-visible:-outline-offset-4"
      >
        <Icon className="h-[1.125rem] w-[1.125rem]" aria-hidden="true" />
      </button>
    </AuthField>
  );
}

export function AuthNotice({ tone, children }: { tone: 'error' | 'info'; children: ReactNode }) {
  const error = tone === 'error';
  const Icon = error ? AlertCircle : CheckCircle2;
  return (
    <div
      role={error ? 'alert' : 'status'}
      className={cn(
        'flex gap-2.5 rounded-xl border px-4 py-3.5 text-sm font-medium leading-snug',
        error ? 'border-loss/30 bg-loss-soft text-loss' : 'border-azure/25 bg-mist text-deep-900',
      )}
    >
      <Icon className={cn('mt-px h-4 w-4 shrink-0', !error && 'text-azure')} aria-hidden="true" />
      <span>{children}</span>
    </div>
  );
}

export function AuthSubmit({ loading, children }: { loading: boolean; children: ReactNode }) {
  return (
    <button
      type="submit"
      disabled={loading}
      aria-busy={loading}
      className="inline-flex h-[3.25rem] w-full cursor-pointer items-center justify-center gap-2 rounded-[0.625rem] bg-azure px-6 text-base font-bold text-white transition-[background-color,transform] duration-200 hover:bg-azure-deep active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}

/** Secondary actions under the form. Also used on links. */
export const authLink = 'inline-flex min-h-11 cursor-pointer items-center gap-1.5 text-sm font-bold text-azure-deep transition-colors hover:text-deep-900';
