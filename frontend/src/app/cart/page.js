'use client';

import Link from 'next/link';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, Truck } from 'lucide-react';
import { formatMoney } from '@/lib/catalog';
import { useStore } from '@/components/providers/StoreProvider';

const FREE_SHIPPING_THRESHOLD = 75;

export default function CartPage() {
  const {
    cart,
    cartCount,
    subtotal,
    updateQuantity,
    removeFromCart,
    user
  } = useStore();

  const remaining = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  const progress = Math.min(100, (subtotal / FREE_SHIPPING_THRESHOLD) * 100);

  return (
    <main className="min-h-[70vh] bg-slate-50/70">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <div className="mb-8">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-600">Your selection</p>
          <h1 className="mt-2 text-4xl font-black tracking-tight text-slate-950 sm:text-5xl">
            Shopping bag
          </h1>
          <p className="mt-3 text-sm text-slate-500">
            {cartCount === 0 ? 'Your bag is waiting for something good.' : `${cartCount} item${cartCount === 1 ? '' : 's'} in your bag.`}
          </p>
        </div>

        {cart.length === 0 ? (
          <div className="rounded-[2rem] border border-dashed border-slate-300 bg-white px-6 py-24 text-center">
            <div className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-slate-100 text-slate-400">
              <ShoppingBag className="h-9 w-9" />
            </div>
            <h2 className="mt-6 text-2xl font-black text-slate-950">Your bag is empty</h2>
            <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-slate-500">
              Explore the collection and add a few favorites. Your bag is saved on this device and
              synced with your account when you sign in.
            </p>
            <Link
              href="/shop"
              className="mt-8 inline-flex items-center gap-2 rounded-full bg-slate-950 px-7 py-3.5 text-sm font-bold text-white transition hover:bg-slate-800"
            >
              Browse products <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
            <section className="space-y-4">
              <div className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6">
                <div className="flex items-start gap-3 rounded-2xl bg-indigo-50 p-4 text-sm text-indigo-900">
                  <Truck className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600" />
                  <div className="flex-1">
                    <p className="font-semibold">
                      {remaining === 0
                        ? 'You unlocked free delivery!'
                        : `Add ${formatMoney(remaining)} more for free delivery`}
                    </p>
                    <div className="mt-3 h-2 overflow-hidden rounded-full bg-indigo-100">
                      <div
                        className="h-full rounded-full bg-indigo-600 transition-all duration-500"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {cart.map((item) => (
                <article
                  key={item.id}
                  className="flex flex-col gap-5 rounded-3xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:p-6"
                >
                  <Link
                    href={`/product/${encodeURIComponent(item.id)}`}
                    className="grid h-28 w-full shrink-0 place-items-center overflow-hidden rounded-2xl bg-gradient-to-br from-slate-100 to-indigo-50 text-5xl sm:h-24 sm:w-28"
                  >
                    {item.image ? (
                      <img src={item.image} alt={item.name} className="h-full w-full object-cover" />
                    ) : (
                      <span aria-hidden="true">{item.emoji}</span>
                    )}
                  </Link>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold uppercase tracking-widest text-indigo-600">
                      {item.category}
                    </p>
                    <Link
                      href={`/product/${encodeURIComponent(item.id)}`}
                      className="mt-1 block text-lg font-bold text-slate-950 transition hover:text-indigo-600"
                    >
                      {item.name}
                    </Link>
                    <p className="mt-1 line-clamp-1 text-sm text-slate-500">{item.description}</p>
                    <div className="mt-4 flex flex-wrap items-center gap-3">
                      <div className="flex items-center rounded-full border border-slate-200">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.id, item.quantity - 1)}
                          aria-label={`Decrease ${item.name} quantity`}
                          className="grid h-9 w-9 place-items-center rounded-full text-slate-600 hover:bg-slate-100"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-7 text-center text-sm font-bold text-slate-950">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.id, item.quantity + 1)}
                          aria-label={`Increase ${item.name} quantity`}
                          className="grid h-9 w-9 place-items-center rounded-full text-slate-600 hover:bg-slate-100"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.id)}
                        className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold text-slate-500 transition hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Remove
                      </button>
                    </div>
                  </div>
                  <p className="text-lg font-black text-slate-950 sm:text-right">
                    {formatMoney(item.price * item.quantity, item.currency)}
                  </p>
                </article>
              ))}

              <Link
                href="/shop"
                className="inline-flex items-center gap-2 pt-2 text-sm font-bold text-slate-600 transition hover:text-indigo-600"
              >
                <ArrowRight className="h-4 w-4 rotate-180" /> Continue shopping
              </Link>
            </section>

            <aside className="h-fit rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:sticky lg:top-28">
              <h2 className="text-xl font-black text-slate-950">Order summary</h2>
              <dl className="mt-6 space-y-3 text-sm">
                <div className="flex justify-between text-slate-600">
                  <dt>Subtotal</dt>
                  <dd className="font-semibold text-slate-900">{formatMoney(subtotal)}</dd>
                </div>
                <div className="flex justify-between text-slate-600">
                  <dt>Shipping</dt>
                  <dd className="font-semibold text-emerald-600">
                    {remaining === 0 ? 'Free' : 'Calculated next'}
                  </dd>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-4 text-base font-black text-slate-950">
                  <dt>Total</dt>
                  <dd>{formatMoney(subtotal)}</dd>
                </div>
              </dl>

              <Link
                href={user ? '/checkout' : '/login?next=/checkout'}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-indigo-600 px-5 py-4 text-sm font-bold text-white shadow-lg shadow-indigo-200 transition hover:bg-indigo-700"
              >
                {user ? 'Continue to checkout' : 'Sign in to checkout'} <ArrowRight className="h-4 w-4" />
              </Link>
              <p className="mt-3 text-center text-xs text-slate-400">
                Secure checkout powered by Stripe
              </p>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}
