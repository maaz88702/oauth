'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowRight, CreditCard, ShieldCheck } from 'lucide-react';
import ProductCard from '../../../components/store/ProductCard';
import { loadCatalog } from '@/lib/catalog';
import { useStore } from '@/components/providers/StoreProvider';

function StripeShopContent() {
  const searchParams = useSearchParams();
  const canceled = searchParams.get('canceled') === 'true';
  const { cartCount, subtotal, setCartOpen } = useStore();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');

  useEffect(() => {
    let active = true;

    const load = async () => {
      const result = await loadCatalog();

      if (!active) return;

      setProducts(result.products.filter((product) => product.source === 'stripe'));
      setMessage(result.message);
      setLoading(false);
    };

    void load();

    return () => {
      active = false;
    };
  }, []);

  return (
    <main className="min-h-[70vh] bg-slate-50/70">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <div className="relative overflow-hidden rounded-[2rem] bg-slate-950 px-6 py-12 text-white sm:px-10">
          <div className="absolute -right-16 -top-20 h-72 w-72 rounded-full bg-indigo-500/20 blur-3xl" />
          <div className="relative max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-bold uppercase tracking-widest text-indigo-200">
              <CreditCard className="h-3.5 w-3.5" /> Stripe demo store
            </span>
            <h1 className="mt-5 text-4xl font-black tracking-tight sm:text-5xl">Quick checkout picks</h1>
            <p className="mt-4 text-sm leading-7 text-slate-300 sm:text-base">
              A small collection served directly from the backend&apos;s Stripe catalog. Add items
              to your bag and use test card <code className="rounded bg-white/10 px-1.5 py-0.5">4242 4242 4242 4242</code>.
            </p>
          </div>
        </div>

        {canceled && (
          <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            Checkout was canceled. Your bag is still here.
          </div>
        )}

        <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_320px]">
          <section>
            {loading ? (
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {[0, 1, 2, 3, 4, 5].map((item) => (
                  <div key={item} className="h-96 animate-pulse rounded-3xl border border-slate-200 bg-white" />
                ))}
              </div>
            ) : products.length > 0 ? (
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {products.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            ) : (
              <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
                <p className="text-lg font-bold text-slate-900">No demo products available</p>
                <p className="mt-2 text-sm text-slate-500">{message}</p>
              </div>
            )}
          </section>

          <aside className="h-fit rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:sticky lg:top-28">
            <h2 className="text-xl font-black text-slate-950">Your quick bag</h2>
            <p className="mt-2 text-sm text-slate-500">
              {cartCount} item{cartCount === 1 ? '' : 's'} selected across the whole store.
            </p>
            <div className="mt-6 border-t border-slate-200 pt-5">
              <div className="flex items-center justify-between text-sm text-slate-600">
                <span>Subtotal</span>
                <span className="text-lg font-black text-slate-950">${subtotal.toFixed(2)}</span>
              </div>
              <button
                type="button"
                onClick={() => setCartOpen(true)}
                className="mt-5 w-full rounded-full bg-slate-950 px-5 py-3.5 text-sm font-bold text-white transition hover:bg-slate-800"
              >
                View bag
              </button>
              <Link
                href={cartCount > 0 ? '/checkout' : '/shop'}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-full border border-slate-200 px-5 py-3 text-sm font-bold text-slate-700 transition hover:border-slate-300"
              >
                {cartCount > 0 ? 'Go to checkout' : 'Browse all products'} <ArrowRight className="h-4 w-4" />
              </Link>
              <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-slate-400">
                <ShieldCheck className="h-3.5 w-3.5" /> No real charges in test mode
              </p>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}

export default function StripeShopPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-[60vh] items-center justify-center bg-slate-50/70 text-sm text-slate-500">
          Loading demo store...
        </main>
      }
    >
      <StripeShopContent />
    </Suspense>
  );
}
