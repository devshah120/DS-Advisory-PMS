'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { apiClient } from '@/lib/api';
import { AuthField, AuthHeading, AuthNotice, AuthSubmit, PasswordField, authLink } from '@/components/site/forms/AuthFields';

// useSearchParams() forces this subtree to render on the client, so it must sit
// inside a Suspense boundary or the production build fails prerendering.
function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const justReset = searchParams.get('reset') === '1';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Set when the password was accepted but the account has a second factor.
  // It stands in for the password from here on, so the password itself is never
  // held in state across the two steps.
  const [challengeToken, setChallengeToken] = useState('');
  const [code, setCode] = useState('');
  const [useRecoveryCode, setUseRecoveryCode] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await apiClient.getClient().post('/auth/login', { email, password });

      if (res.data?.twoFactorRequired) {
        setChallengeToken(res.data.challengeToken);
        setPassword('');
        setLoading(false);
        return;
      }

      apiClient.setTokens(res.data);
      router.push('/dashboard');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Invalid email or password');
      setLoading(false);
    }
  };

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await apiClient.getClient().post('/auth/login/2fa', {
        challengeToken,
        code: code.trim(),
        isRecoveryCode: useRecoveryCode,
      });
      apiClient.setTokens(res.data);
      router.push('/dashboard');
    } catch (err: any) {
      const message = err.response?.data?.message;
      setError(
        (Array.isArray(message) ? message[0] : message) || 'That code was not accepted'
      );
      setLoading(false);
    }
  };

  const restart = () => {
    setChallengeToken('');
    setCode('');
    setUseRecoveryCode(false);
    setError('');
  };

  if (challengeToken) {
    return (
      <>
        <AuthHeading title="Confirm it’s you">
          {useRecoveryCode
            ? 'Enter one of the recovery codes you saved when you turned on two-factor authentication.'
            : 'Enter the 6-digit code from your authenticator app.'}
        </AuthHeading>

        <form onSubmit={handleVerifyCode} className="space-y-5">
          {error && <AuthNotice tone="error">{error}</AuthNotice>}

          <AuthField
            // Remount on a mode change so the new field takes focus.
            key={useRecoveryCode ? 'recovery' : 'app'}
            label={useRecoveryCode ? 'Recovery code' : 'Authentication code'}
            required
            autoFocus
            // A 6-digit app code should raise a numeric keypad; a recovery code
            // is alphanumeric, so leave the keyboard alone in that mode.
            inputMode={useRecoveryCode ? 'text' : 'numeric'}
            autoComplete="one-time-code"
            placeholder={useRecoveryCode ? 'XXXX-XXXX' : '000000'}
            className="num tracking-[0.2em]"
            value={code}
            onChange={(e) =>
              setCode(
                useRecoveryCode
                  ? e.target.value.toUpperCase()
                  : e.target.value.replace(/[^\d]/g, '').slice(0, 6)
              )
            }
          />

          <AuthSubmit loading={loading}>Verify and sign in</AuthSubmit>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <button type="button" onClick={restart} className={authLink}>
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to sign in
            </button>
            <button
              type="button"
              onClick={() => {
                setUseRecoveryCode((v) => !v);
                setCode('');
                setError('');
              }}
              className={authLink}
            >
              {useRecoveryCode ? 'Use authenticator app' : 'Use a recovery code'}
            </button>
          </div>
        </form>
      </>
    );
  }

  return (
    <>
      <AuthHeading title="Sign in">Open your Orbit 360 workspace.</AuthHeading>

      <form onSubmit={handleLogin} className="space-y-5">
        {justReset && !error && (
          <AuthNotice tone="info">Password reset. Sign in with your new password.</AuthNotice>
        )}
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

        <PasswordField
          label="Password"
          required
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        <div className="flex items-center justify-between gap-3">
          <label className="flex cursor-pointer items-center gap-2.5 text-sm text-copy/85">
            <input type="checkbox" className="h-[1.125rem] w-[1.125rem] cursor-pointer accent-deep-900" />
            Remember me
          </label>
          <Link href="/auth/forgot-password" className={authLink}>
            Forgot password?
          </Link>
        </div>

        <AuthSubmit loading={loading}>Sign in</AuthSubmit>
      </form>
    </>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}
