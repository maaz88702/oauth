'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff } from 'lucide-react';
import { apiFetch, errorMessage } from '@/lib/api';

export default function ResetPasswordPage() {
  const router = useRouter();
  const tokenRef = useRef('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [message, setMessage] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setMessage('');
    const token = tokenRef.current || new URLSearchParams(window.location.hash.slice(1)).get('token') || '';
    if (!token) {
      setMessage('This reset link is missing a token.');
      return;
    }
    if (password !== confirmPassword) {
      tokenRef.current = token;
      setMessage('Passwords do not match.');
      return;
    }
    tokenRef.current = token;
    window.history.replaceState(
      window.history.state,
      '',
      `${window.location.pathname}${window.location.search}`
    );
    setLoading(true);
    try {
      const result = await apiFetch('/api/features/password/reset', {
        method: 'POST',
        body: JSON.stringify({ token, password })
      });
      if (!result.ok) {
        setMessage(errorMessage(result.data, 'Unable to reset password.'));
        return;
      }
      setMessage('Password updated. Please sign in with your new password.');
      window.setTimeout(() => router.replace('/login'), 1200);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to reset password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="mx-auto max-w-md px-4 py-16">
      <h1 className="text-4xl font-black text-slate-950">Choose a new password</h1>
      <form onSubmit={submit} className="mt-8 space-y-4">
        {message && <p className="rounded-xl bg-slate-100 px-4 py-3 text-sm text-slate-700" role="status">{message}</p>}
        <div className="relative">
          <input
            type={showPassword ? 'text' : 'password'}
            required
            minLength={12}
            maxLength={72}
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="At least 12 characters"
            className="w-full rounded-xl border border-slate-200 px-4 py-3 pr-12"
          />
          <button
            type="button"
            onClick={() => setShowPassword((visible) => !visible)}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
            aria-label={showPassword ? 'Hide passwords' : 'Show passwords'}
            aria-pressed={showPassword}
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
        <input
          type={showPassword ? 'text' : 'password'}
          required
          minLength={12}
          maxLength={72}
          autoComplete="new-password"
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
          placeholder="Confirm new password"
          className="w-full rounded-xl border border-slate-200 px-4 py-3"
        />
        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-full bg-slate-950 px-5 py-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? 'Updating password...' : 'Update password'}
        </button>
      </form>
    </main>
  );
}
