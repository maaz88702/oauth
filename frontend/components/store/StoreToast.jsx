'use client';

import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useStore } from '@/components/providers/StoreProvider';

export default function StoreToast() {
  const { toast, setToast } = useStore();

  if (!toast) return null;

  const Icon = toast.type === 'error' ? AlertCircle : toast.type === 'info' ? Info : CheckCircle2;

  return (
    <div className="fixed bottom-5 right-5 z-[60] flex max-w-sm items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3.5 shadow-2xl shadow-slate-900/10">
      <span
        className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${
          toast.type === 'error'
            ? 'bg-red-50 text-red-600'
            : toast.type === 'info'
              ? 'bg-slate-100 text-slate-600'
              : 'bg-emerald-50 text-emerald-600'
        }`}
      >
        <Icon className="h-4 w-4" />
      </span>
      <p className="text-sm font-medium text-slate-800">{toast.message}</p>
      <button
        type="button"
        onClick={() => setToast(null)}
        aria-label="Dismiss notification"
        className="ml-1 rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
