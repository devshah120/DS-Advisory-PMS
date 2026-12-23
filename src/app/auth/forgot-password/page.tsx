'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { apiClient } from '@/lib/api';
import { AuthField, AuthHeading, AuthNotice, AuthSubmit, PasswordField, authLink } from '@/components/site/forms/AuthFields';

type Step = 'request' | 'reset';

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>('request');

  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  // Step 1 — ask the backend to email a reset code.
  const handleRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setInfo('');
    try {
      const res = await apiClient
        .getClient()
        .post('/auth/forgot-password', { email });
      setInfo(res.data?.message || 'If an account exists, a reset code has been sent.');
      setStep('reset');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Could not send reset code. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Step 2 — verify the code and set the new password.
  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await apiClient
        .getClient()
        .post('/auth/reset-password', { email, otp, newPassword });
      router.push('/auth/login?reset=1');
    } catch (err: any) {
      const msg = err.response?.data?.message;
      setError(Array.isArray(msg) ? msg[0] : msg || 'Could not reset password. Please try again.');
      setLoading(false);
    }
  };

  return (
    <>
      <AuthHeading title={step === 'request' ? 'Reset your password' : 'Enter your reset code'}>
        {step === 'request' ? (
          'Enter your email and we’ll send you a 6-digit reset code.'
        ) : (
          <>
            Enter the code sent to <span className="break-words font-semibold text-copy">{email}</span> and choose a new password.
          </>
        )}
      </AuthHeading>

      {step === 'request' ? (
        <form key="request" onSubmit={handleRequest} className="space-y-5">
          {error && <AuthNotice tone="error">{error}</AuthNotice>}

          <AuthField
            label="Email address"
            type="email"
            required
            autoComplete="username"
            placeholder="you@yourfirm.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <AuthSubmit loading={loading}>Send reset code</AuthSubmit>
        </form>
      ) : (
        <form key="reset" onSubmit={handleReset} className="space-y-5">
          {error && <AuthNotice tone="error">{error}</AuthNotice>}
          {info && !error && <AuthNotice tone="info">{info}</AuthNotice>}

          <AuthField
            label="Reset code"
            inputMode="numeric"
            autoComplete="one-time-code"
            required
            autoFocus
            maxLength={6}
            placeholder="000000"
            className="num tracking-[0.2em]"
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
          />

          <PasswordField
            label="New password"
            required
            minLength={6}
            autoComplete="new-password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
          />

          <AuthSubmit loading={loading}>Reset password</AuthSubmit>
        </form>
      )}

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <Link href="/auth/login" className={authLink}>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to sign in
        </Link>
        {step === 'reset' && (
          <button
            type="button"
            onClick={() => {
              setStep('request');
              setError('');
              setOtp('');
              setNewPassword('');
            }}
            className={authLink}
          >
            Use a different email
          </button>
        )}
      </div>
    </>
  );
}
