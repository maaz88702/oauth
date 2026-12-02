'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowRight, Eye, EyeOff, Lock, Mail, MapPin, UserRound } from 'lucide-react';
import { apiFetch, apiUrl, errorMessage } from '@/lib/api';
import { useStore } from '@/components/providers/StoreProvider';

const emptyForm = { name: '', email: '', password: '', phone: '', address: '' };

function SignupContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setUser, refreshUser } = useStore();
  const [form, setForm] = useState(emptyForm);
  const [message, setMessage] = useState('');
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const nextPath = searchParams.get('next') || '/account';

  const handleChange = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setMessage('');
    setLoading(true);

    const payload = {
      name: form.name,
      email: form.email,
      password: form.password
    };

    if (form.phone) payload.phone = form.phone;
    if (form.address) payload.address = form.address;

    try {
      const result = await apiFetch('/api/signup', {
        method: 'POST',
        body: JSON.stringify(payload)
      });

      if (!result.ok) {
        throw new Error(errorMessage(result.data, 'Unable to create your account.'));
      }

      setSuccess(true);
      setMessage('Account created! Setting up your store...');
      setUser(result.data?.user || null);
      void refreshUser();
      router.push(nextPath);
      router.refresh();
    } catch (error) {
      setSuccess(false);
      setMessage(error instanceof Error ? error.message : 'Unable to create your account.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-[75vh] bg-slate-50/70">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-2 lg:items-center lg:px-8 lg:py-20">
        <div className="mx-auto w-full max-w-md lg:order-2">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-600">Join LUMA</p>
          <h1 className="mt-2 text-4xl font-black tracking-tight text-slate-950 sm:text-5xl">
            Create your account
          </h1>
          <p className="mt-3 text-sm text-slate-500">
            Already have an account?{' '}
            <Link href="/login" className="font-bold text-indigo-600 hover:text-indigo-700">
              Sign in instead
            </Link>
          </p>

          {message && (
            <div
              className={`mt-6 rounded-2xl border px-4 py-3 text-sm ${
                success
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : 'border-red-200 bg-red-50 text-red-700'
              }`}
              role="status"
            >
              {message}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-8 space-y-4">
            <label className="block text-sm font-bold text-slate-700">
              Full name
              <span className="relative mt-2 block">
                <UserRound className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  name="name"
                  type="text"
                  autoComplete="name"
                  required
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Jane Doe"
                  className="w-full rounded-2xl border border-slate-200 bg-white py-3.5 pl-11 pr-4 font-normal outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50"
                />
              </span>
            </label>

            <label className="block text-sm font-bold text-slate-700">
              Email address
              <span className="relative mt-2 block">
                <Mail className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={form.email}
                  onChange={handleChange}
                  placeholder="you@example.com"
                  className="w-full rounded-2xl border border-slate-200 bg-white py-3.5 pl-11 pr-4 font-normal outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50"
                />
              </span>
            </label>

            <label className="block text-sm font-bold text-slate-700">
              Password
              <span className="relative mt-2 block">
                <Lock className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  minLength={12}
                  maxLength={72}
                  value={form.password}
                  onChange={handleChange}
                  placeholder="At least 12 characters"
                  className="w-full rounded-2xl border border-slate-200 bg-white py-3.5 pl-11 pr-12 font-normal outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </span>
            </label>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-bold text-slate-700">
                Phone <span className="text-xs font-normal text-slate-400">optional</span>
                <input
                  name="phone"
                  type="tel"
                  value={form.phone}
                  onChange={handleChange}
                  placeholder="0300 1234567"
                  className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3.5 font-normal outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50"
                />
              </label>
              <label className="block text-sm font-bold text-slate-700">
                Address <span className="text-xs font-normal text-slate-400">optional</span>
                <input
                  name="address"
                  type="text"
                  value={form.address}
                  onChange={handleChange}
                  placeholder="Street, city"
                  className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3.5 font-normal outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50"
                />
              </label>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-slate-950 px-5 py-4 text-sm font-bold text-white shadow-lg shadow-slate-900/10 transition hover:bg-slate-800 disabled:opacity-60"
            >
              {loading ? 'Creating account...' : 'Create account'} <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="my-7 flex items-center gap-4 text-xs uppercase tracking-widest text-slate-400">
            <span className="h-px flex-1 bg-slate-200" /> or <span className="h-px flex-1 bg-slate-200" />
          </div>

          <button
            type="button"
            onClick={() => window.location.assign(apiUrl('/auth/google'))}
            className="flex w-full items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 text-sm font-bold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
          >
            <svg aria-hidden="true" className="h-5 w-5" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M23.49 12.27c0-.78-.07-1.53-.2-2.27H12v4.3h6.44a5.5 5.5 0 0 1-2.39 3.61v3h3.87c2.27-2.09 3.57-5.17 3.57-8.64Z" />
              <path fill="#34A853" d="M12 24c3.24 0 5.96-1.08 7.95-2.92l-3.87-3c-1.08.72-2.46 1.15-4.08 1.15-3.14 0-5.8-2.12-6.75-4.97H1.25v3.09A12 12 0 0 0 12 24Z" />
              <path fill="#FBBC05" d="M5.25 14.26a7.2 7.2 0 0 1 0-4.52V6.65h-4a12 12 0 0 0 0 10.7l4-3.09Z" />
              <path fill="#EA4335" d="M12 4.77c1.77 0 3.35.61 4.6 1.82l3.45-3.45C17.95 1.17 15.24 0 12 0A12 12 0 0 0 1.25 6.65l4 3.09C6.2 6.89 8.86 4.77 12 4.77Z" />
            </svg>
            Continue with Google
          </button>

          <Link href="/" className="mt-8 block text-center text-sm font-medium text-slate-400 hover:text-slate-700">
            ← Back to store
          </Link>
        </div>

        <div className="hidden lg:order-1 lg:block">
          <div className="relative overflow-hidden rounded-[2.5rem] bg-gradient-to-br from-indigo-600 via-indigo-700 to-slate-900 px-10 py-14 text-white">
            <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-white/10 blur-3xl" />
            <MapPin className="relative h-8 w-8 text-indigo-200" />
            <h2 className="relative mt-6 text-4xl font-black leading-tight tracking-tight">
              A better shopping experience starts here.
            </h2>
            <p className="relative mt-5 text-sm leading-8 text-indigo-100">
              Save your details, sync your bag, and check out faster every time you shop.
            </p>
            <div className="relative mt-10 grid grid-cols-3 gap-3 text-center text-xs">
              {[
                ['Fast', 'Checkout'],
                ['Safe', 'Payments'],
                ['Easy', 'Returns']
              ].map(([top, bottom]) => (
                <div key={top} className="rounded-2xl bg-white/10 p-4 backdrop-blur">
                  <p className="text-lg font-black">{top}</p>
                  <p className="mt-1 text-indigo-100">{bottom}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

export default function SignupPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-[60vh] items-center justify-center text-sm text-slate-500">
          Loading sign up...
        </main>
      }
    >
      <SignupContent />
    </Suspense>
  );
}
