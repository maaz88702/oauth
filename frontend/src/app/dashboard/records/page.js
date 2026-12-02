'use client';

import { useCallback, useEffect, useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { formatDate, idOf, labelOf, listAdmin, writeAdmin } from '@/lib/admin';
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
  secondaryButtonClass
} from '@/components/admin/ui';

const tabs = [
  {
    key: 'carts',
    label: 'Cart items',
    endpoint: '/carts',
    columns: [
      { key: 'user_id', label: 'Customer', render: (item) => labelOf(item.user_id) },
      { key: 'product_id', label: 'Product', render: (item) => labelOf(item.product_id) },
      { key: 'quantity', label: 'Quantity', render: (item) => <Badge tone="indigo">{item.quantity}</Badge> },
      { key: 'updatedAt', label: 'Updated', render: (item) => formatDate(item.updatedAt) }
    ],
    fields: [{ name: 'quantity', label: 'Quantity', type: 'number', min: 1 }]
  },
  {
    key: 'addresses',
    label: 'Addresses',
    endpoint: '/addresses',
    columns: [
      { key: 'userID', label: 'Customer', render: (item) => labelOf(item.userID) },
      { key: 'streetAddress', label: 'Street' },
      { key: 'city', label: 'City' },
      { key: 'province', label: 'Province', render: (item) => item.province || '-' },
      { key: 'postalCode', label: 'Postal code' }
    ],
    fields: [
      { name: 'streetAddress', label: 'Street address' },
      { name: 'city', label: 'City' },
      { name: 'province', label: 'Province' },
      { name: 'postalCode', label: 'Postal code', type: 'number', min: 0 }
    ]
  },
  {
    key: 'order-items',
    label: 'Order items',
    endpoint: '/order-items',
    columns: [
      { key: 'userId', label: 'Customer', render: (item) => labelOf(item.userId) },
      { key: 'productId', label: 'Product', render: (item) => labelOf(item.productId) },
      { key: 'quantity', label: 'Quantity', render: (item) => <Badge tone="indigo">{item.quantity}</Badge> }
    ],
    fields: [{ name: 'quantity', label: 'Quantity', type: 'number', min: 1 }]
  }
];

function RecordForm({ config, item, onClose, onSaved }) {
  const { notify } = useStore();
  const [form, setForm] = useState(() =>
    Object.fromEntries(config.fields.map((field) => [field.name, item[field.name] ?? '']))
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');

    const body = Object.fromEntries(
      config.fields.map((field) => [field.name, field.type === 'number' ? Number(form[field.name]) : form[field.name]])
    );

    try {
      await writeAdmin(`${config.endpoint}/${idOf(item)}`, { method: 'PATCH', body });
      notify('Record updated');
      onSaved();
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open onClose={onClose} title={`Edit ${config.label.replace(/s$/, '')}`}>
      <form onSubmit={submit} className="space-y-4">
        <Alert message={error} />
        {config.fields.map((field) => (
          <Field key={field.name} label={field.label}>
            <input
              required
              type={field.type || 'text'}
              min={field.min}
              value={form[field.name]}
              onChange={(event) => setForm((current) => ({ ...current, [field.name]: event.target.value }))}
              className={inputClass}
            />
          </Field>
        ))}
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} className={secondaryButtonClass}>Cancel</button>
          <button type="submit" disabled={saving} className="inline-flex rounded-full bg-slate-950 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-slate-800 disabled:opacity-50">
            {saving ? 'Saving...' : 'Save changes'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function AdminRecordsPage() {
  const { notify } = useStore();
  const [activeKey, setActiveKey] = useState('carts');
  const [data, setData] = useState({ items: [], page: 1, pages: 1, total: 0 });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editTarget, setEditTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [busy, setBusy] = useState(false);

  const config = tabs.find((tab) => tab.key === activeKey);

  const load = useCallback(async () => {
    setLoading(true);

    try {
      setData(await listAdmin(config.endpoint, { page, limit: 10 }));
      setError('');
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }, [config.endpoint, page]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const selectTab = (key) => {
    setActiveKey(key);
    setPage(1);
    setEditTarget(null);
    setDeleteTarget(null);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;

    setBusy(true);

    try {
      await writeAdmin(`${config.endpoint}/${idOf(deleteTarget)}`, { method: 'DELETE' });
      notify('Record deleted');
      setDeleteTarget(null);
      await load();
    } catch (deleteError) {
      setError(deleteError.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main>
      <PageHeader
        title="Other records"
        description="Inspect and maintain addresses, shopping carts and order line items."
      />

      <div className="mb-5 flex flex-wrap gap-2">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => selectTab(tab.key)}
            className={`rounded-full px-5 py-2.5 text-sm font-bold transition ${
              tab.key === activeKey
                ? 'bg-slate-950 text-white'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <Alert message={error} />

      <Card title={config.label} description={`Records stored at /api/admin${config.endpoint}.`}>
        {loading ? (
          <div className="h-48 animate-pulse rounded-2xl bg-slate-100" />
        ) : (
          <>
            <Table
              columns={[
                ...config.columns,
                {
                  key: 'actions',
                  label: 'Actions',
                  render: (item) => (
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditTarget(item)}
                        className="rounded-lg bg-slate-100 p-2 text-slate-600 transition hover:bg-slate-200"
                        aria-label="Edit record"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(item)}
                        className="rounded-lg bg-rose-50 p-2 text-rose-600 transition hover:bg-rose-100"
                        aria-label="Delete record"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  )
                }
              ]}
              rows={data.items}
              empty={<EmptyState title={`No ${config.label.toLowerCase()} yet`} description="Records created by customers will appear here." />}
            />
            <Pagination page={data.page} pages={data.pages} total={data.total} onPage={setPage} />
          </>
        )}
      </Card>

      {editTarget && (
        <RecordForm
          key={idOf(editTarget)}
          config={config}
          item={editTarget}
          onClose={() => setEditTarget(null)}
          onSaved={() => { setEditTarget(null); void load(); }}
        />
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete record?"
        message="This record will be permanently removed."
        busy={busy}
        onConfirm={() => void confirmDelete()}
      />
    </main>
  );
}
