'use client';

import Link from 'next/link';
import { LockKeyhole } from 'lucide-react';
import { useStore } from '@/components/providers/StoreProvider';

export default function AdminGuard({ children }) {
  const { user, authLoading } = useStore();

  if (authLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="animate-pulse space-y-4">
          <div className="h-10 w-56 rounded-xl bg-slate-100" />
          <div className="h-64 rounded-3xl bg-slate-100" />
        </div>
      </div>
    );
  }

  if (!user || user.role !== 'admin') {
    return (
      <main className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-4 py-20 text-center">
        <div className="grid h-16 w-16 place-items-center rounded-full bg-indigo-50 text-indigo-600">
          <LockKeyhole className="h-7 w-7" />
        </div>
        <h1 className="mt-6 text-3xl font-black tracking-tight text-slate-950">Admin area</h1>
        <p className="mt-3 text-sm leading-7 text-slate-500">
          {user
            ? 'Your account does not have admin access. Contact an administrator if you need it.'
            : 'Sign in with an administrator account to manage the store.'}
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href={user ? '/account' : '/login?next=/dashboard'} className="inline-flex rounded-full bg-slate-950 px-6 py-3 text-sm font-bold text-white transition hover:bg-slate-800">
            {user ? 'Go to my account' : 'Sign in'}
          </Link>
          <Link href="/shop" className="inline-flex rounded-full border border-slate-200 px-6 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-50">
            Back to store
          </Link>
        </div>
      </main>
    );
  }

  return children;
}
