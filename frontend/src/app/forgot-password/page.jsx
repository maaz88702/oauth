'use client';

import { useState } from 'react';
import { apiFetch, errorMessage } from '@/lib/api';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setMessage('');
    setLoading(true);
    try {
      const result = await apiFetch('/api/features/password/reset-request', {
        method: 'POST',
        body: JSON.stringify({ email })
      });
      if (!result.ok) {
        setMessage(errorMessage(result.data, 'Unable to prepare reset.'));
        return;
      }
      setMessage(result.data.message || 'If an account exists for this email, a reset link will be sent shortly.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to prepare reset.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="mx-auto max-w-md px-4 py-16">
      <h1 className="text-4xl font-black text-slate-950">Reset password</h1>
      <p className="mt-3 text-sm text-slate-500">Enter your account email.</p>
      <form onSubmit={submit} className="mt-8 space-y-4">
        {message && <p className="rounded-xl bg-slate-100 px-4 py-3 text-sm text-slate-700">{message}</p>}
        <input type="email" required autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" className="w-full rounded-xl border border-slate-200 px-4 py-3" />
        <button type="submit" disabled={loading} className="w-full rounded-full bg-slate-950 px-5 py-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-60">
          {loading ? 'Preparing reset...' : 'Prepare reset'}
        </button>
      </form>
    </main>
  );
}
