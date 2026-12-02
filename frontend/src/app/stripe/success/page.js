'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  ArrowRight,
  CheckCircle2,
  Clock3,
  Package,
  ShieldCheck
} from 'lucide-react';
import { apiFetch, errorMessage } from '@/lib/api';
import { formatMoney } from '@/lib/catalog';
import { useStore } from '@/components/providers/StoreProvider';

const formatCents = (amount, currency) => formatMoney((Number(amount) || 0) / 100, currency);

function SuccessContent() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get('session_id');
  const { user, authLoading, cart, cartReady, clearCart, notify } = useStore();
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(Boolean(sessionId));
  const [message, setMessage] = useState('');
  const [orderMessage, setOrderMessage] = useState('');
  const [orderSaved, setOrderSaved] = useState(false);
  const attemptedRef = useRef('');

  useEffect(() => {
    if (!sessionId) return undefined;

    let active = true;

    const load = async () => {
      try {
        const result = await apiFetch(`/api/stripe/session/${encodeURIComponent(sessionId)}`);

        if (!result.ok) {
          throw new Error(errorMessage(result.data, 'Unable to load the payment details.'));
        }

        if (active) setSession(result.data?.session || null);
      } catch (error) {
        if (active) setMessage(error instanceof Error ? error.message : 'Unable to load payment details.');
      } finally {
        if (active) setLoading(false);
      }
    };

    void load();

    return () => {
      active = false;
    };
  }, [sessionId]);

  useEffect(() => {
    if (!session || session.paymentStatus !== 'paid') return;
    if (authLoading || !cartReady) return;
    if (attemptedRef.current === session.id) return;

    attemptedRef.current = session.id;

    const saveOrder = async () => {
      const flag = `luma-order-created-${session.id}`;

      if (window.sessionStorage.getItem(flag)) {
        setOrderSaved(true);
        await clearCart();
        return;
      }

      if (!user) {
        setOrderMessage('Sign in to save this order to your account.');
        return;
      }

      if (cart.length === 0 || cart.some((item) => item.source !== 'mongo')) {
        setOrderMessage('Stripe demo items are charged securely but are not saved as store orders.');
        return;
      }

      try {
        const orderItemIds = [];

        for (const item of cart) {
          const result = await apiFetch('/api/orderitem', {
            method: 'POST',
            body: JSON.stringify({
              userId: user.id || user._id,
              productId: item.id,
              quantity: item.quantity
            })
          });

          const createdId = result.data?.newOrderItem?._id || result.data?.newOrderItem?.id;

          if (!result.ok || !createdId) {
            throw new Error(errorMessage(result.data, `Unable to save ${item.name}.`));
          }

          orderItemIds.push(createdId);
        }

        const orderResult = await apiFetch('/api/order', {
          method: 'POST',
          body: JSON.stringify({
            user_id: user.id || user._id,
            total_amount: (Number(session.amountTotal) || 0) / 100,
            orderItems: orderItemIds
          })
        });

        const orderId = orderResult.data?._id || orderResult.data?.id;

        if (!orderResult.ok || !orderId) {
          throw new Error(errorMessage(orderResult.data, 'Unable to create your order.'));
        }

        await apiFetch(`/api/order/${encodeURIComponent(orderId)}`, {
          method: 'PUT',
          body: JSON.stringify({ status: 'pending', payment_status: 'paid' })
        });

        const paymentResult = await apiFetch('/api/payment', {
          method: 'POST',
          body: JSON.stringify({
            order_id: orderId,
            payment_method: 'Stripe',
            status: 'success'
          })
        });

        if (!paymentResult.ok) {
          throw new Error(errorMessage(paymentResult.data, 'Unable to record your payment.'));
        }

        window.sessionStorage.setItem(flag, 'true');
        window.sessionStorage.removeItem('luma-checkout-items');
        setOrderSaved(true);
        setOrderMessage('Order and payment saved to your account.');
        notify('Your order has been saved');
        await clearCart();
      } catch (error) {
        setOrderMessage(error instanceof Error ? error.message : 'Unable to save your order.');
      }
    };

    void saveOrder();
  }, [session, authLoading, cartReady, user, cart, clearCart, notify]);

  const paid = session?.paymentStatus === 'paid';

  return (
    <main className="min-h-[70vh] bg-slate-50/70">
      <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6 lg:py-20">
        <div className="overflow-hidden rounded-[2rem] border border-slate-200 bg-white shadow-sm">
          <div className={`h-2 ${paid ? 'bg-emerald-500' : 'bg-amber-400'}`} />
          <div className="p-8 sm:p-12">
            <div
              className={`grid h-16 w-16 place-items-center rounded-full ${
                paid ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'
              }`}
            >
              {paid ? <CheckCircle2 className="h-8 w-8" /> : <Clock3 className="h-8 w-8" />}
            </div>

            <h1 className="mt-6 text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">
              {message
                ? 'We could not verify payment'
                : loading
                  ? 'Verifying your payment'
                  : paid
                    ? 'Payment successful'
                    : 'Payment pending'}
            </h1>
            <p className="mt-3 text-sm leading-7 text-slate-500 sm:text-base">
              {message ||
                (loading
                  ? 'Checking your secure Stripe session...'
                  : paid
                    ? 'Thank you for your order. Your payment has been confirmed by Stripe.'
                    : 'Stripe has not confirmed this payment yet. Refresh in a moment if needed.')}
            </p>

            {orderMessage && (
              <div className="mt-6 flex items-start gap-3 rounded-2xl bg-indigo-50 p-4 text-sm text-indigo-900">
                <Package className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600" />
                <p>{orderMessage}</p>
              </div>
            )}

            {orderSaved && (
              <div className="mt-3 flex items-center gap-2 text-sm font-semibold text-emerald-700">
                <ShieldCheck className="h-4 w-4" /> Saved in your order history
              </div>
            )}

            {session && (
              <dl className="mt-8 space-y-3 border-t border-slate-200 pt-7 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-slate-500">Session</dt>
                  <dd className="truncate font-mono text-xs text-slate-700">{session.id}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-slate-500">Status</dt>
                  <dd className="font-bold capitalize text-slate-900">{session.status}</dd>
                </div>
                {session.customerEmail && (
                  <div className="flex justify-between gap-4">
                    <dt className="text-slate-500">Email</dt>
                    <dd className="font-semibold text-slate-900">{session.customerEmail}</dd>
                  </div>
                )}
                <div className="flex justify-between gap-4 border-t border-slate-200 pt-4 text-base font-black text-slate-950">
                  <dt>Total paid</dt>
                  <dd>{formatCents(session.amountTotal, session.currency)}</dd>
                </div>
              </dl>
            )}

            {session?.items?.length > 0 && (
              <ul className="mt-5 space-y-2 border-t border-slate-200 pt-5 text-sm">
                {session.items.map((item, index) => (
                  <li key={`${item.name}-${index}`} className="flex justify-between gap-4">
                    <span className="text-slate-600">{item.name}</span>
                    <span className="font-semibold text-slate-900">
                      {item.quantity} × {formatCents(item.amount / item.quantity, session.currency)}
                    </span>
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/shop"
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-slate-950 px-5 py-3.5 text-sm font-bold text-white transition hover:bg-slate-800"
              >
                Continue shopping <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/account"
                className="inline-flex flex-1 items-center justify-center rounded-full border border-slate-200 px-5 py-3.5 text-sm font-bold text-slate-700 transition hover:border-slate-300"
              >
                View my account
              </Link>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

export default function StripeSuccessPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-[60vh] items-center justify-center bg-slate-50/70 text-sm text-slate-500">
          Verifying your payment...
        </main>
      }
    >
      <SuccessContent />
    </Suspense>
  );
}
