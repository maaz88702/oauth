'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  CreditCard,
  LogOut,
  MapPin,
  Package,
  Plus,
  RefreshCw,
  ShoppingBag,
  UserRound,
  Bell,
  Pencil,
  Trash2,
  Heart
} from 'lucide-react';
import { apiFetch, errorMessage } from '@/lib/api';
import { formatMoney } from '@/lib/catalog';
import { useStore } from '@/components/providers/StoreProvider';

const provinces = ['kpk', 'punjab', 'balochistan', 'sindh'];
const emptyAddress = { city: '', postalCode: '', province: '', streetAddress: '', isDefault: false };

const idOf = (value) => {
  if (!value) return '';
  if (typeof value === 'object') return String(value._id || value.id || '');
  return String(value);
};

const formatDate = (value) => {
  if (!value) return '-';
  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleDateString();
};

export default function AccountPage() {
  const { user, authLoading, signOut, cartCount, subtotal, notify } = useStore();
  const [addresses, setAddresses] = useState([]);
  const [orders, setOrders] = useState([]);
  const [payments, setPayments] = useState([]);
  const [address, setAddress] = useState(emptyAddress);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [notifications, setNotifications] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [editingAddress, setEditingAddress] = useState('');

  const userId = idOf(user);

  const loadAccountData = useCallback(async () => {
    if (!userId) return;

    try {
      const [addressResult, orderResult, paymentResult, notificationResult, wishlistResult] = await Promise.allSettled([
        apiFetch('/api/features/addresses'),
        apiFetch('/api/order'),
        apiFetch('/api/payment'),
        apiFetch('/api/features/notifications'),
        apiFetch('/api/features/wishlist')
      ]);

      const addressList =
        addressResult.status === 'fulfilled' && addressResult.value.ok && Array.isArray(addressResult.value.data?.items)
          ? addressResult.value.data.items
          : [];

      const orderList =
        orderResult.status === 'fulfilled' && orderResult.value.ok && Array.isArray(orderResult.value.data)
          ? orderResult.value.data.filter((entry) => idOf(entry.user_id) === userId)
          : [];

      const orderIds = new Set(orderList.map((entry) => idOf(entry)));
      const paymentList =
        paymentResult.status === 'fulfilled' && paymentResult.value.ok && Array.isArray(paymentResult.value.data)
          ? paymentResult.value.data.filter((entry) => orderIds.has(idOf(entry.order_id)))
          : [];

      setAddresses(addressList);
      setOrders(orderList);
      setPayments(paymentList);
      setNotifications(
        notificationResult.status === 'fulfilled' && notificationResult.value.ok && Array.isArray(notificationResult.value.data?.items)
          ? notificationResult.value.data.items
          : []
      );
      setWishlist(
        wishlistResult.status === 'fulfilled' && wishlistResult.value.ok && Array.isArray(wishlistResult.value.data?.items)
          ? wishlistResult.value.data.items
          : []
      );
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    void loadAccountData();
  }, [loadAccountData]);

  const handleAddressChange = (event) => {
    setAddress((current) => ({ ...current, [event.target.name]: event.target.value }));
  };

  const handleAddressSubmit = async (event) => {
    event.preventDefault();
    setMessage('');
    setSaving(true);

    try {
      const result = await apiFetch(editingAddress ? `/api/features/addresses/${editingAddress}` : '/api/features/addresses', {
        method: editingAddress ? 'PATCH' : 'POST',
        body: JSON.stringify({
          city: address.city,
          postalCode: Number(address.postalCode),
          province: address.province,
          streetAddress: address.streetAddress,
          isDefault: address.isDefault
        })
      });

      if (!result.ok) {
        throw new Error(errorMessage(result.data, 'Unable to save address.'));
      }

      setAddress(emptyAddress);
      setEditingAddress('');
      notify('Address saved to your account');
      await loadAccountData();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to save address.');
    } finally {
      setSaving(false);
    }
  };

  if (!authLoading && !user) {
    return (
      <main className="mx-auto flex min-h-[65vh] max-w-2xl flex-col items-center justify-center px-4 py-20 text-center">
        <div className="grid h-16 w-16 place-items-center rounded-full bg-indigo-50 text-indigo-600">
          <UserRound className="h-7 w-7" />
        </div>
        <h1 className="mt-6 text-3xl font-black tracking-tight text-slate-950">Your account</h1>
        <p className="mt-3 max-w-md text-sm leading-7 text-slate-500">
          Sign in to see your saved addresses, orders, and payment history.
        </p>
        <Link
          href="/login?next=/account"
          className="mt-8 rounded-full bg-slate-950 px-7 py-3.5 text-sm font-bold text-white transition hover:bg-slate-800"
        >
          Sign in
        </Link>
      </main>
    );
  }

  return (
    <main className="min-h-[70vh] bg-slate-50/70">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-600">My LUMA</p>
            <h1 className="mt-2 text-4xl font-black tracking-tight text-slate-950 sm:text-5xl">
              Welcome back{user?.name ? `, ${user.name.split(' ')[0]}` : ''}
            </h1>
            <p className="mt-3 text-sm text-slate-500">{user?.email}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/cart"
              className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-slate-300"
            >
              <ShoppingBag className="h-4 w-4" /> Bag ({cartCount}) · {formatMoney(subtotal)}
            </Link>
            <button
              type="button"
              onClick={() => void signOut()}
              className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-red-200 hover:text-red-600"
            >
              <LogOut className="h-4 w-4" /> Sign out
            </button>
          </div>
        </div>

        <div className="mt-10 grid gap-8 lg:grid-cols-[320px_1fr]">
          <aside className="space-y-5">
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="grid h-14 w-14 place-items-center rounded-2xl bg-slate-950 text-lg font-black text-white">
                {user?.name?.charAt(0)?.toUpperCase() || 'L'}
              </div>
              <h2 className="mt-4 text-lg font-black text-slate-950">{user?.name || 'LUMA customer'}</h2>
              <p className="mt-1 break-all text-sm text-slate-500">{user?.email}</p>
              {user?.phone && <p className="mt-2 text-sm text-slate-500">{user.phone}</p>}
              <div className="mt-5 space-y-2 border-t border-slate-100 pt-5 text-sm text-slate-600">
                <p className="flex justify-between">
                  <span>Orders</span>
                  <strong className="text-slate-950">{orders.length}</strong>
                </p>
                <p className="flex justify-between">
                  <span>Addresses</span>
                  <strong className="text-slate-950">{addresses.length}</strong>
                </p>
                <p className="flex justify-between">
                  <span>Payments</span>
                  <strong className="text-slate-950">{payments.length}</strong>
                </p>
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-rose-50 text-rose-600">
                  <Heart className="h-5 w-5" />
                </span>
                <h2 className="text-lg font-black text-slate-950">Wishlist</h2>
              </div>
              {wishlist.length === 0 ? (
                <p className="mt-5 text-sm text-slate-500">No saved products yet.</p>
              ) : (
                <ul className="mt-5 space-y-3">
                  {wishlist.map((entry) => (
                    <li key={idOf(entry)} className="flex items-center justify-between gap-3 rounded-2xl bg-slate-50 p-4">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-slate-900">{entry.name}</p>
                        <p className="mt-1 text-xs text-slate-500">{formatMoney(entry.price)}</p>
                      </div>
                      <Link href={`/product/${encodeURIComponent(idOf(entry))}`} className="shrink-0 text-xs font-bold text-indigo-600">
                        View
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center gap-2">
                <Plus className="h-4 w-4 text-indigo-600" />
                <h2 className="text-sm font-black uppercase tracking-widest text-slate-900">
                  Add address
                </h2>
              </div>
              {message && (
                <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700">{message}</p>
              )}
              <form onSubmit={handleAddressSubmit} className="mt-4 space-y-3">
                <input
                  name="city"
                  value={address.city}
                  onChange={handleAddressChange}
                  required
                  placeholder="City"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-400"
                />
                <input
                  name="postalCode"
                  type="number"
                  min="0"
                  value={address.postalCode}
                  onChange={handleAddressChange}
                  required
                  placeholder="Postal code"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-400"
                />
                <select
                  name="province"
                  value={address.province}
                  onChange={handleAddressChange}
                  required
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-indigo-400"
                >
                  <option value="">Select province</option>
                  {provinces.map((province) => (
                    <option key={province} value={province}>
                      {province}
                    </option>
                  ))}
                </select>
                <input
                  name="streetAddress"
                  value={address.streetAddress}
                  onChange={handleAddressChange}
                  required
                  placeholder="Street address"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-400"
                />
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-600">
                  <input
                    type="checkbox"
                    checked={address.isDefault}
                    onChange={(event) => setAddress((current) => ({ ...current, isDefault: event.target.checked }))}
                    className="accent-indigo-600"
                  />
                  Set as default address
                </label>
                <button
                  type="submit"
                  disabled={saving}
                  className="w-full rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-slate-800 disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Save address'}
                </button>
              </form>
            </div>
          </aside>

          <section className="space-y-8">
            <div id="orders" className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-50 text-indigo-600">
                    <Package className="h-5 w-5" />
                  </span>
                  <h2 className="text-xl font-black text-slate-950">Order history</h2>
                </div>
                <button
                  type="button"
                  onClick={() => void loadAccountData()}
                  aria-label="Refresh orders"
                  className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                >
                  <RefreshCw className="h-4 w-4" />
                </button>
              </div>

              {loading ? (
                <p className="mt-6 text-sm text-slate-400">Loading your orders...</p>
              ) : orders.length === 0 ? (
                <div className="mt-6 rounded-2xl bg-slate-50 p-8 text-center">
                  <p className="text-sm font-semibold text-slate-700">No orders yet</p>
                  <p className="mt-1 text-sm text-slate-500">Your completed orders will appear here.</p>
                  <Link href="/shop" className="mt-4 inline-flex rounded-full bg-slate-950 px-5 py-2.5 text-xs font-bold text-white">
                    Start shopping
                  </Link>
                </div>
              ) : (
                <div className="mt-6 space-y-4">
                  {orders.map((order) => (
                    <article key={idOf(order)} className="rounded-2xl border border-slate-200 p-5">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="text-xs text-slate-400">Order #{idOf(order).slice(-8)}</p>
                          <p className="mt-1 text-sm font-bold text-slate-900">
                            {formatDate(order.created_at || order.createdAt)}
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
                            {order.status || 'pending'}
                          </span>
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-bold ${
                              order.payment_status === 'paid'
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-amber-50 text-amber-700'
                            }`}
                          >
                            {order.payment_status || 'unpaid'}
                          </span>
                        </div>
                      </div>
                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                        <p className="text-sm text-slate-500">
                          {Array.isArray(order.orderItems) ? order.orderItems.length : 0} item(s)
                        </p>
                        <p className="text-lg font-black text-slate-950">
                          {formatMoney(order.total_amount)}
                        </p>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700">
                          Tracking: {order.trackingStatus || 'confirmed'}
                        </span>
                        {['pending', 'confirmed', 'processing'].includes(order.status) && (
                          <button
                            type="button"
                            onClick={async () => {
                              const result = await apiFetch(`/api/features/orders/${idOf(order)}/action`, {
                                method: 'POST',
                                body: JSON.stringify({ action: 'cancel', reason: 'Cancelled by customer' })
                              });
                              if (result.ok) await loadAccountData();
                            }}
                            className="rounded-full border border-rose-200 px-3 py-1 text-xs font-bold text-rose-600"
                          >
                            Cancel order
                          </button>
                        )}
                        {order.trackingStatus === 'delivered' && (
                          <button
                            type="button"
                            onClick={async () => {
                              const result = await apiFetch(`/api/features/orders/${idOf(order)}/action`, {
                                method: 'POST',
                                body: JSON.stringify({ action: 'return', reason: 'Return requested by customer' })
                              });
                              if (result.ok) await loadAccountData();
                            }}
                            className="rounded-full border border-amber-200 px-3 py-1 text-xs font-bold text-amber-700"
                          >
                            Request return
                          </button>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>

            <div className="grid gap-6 sm:grid-cols-2">
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex items-center gap-3">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-slate-100 text-slate-700">
                    <MapPin className="h-5 w-5" />
                  </span>
                  <h2 className="text-lg font-black text-slate-950">Saved addresses</h2>
                </div>
                {addresses.length === 0 ? (
                  <p className="mt-5 text-sm text-slate-500">No addresses saved yet.</p>
                ) : (
                  <ul className="mt-5 space-y-3">
                    {addresses.map((entry) => (
                      <li key={idOf(entry)} className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
                        <p className="font-semibold text-slate-900">{entry.streetAddress}</p>
                        <p className="mt-1">
                          {entry.city}, {entry.province} {entry.postalCode}
                        </p>
                        {entry.isDefault && (
                          <p className="mt-2 text-[11px] font-bold uppercase tracking-wide text-indigo-600">Default address</p>
                        )}
                        <div className="mt-3 flex gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingAddress(idOf(entry));
                              setAddress({
                                city: entry.city || '',
                                postalCode: entry.postalCode || '',
                                province: entry.province || '',
                                streetAddress: entry.streetAddress || '',
                                isDefault: Boolean(entry.isDefault)
                              });
                            }}
                            className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700"
                          >
                            <Pencil className="h-3 w-3" /> Edit
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              const result = await apiFetch(`/api/features/addresses/${idOf(entry)}`, { method: 'DELETE' });
                              if (result.ok) {
                                notify('Address deleted');
                                await loadAccountData();
                              }
                            }}
                            className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 text-xs font-bold text-rose-600"
                          >
                            <Trash2 className="h-3 w-3" /> Delete
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex items-center gap-3">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-50 text-emerald-600">
                    <CreditCard className="h-5 w-5" />
                  </span>
                  <h2 className="text-lg font-black text-slate-950">Payments</h2>
                </div>
                {payments.length === 0 ? (
                  <p className="mt-5 text-sm text-slate-500">No payments recorded yet.</p>
                ) : (
                  <ul className="mt-5 space-y-3">
                    {payments.map((payment) => (
                      <li key={idOf(payment)} className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-slate-900">{payment.payment_method}</span>
                          <span className="rounded-full bg-white px-2 py-0.5 text-xs font-bold text-slate-700">
                            {payment.status}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-400">
                          Order #{idOf(payment.order_id).slice(-8)} · {formatDate(payment.created_at)}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex items-center gap-3">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-50 text-indigo-600">
                    <Bell className="h-5 w-5" />
                  </span>
                  <h2 className="text-lg font-black text-slate-950">Notifications</h2>
                </div>
                {notifications.length === 0 ? (
                  <p className="mt-5 text-sm text-slate-500">No notifications yet.</p>
                ) : (
                  <ul className="mt-5 space-y-3">
                    {notifications.slice(0, 5).map((entry) => (
                      <li key={idOf(entry)} className="rounded-2xl bg-slate-50 p-4">
                        <p className="text-sm font-bold text-slate-900">{entry.title}</p>
                        <p className="mt-1 text-xs text-slate-500">{entry.message}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
