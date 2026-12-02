'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, CreditCard, Lock, MapPin, ShieldCheck } from 'lucide-react';
import { apiFetch, errorMessage } from '@/lib/api';
import { formatMoney, toStripeItem } from '@/lib/catalog';
import { useStore } from '@/components/providers/StoreProvider';

const provinces = ['kpk', 'punjab', 'balochistan', 'sindh'];
const emptyAddress = { city: '', postalCode: '', province: '', streetAddress: '' };

export default function CheckoutPage() {
  const { user, authLoading, cart, cartCount, subtotal, clearCart } = useStore();
  const [address, setAddress] = useState(emptyAddress);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [couponCode, setCouponCode] = useState('');
  const [discount, setDiscount] = useState(0);

  const handleChange = (event) => {
    setAddress((current) => ({ ...current, [event.target.name]: event.target.value }));
  };

  const applyCoupon = async () => {
    setMessage('');
    const result = await apiFetch('/api/features/coupons/validate', {
      method: 'POST',
      body: JSON.stringify({ code: couponCode, subtotal })
    });
    if (!result.ok) {
      setDiscount(0);
      setMessage(errorMessage(result.data, 'Coupon could not be applied.'));
      return;
    }
    setDiscount(Number(result.data.discount) || 0);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setMessage('');

    if (!user) {
      setMessage('Please sign in before placing your order.');
      return;
    }

    if (cart.length === 0) {
      setMessage('Your bag is empty. Add products before checking out.');
      return;
    }

    setSubmitting(true);

    try {
      const addressResult = await apiFetch('/api/address', {
        method: 'POST',
        body: JSON.stringify({
          userID: user.id || user._id,
          city: address.city,
          postalCode: Number(address.postalCode),
          province: address.province,
          streetAddress: address.streetAddress
        })
      });

      if (!addressResult.ok) {
        throw new Error(errorMessage(addressResult.data, 'Unable to save your address.'));
      }

      const checkoutResult = await apiFetch('/api/stripe/create-checkout-session', {
        method: 'POST',
        body: JSON.stringify({
          items: cart.map((item) => toStripeItem(item)),
          email: user.email
        })
      });

      if (!checkoutResult.ok || !checkoutResult.data?.url) {
        throw new Error(errorMessage(checkoutResult.data, 'Unable to start secure checkout.'));
      }

      window.sessionStorage.setItem(
        'luma-checkout-items',
        JSON.stringify(cart.map((item) => ({ id: item.id, quantity: item.quantity })))
      );
      window.location.href = checkoutResult.data.url;
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to start checkout.');
      setSubmitting(false);
    }
  };

  if (!authLoading && !user) {
    return (
      <main className="mx-auto flex min-h-[65vh] max-w-2xl flex-col items-center justify-center px-4 py-20 text-center">
        <div className="grid h-16 w-16 place-items-center rounded-full bg-indigo-50 text-indigo-600">
          <Lock className="h-7 w-7" />
        </div>
        <h1 className="mt-6 text-3xl font-black tracking-tight text-slate-950">Sign in to checkout</h1>
        <p className="mt-3 max-w-md text-sm leading-7 text-slate-500">
          Your account lets us save your delivery address, cart, and order history. Sign in and
          you&apos;ll come right back here.
        </p>
        <Link
          href="/login?next=/checkout"
          className="mt-8 rounded-full bg-slate-950 px-7 py-3.5 text-sm font-bold text-white transition hover:bg-slate-800"
        >
          Sign in securely
        </Link>
      </main>
    );
  }

  return (
    <main className="min-h-[70vh] bg-slate-50/70">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <Link
          href="/cart"
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 transition hover:text-indigo-600"
        >
          <ArrowLeft className="h-4 w-4" /> Back to bag
        </Link>

        <div className="mt-6">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-600">Almost there</p>
          <h1 className="mt-2 text-4xl font-black tracking-tight text-slate-950 sm:text-5xl">
            Secure checkout
          </h1>
        </div>

        {message && (
          <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {message}
          </div>
        )}

        {cart.length === 0 ? (
          <div className="mt-10 rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <h2 className="text-xl font-bold text-slate-900">Your bag is empty</h2>
            <Link href="/shop" className="mt-6 inline-flex rounded-full bg-slate-950 px-6 py-3 text-sm font-bold text-white">
              Browse products
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-10 grid gap-8 lg:grid-cols-[1fr_380px]">
            <section className="space-y-6">
              <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
                <div className="flex items-center gap-3">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-50 text-indigo-600">
                    <MapPin className="h-5 w-5" />
                  </span>
                  <div>
                    <h2 className="text-lg font-black text-slate-950">Delivery address</h2>
                    <p className="text-xs text-slate-500">Saved to your account when you pay.</p>
                  </div>
                </div>

                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  <label className="text-sm font-semibold text-slate-700">
                    City
                    <input
                      name="city"
                      value={address.city}
                      onChange={handleChange}
                      required
                      placeholder="Lahore"
                      className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 font-normal outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50"
                    />
                  </label>
                  <label className="text-sm font-semibold text-slate-700">
                    Postal code
                    <input
                      name="postalCode"
                      type="number"
                      min="0"
                      value={address.postalCode}
                      onChange={handleChange}
                      required
                      placeholder="54000"
                      className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 font-normal outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50"
                    />
                  </label>
                  <label className="text-sm font-semibold text-slate-700 sm:col-span-2">
                    Province
                    <select
                      name="province"
                      value={address.province}
                      onChange={handleChange}
                      required
                      className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 font-normal outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50"
                    >
                      <option value="">Select province</option>
                      {provinces.map((province) => (
                        <option key={province} value={province}>
                          {province.charAt(0).toUpperCase() + province.slice(1)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="text-sm font-semibold text-slate-700 sm:col-span-2">
                    Street address
                    <input
                      name="streetAddress"
                      value={address.streetAddress}
                      onChange={handleChange}
                      required
                      placeholder="House 12, Main Street"
                      className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 font-normal outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50"
                    />
                  </label>
                </div>
              </div>

              <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
                <div className="flex items-center gap-3">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-slate-100 text-slate-700">
                    <CreditCard className="h-5 w-5" />
                  </span>
                  <div>
                    <h2 className="text-lg font-black text-slate-950">Payment</h2>
                    <p className="text-xs text-slate-500">You&apos;ll be redirected to Stripe.</p>
                  </div>
                </div>
                <div className="mt-6 flex items-start gap-3 rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                  <p>
                    Card details are entered on Stripe&apos;s secure checkout page. LUMA never sees or
                    stores your card number.
                  </p>
                </div>
              </div>
            </section>

            <aside className="h-fit rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:sticky lg:top-28">
              <h2 className="text-xl font-black text-slate-950">Your order</h2>
              <ul className="mt-5 space-y-4">
                {cart.map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-3 text-sm">
                    <span className="min-w-0 text-slate-600">
                      <span className="block truncate font-semibold text-slate-900">{item.name}</span>
                      Qty {item.quantity}
                    </span>
                    <span className="shrink-0 font-bold text-slate-900">
                      {formatMoney(item.price * item.quantity, item.currency)}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="mt-5 flex gap-2 border-t border-slate-200 pt-5">
                <input
                  value={couponCode}
                  onChange={(event) => setCouponCode(event.target.value.toUpperCase())}
                  placeholder="Coupon code"
                  className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                />
                <button type="button" onClick={() => void applyCoupon()} className="rounded-xl bg-slate-100 px-4 py-2.5 text-xs font-bold text-slate-700">
                  Apply
                </button>
              </div>

              <dl className="mt-6 space-y-2 border-t border-slate-200 pt-5 text-sm">
                <div className="flex justify-between text-slate-600">
                  <dt>Items ({cartCount})</dt>
                  <dd>{formatMoney(subtotal)}</dd>
                </div>
                <div className="flex justify-between text-slate-600">
                  <dt>Delivery</dt>
                  <dd className="font-semibold text-emerald-600">Included</dd>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-emerald-600">
                    <dt>Discount</dt>
                    <dd>-{formatMoney(discount)}</dd>
                  </div>
                )}
                <div className="flex justify-between border-t border-slate-200 pt-4 text-lg font-black text-slate-950">
                  <dt>Total</dt>
                  <dd>{formatMoney(Math.max(0, subtotal - discount))}</dd>
                </div>
              </dl>

              <button
                type="submit"
                disabled={submitting}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-indigo-600 px-5 py-4 text-sm font-bold text-white shadow-lg shadow-indigo-200 transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Lock className="h-4 w-4" />
                {submitting ? 'Redirecting to Stripe...' : `Pay ${formatMoney(Math.max(0, subtotal - discount))}`}
              </button>
              <p className="mt-3 text-center text-xs text-slate-400">
                Test mode: use 4242 4242 4242 4242
              </p>
              <button
                type="button"
                onClick={() => clearCart()}
                className="mx-auto mt-3 block text-xs font-medium text-slate-400 transition hover:text-red-600"
              >
                Clear bag
              </button>
            </aside>
          </form>
        )}
      </div>
    </main>
  );
}
