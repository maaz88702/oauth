'use client';

import { useCallback, useEffect, useState } from 'react';
import { Eye, Plus, Trash2 } from 'lucide-react';
import { formatDate, idOf, labelOf, listAdmin, readAdmin, statusTone, writeAdmin } from '@/lib/admin';
import { formatMoney } from '@/lib/catalog';
import { useStore } from '@/components/providers/StoreProvider';
import {
  Alert,
  Badge,
  Card,
  ConfirmDialog,
  EmptyState,
  Field,
  Modal,
  Pagination,
  PageHeader,
  Table,
  inputClass,
  primaryButtonClass,
  secondaryButtonClass
} from '@/components/admin/ui';

const orderStatuses = ['pending', 'shipped', 'delivered', 'cancelled'];
const paymentStatuses = ['unpaid', 'paid', 'failed', 'refunded'];

function OrderForm({ users, items, onClose, onSaved }) {
  const { notify } = useStore();
  const [userId, setUserId] = useState(idOf(users[0]) || '');
  const [selected, setSelected] = useState([]);
  const [status, setStatus] = useState('pending');
  const [paymentStatus, setPaymentStatus] = useState('unpaid');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const suggestedTotal = items
    .filter((item) => selected.includes(idOf(item)))
    .reduce(
      (sum, item) => sum + (Number(item.productId?.price) || 0) * (Number(item.quantity) || 1),
      0
    );
  const [totalOverride, setTotalOverride] = useState(null);
  const total = totalOverride ?? suggestedTotal.toFixed(2);

  const toggleItem = (id) =>
    setSelected((current) =>
      current.includes(id) ? current.filter((entry) => entry !== id) : [...current, id]
    );

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');

    try {
      await writeAdmin('/orders', {
        method: 'POST',
        body: {
          user_id: userId,
          total_amount: Number(total),
          orderItems: selected,
          status,
          payment_status: paymentStatus
        }
      });
      notify('Order created');
      onSaved();
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open onClose={onClose} wide title="Create order" description="Pick a customer and the items in this order.">
      <form onSubmit={submit} className="space-y-4">
        <Alert message={error} />

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Customer">
            <select required value={userId} onChange={(event) => setUserId(event.target.value)} className={inputClass}>
              <option value="">Select customer</option>
              {users.map((user) => (
                <option key={idOf(user)} value={idOf(user)}>
                  {user.name} · {user.email}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Total amount">
            <input
              required
              type="number"
              min="0"
              step="0.01"
              value={total}
              onChange={(event) => setTotalOverride(event.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label="Order status">
            <select value={status} onChange={(event) => setStatus(event.target.value)} className={inputClass}>
              {orderStatuses.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Payment status">
            <select value={paymentStatus} onChange={(event) => setPaymentStatus(event.target.value)} className={inputClass}>
              {paymentStatuses.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <Field label="Order items" hint="Suggested total is calculated from the selected items.">
          <div className="max-h-52 space-y-2 overflow-y-auto rounded-xl border border-slate-200 p-3">
            {items.length === 0 ? (
              <p className="text-xs text-slate-500">No order items exist yet. Create one from “Other records”.</p>
            ) : (
              items.map((item) => {
                const checked = selected.includes(idOf(item));

                return (
                  <label key={idOf(item)} className="flex items-center gap-3 rounded-lg px-2 py-1.5 text-sm hover:bg-slate-50">
                    <input type="checkbox" checked={checked} onChange={() => toggleItem(idOf(item))} />
                    <span className="flex-1 text-slate-700">{labelOf(item.productId)}</span>
                    <span className="text-xs text-slate-400">x{item.quantity}</span>
                    <span className="text-xs font-bold text-slate-600">
                      {formatMoney((Number(item.productId?.price) || 0) * (Number(item.quantity) || 1))}
                    </span>
                  </label>
                );
              })
            )}
          </div>
        </Field>

        <div className="flex flex-wrap justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} className={secondaryButtonClass}>
            Cancel
          </button>
          <button type="submit" disabled={saving || !userId || selected.length === 0} className={primaryButtonClass}>
            {saving ? 'Creating...' : 'Create order'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function OrderDetails({ order, onClose }) {
  return (
    <Modal open onClose={onClose} wide title={`Order #${idOf(order).slice(-8)}`} description={`Placed ${formatDate(order.created_at, true)}`}>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl bg-slate-50 p-4">
          <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Customer</p>
          <p className="mt-2 text-sm font-bold text-slate-900">{labelOf(order.user_id)}</p>
          <p className="text-xs text-slate-500">{order.user_id?.email}</p>
        </div>
        <div className="rounded-2xl bg-slate-50 p-4">
          <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Summary</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Badge tone={statusTone(order.status)}>{order.status}</Badge>
            <Badge tone={statusTone(order.payment_status)}>{order.payment_status}</Badge>
          </div>
          <p className="mt-2 text-lg font-black text-slate-950">{formatMoney(order.total_amount)}</p>
        </div>
      </div>

      <div className="mt-5">
        <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">Items</p>
        <div className="space-y-2">
          {(order.orderItems || []).map((item) => (
            <div key={idOf(item)} className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 px-3 py-2.5 text-sm">
              <span className="font-semibold text-slate-800">{labelOf(item.productId || item)}</span>
              <span className="text-xs text-slate-500">x{item.quantity}</span>
            </div>
          ))}
          {(!order.orderItems || order.orderItems.length === 0) && <p className="text-sm text-slate-500">No items.</p>}
        </div>
      </div>
    </Modal>
  );
}

export default function AdminOrdersPage() {
  const { notify } = useStore();
  const [data, setData] = useState({ items: [], page: 1, pages: 1, total: 0 });
  const [search, setSearch] = useState('');
  const [term, setTerm] = useState('');
  const [status, setStatus] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');
  const [creating, setCreating] = useState(false);
  const [details, setDetails] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [formData, setFormData] = useState({ users: [], items: [] });

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setTerm(search.trim());
      setPage(1);
    }, 300);

    return () => window.clearTimeout(timer);
  }, [search]);

  const load = useCallback(async () => {
    setLoading(true);

    try {
      setData(
        await listAdmin('/orders', {
          search: term,
          status,
          payment_status: paymentStatus,
          sort,
          page,
          limit: 10
        })
      );
      setError('');
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }, [term, status, paymentStatus, sort, page]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const openCreate = async () => {
    try {
      const [users, items] = await Promise.all([
        listAdmin('/users', { limit: 100 }),
        listAdmin('/order-items', { limit: 100 })
      ]);
      setFormData({ users: users.items, items: items.items });
      setCreating(true);
    } catch (loadError) {
      setError(loadError.message);
    }
  };

  const patchOrder = async (order, field, value) => {
    setBusyId(idOf(order));

    try {
      await writeAdmin(`/orders/${idOf(order)}`, { method: 'PUT', body: { [field]: value } });
      notify('Order updated');
      await load();
    } catch (patchError) {
      setError(patchError.message);
    } finally {
      setBusyId('');
    }
  };

  const openDetails = async (order) => {
    setBusyId(idOf(order));

    try {
      const response = await readAdmin(`/orders/${idOf(order)}`, 'Unable to load order.');
      setDetails(response.order || response);
    } catch (detailsError) {
      setError(detailsError.message);
    } finally {
      setBusyId('');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;

    setBusyId(idOf(deleteTarget));

    try {
      await writeAdmin(`/orders/${idOf(deleteTarget)}`, { method: 'DELETE' });
      notify('Order deleted');
      setDeleteTarget(null);
      await load();
    } catch (deleteError) {
      setError(deleteError.message);
    } finally {
      setBusyId('');
    }
  };

  return (
    <main>
      <PageHeader
        title="Orders"
        description="Track fulfilment, update payment status and create orders manually."
        action={
          <button type="button" onClick={() => void openCreate()} className={primaryButtonClass}>
            <Plus className="h-4 w-4" /> Create order
          </button>
        }
      />

      <Alert message={error} />

      <Card>
        <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search orders or customers"
            className={inputClass}
            aria-label="Search orders"
          />
          <select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }} className={inputClass} aria-label="Filter by order status">
            <option value="">All order statuses</option>
            {orderStatuses.map((option) => <option key={option} value={option}>{option}</option>)}
          </select>
          <select value={paymentStatus} onChange={(event) => { setPaymentStatus(event.target.value); setPage(1); }} className={inputClass} aria-label="Filter by payment status">
            <option value="">All payment statuses</option>
            {paymentStatuses.map((option) => <option key={option} value={option}>{option}</option>)}
          </select>
          <select value={sort} onChange={(event) => { setSort(event.target.value); setPage(1); }} className={inputClass} aria-label="Sort orders">
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="total_desc">Total: high to low</option>
            <option value="total_asc">Total: low to high</option>
          </select>
        </div>

        {loading ? (
          <div className="h-48 animate-pulse rounded-2xl bg-slate-100" />
        ) : (
          <>
            <Table
              columns={[
                {
                  key: '_id',
                  label: 'Order',
                  render: (order) => <span className="font-mono text-xs">#{idOf(order).slice(-8)}</span>
                },
                { key: 'user_id', label: 'Customer', render: (order) => labelOf(order.user_id) },
                { key: 'total_amount', label: 'Total', render: (order) => formatMoney(order.total_amount) },
                {
                  key: 'status',
                  label: 'Fulfilment',
                  render: (order) => (
                    <select
                      value={order.status}
                      disabled={busyId === idOf(order)}
                      onChange={(event) => void patchOrder(order, 'status', event.target.value)}
                      className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-700"
                      aria-label={`Fulfilment status for order ${idOf(order)}`}
                    >
                      {orderStatuses.map((option) => <option key={option} value={option}>{option}</option>)}
                    </select>
                  )
                },
                {
                  key: 'payment_status',
                  label: 'Payment',
                  render: (order) => (
                    <Badge tone={statusTone(order.payment_status)}>{order.payment_status}</Badge>
                  )
                },
                { key: 'created_at', label: 'Date', render: (order) => formatDate(order.created_at) },
                {
                  key: 'actions',
                  label: 'Actions',
                  render: (order) => (
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        disabled={busyId === idOf(order)}
                        onClick={() => void openDetails(order)}
                        className="rounded-lg bg-indigo-50 p-2 text-indigo-600 transition hover:bg-indigo-100"
                        aria-label={`View order ${idOf(order)}`}
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(order)}
                        className="rounded-lg bg-rose-50 p-2 text-rose-600 transition hover:bg-rose-100"
                        aria-label={`Delete order ${idOf(order)}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  )
                }
              ]}
              rows={data.items}
              empty={<EmptyState title="No orders found" description="Orders placed in the store will appear here." />}
            />
            <Pagination page={data.page} pages={data.pages} total={data.total} onPage={setPage} />
          </>
        )}
      </Card>

      {creating && (
        <OrderForm users={formData.users} items={formData.items} onClose={() => setCreating(false)} onSaved={() => { setCreating(false); void load(); }} />
      )}

      {details && <OrderDetails order={details} onClose={() => setDetails(null)} />}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete order?"
        message={`Order #${idOf(deleteTarget).slice(-8)} and its payment records will be permanently removed.`}
        busy={busyId === idOf(deleteTarget) && Boolean(deleteTarget)}
        onConfirm={() => void confirmDelete()}
      />
    </main>
  );
}
