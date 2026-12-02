'use client';

import { useCallback, useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { formatDate, idOf, labelOf, listAdmin, statusTone, writeAdmin } from '@/lib/admin';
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

const paymentStatuses = ['pending', 'success', 'failed'];
const methods = ['card', 'PayPal', 'Stripe'];

function PaymentForm({ orders, onClose, onSaved }) {
  const { notify } = useStore();
  const [orderId, setOrderId] = useState(idOf(orders[0]) || '');
  const [method, setMethod] = useState('card');
  const [status, setStatus] = useState('pending');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');

    try {
      await writeAdmin('/payments', { method: 'POST', body: { order_id: orderId, payment_method: method, status } });
      notify('Payment recorded');
      onSaved();
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open onClose={onClose} title="Record payment">
      <form onSubmit={submit} className="space-y-4">
        <Alert message={error} />
        <Field label="Order">
          <select required value={orderId} onChange={(event) => setOrderId(event.target.value)} className={inputClass}>
            <option value="">Select order</option>
            {orders.map((order) => (
              <option key={idOf(order)} value={idOf(order)}>
                #{idOf(order).slice(-8)} · {labelOf(order.user_id)}
              </option>
            ))}
          </select>
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Method">
            <select value={method} onChange={(event) => setMethod(event.target.value)} className={inputClass}>
              {methods.map((option) => <option key={option} value={option}>{option}</option>)}
            </select>
          </Field>
          <Field label="Status">
            <select value={status} onChange={(event) => setStatus(event.target.value)} className={inputClass}>
              {paymentStatuses.map((option) => <option key={option} value={option}>{option}</option>)}
            </select>
          </Field>
        </div>
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} className={secondaryButtonClass}>Cancel</button>
          <button type="submit" disabled={saving || !orderId} className={primaryButtonClass}>
            {saving ? 'Saving...' : 'Record payment'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function AdminPaymentsPage() {
  const { notify } = useStore();
  const [data, setData] = useState({ items: [], page: 1, pages: 1, total: 0 });
  const [status, setStatus] = useState('');
  const [method, setMethod] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');
  const [creating, setCreating] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [orders, setOrders] = useState([]);

  const load = useCallback(async () => {
    setLoading(true);

    try {
      setData(await listAdmin('/payments', { status, payment_method: method, page, limit: 10 }));
      setError('');
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }, [status, method, page]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const openCreate = async () => {
    try {
      const result = await listAdmin('/orders', { limit: 100 });
      setOrders(result.items);
      setCreating(true);
    } catch (loadError) {
      setError(loadError.message);
    }
  };

  const changeStatus = async (payment, nextStatus) => {
    setBusyId(idOf(payment));

    try {
      await writeAdmin(`/payments/${idOf(payment)}`, { method: 'PATCH', body: { status: nextStatus } });
      notify('Payment updated');
      await load();
    } catch (updateError) {
      setError(updateError.message);
    } finally {
      setBusyId('');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;

    setBusyId(idOf(deleteTarget));

    try {
      await writeAdmin(`/payments/${idOf(deleteTarget)}`, { method: 'DELETE' });
      notify('Payment deleted');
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
        title="Payments"
        description="Review payment records and update their status."
        action={
          <button type="button" onClick={() => void openCreate()} className={primaryButtonClass}>
            <Plus className="h-4 w-4" /> Record payment
          </button>
        }
      />

      <Alert message={error} />

      <Card>
        <div className="mb-5 grid gap-3 sm:grid-cols-2">
          <select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }} className={inputClass} aria-label="Filter by payment status">
            <option value="">All statuses</option>
            {paymentStatuses.map((option) => <option key={option} value={option}>{option}</option>)}
          </select>
          <select value={method} onChange={(event) => { setMethod(event.target.value); setPage(1); }} className={inputClass} aria-label="Filter by payment method">
            <option value="">All methods</option>
            {methods.map((option) => <option key={option} value={option}>{option}</option>)}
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
                  label: 'Payment',
                  render: (payment) => <span className="font-mono text-xs">#{idOf(payment).slice(-8)}</span>
                },
                {
                  key: 'order_id',
                  label: 'Order',
                  render: (payment) => (
                    <div>
                      <p className="font-semibold text-slate-800">#{idOf(payment.order_id).slice(-8)}</p>
                      <p className="text-xs text-slate-400">{labelOf(payment.order_id?.user_id)}</p>
                    </div>
                  )
                },
                { key: 'payment_method', label: 'Method', render: (payment) => <Badge tone="indigo">{payment.payment_method}</Badge> },
                {
                  key: 'status',
                  label: 'Status',
                  render: (payment) => (
                    <select
                      value={payment.status}
                      disabled={busyId === idOf(payment)}
                      onChange={(event) => void changeStatus(payment, event.target.value)}
                      className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-700"
                      aria-label={`Payment status for ${idOf(payment)}`}
                    >
                      {paymentStatuses.map((option) => <option key={option} value={option}>{option}</option>)}
                    </select>
                  )
                },
                { key: 'created_at', label: 'Date', render: (payment) => formatDate(payment.created_at) },
                {
                  key: 'actions',
                  label: 'Actions',
                  render: (payment) => (
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(payment)}
                        className="rounded-lg bg-rose-50 p-2 text-rose-600 transition hover:bg-rose-100"
                        aria-label={`Delete payment ${idOf(payment)}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  )
                }
              ]}
              rows={data.items}
              empty={<EmptyState title="No payments found" description="Recorded payments will appear here." />}
            />
            <Pagination page={data.page} pages={data.pages} total={data.total} onPage={setPage} />
          </>
        )}
      </Card>

      {creating && <PaymentForm orders={orders} onClose={() => setCreating(false)} onSaved={() => { setCreating(false); void load(); }} />}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete payment?"
        message="This payment record will be permanently removed."
        busy={busyId === idOf(deleteTarget) && Boolean(deleteTarget)}
        onConfirm={() => void confirmDelete()}
      />
    </main>
  );
}
