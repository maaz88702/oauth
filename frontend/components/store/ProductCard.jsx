'use client';

import Link from 'next/link';
import { ArrowUpRight, Plus } from 'lucide-react';
import { formatMoney } from '@/lib/catalog';
import { useStore } from '@/components/providers/StoreProvider';

export default function ProductCard({ product, compact = false }) {
  const { addToCart } = useStore();

  return (
    <article
      className={`group relative flex flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-indigo-100 hover:shadow-xl hover:shadow-slate-900/5 ${
        compact ? '' : 'h-full'
      }`}
    >
      <Link href={`/product/${encodeURIComponent(product.id)}`} className="relative block overflow-hidden">
        <div className="grid aspect-[4/3] place-items-center bg-gradient-to-br from-slate-100 via-white to-indigo-50 text-6xl transition-transform duration-500 group-hover:scale-105">
          {product.image ? (
            <img
              src={product.image}
              alt={product.name}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <span aria-hidden="true">{product.emoji}</span>
          )}
        </div>
        <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-700 shadow-sm backdrop-blur">
          {product.badge}
        </span>
        <span className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full bg-white/90 text-slate-700 opacity-0 shadow-sm backdrop-blur transition group-hover:opacity-100">
          <ArrowUpRight className="h-4 w-4" />
        </span>
      </Link>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <p className="text-[11px] font-semibold uppercase tracking-widest text-indigo-600">
          {product.category}
        </p>
        <Link
          href={`/product/${encodeURIComponent(product.id)}`}
          className="mt-1.5 line-clamp-1 text-base font-bold text-slate-950 transition group-hover:text-indigo-700"
        >
          {product.name}
        </Link>
        {!compact && (
          <p className="mt-2 line-clamp-2 flex-1 text-sm leading-6 text-slate-500">
            {product.description}
          </p>
        )}
        <div className="mt-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-lg font-black text-slate-950">{formatMoney(product.price, product.currency)}</p>
            <p className="text-[11px] text-slate-400">Inclusive of taxes</p>
          </div>
          <button
            type="button"
            onClick={() => addToCart(product)}
            aria-label={`Add ${product.name} to bag`}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-slate-950 text-white shadow-lg shadow-slate-900/10 transition hover:bg-indigo-600 active:scale-95"
          >
            <Plus className="h-5 w-5" />
          </button>
        </div>
      </div>
    </article>
  );
}
