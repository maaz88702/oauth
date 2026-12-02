'use client';

import { useCallback, useEffect, useState } from 'react';
import { Pencil, Trash2, UsersRound } from 'lucide-react';
import { formatDate, idOf, listAdmin, statusTone, writeAdmin } from '@/lib/admin';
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

function CustomerForm({ user, onClose, onSaved }) {
  const { notify } = useStore();
  const [form, setForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    role: user?.role || 'user',
    password: ''
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const { user: currentUser } = useStore();

  const change = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');

    const body = {
      name: form.name,
      email: form.email,
      phone: form.phone,
      role: form.role
    };

    if (form.password) body.password = form.password;

    try {
      await writeAdmin(`/users/${idOf(user)}`, { method: 'PATCH', body });
      notify('Customer updated');
      onSaved();
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open onClose={onClose} title="Edit customer" description="Change profile details or grant admin access.">
      <form onSubmit={submit} className="space-y-4">
        <Alert message={error} />

        <Field label="Name">
          <input required value={form.name} onChange={change('name')} className={inputClass} />
        </Field>
        <Field label="Email">
          <input required type="email" value={form.email} onChange={change('email')} className={inputClass} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Phone" hint="Optional">
            <input value={form.phone} onChange={change('phone')} className={inputClass} />
          </Field>
          <Field label="Role" hint={idOf(currentUser) === idOf(user) ? 'You cannot remove your own admin access.' : undefined}>
            <select value={form.role} onChange={change('role')} className={inputClass}>
              <option value="user">Customer</option>
              <option value="admin">Admin</option>
            </select>
          </Field>
        </div>
        <Field label="New password" hint="Leave blank to keep the current password.">
          <input type="password" minLength={6} value={form.password} onChange={change('password')} className={inputClass} />
        </Field>

        <div className="flex flex-wrap justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} className={secondaryButtonClass}>Cancel</button>
          <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-full bg-slate-950 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-slate-800 disabled:opacity-50">
            {saving ? 'Saving...' : 'Save customer'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function AdminCustomersPage() {
  const { notify, user: currentUser } = useStore();
  const [data, setData] = useState({ items: [], page: 1, pages: 1, total: 0 });
  const [search, setSearch] = useState('');
  const [term, setTerm] = useState('');
  const [role, setRole] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editTarget, setEditTarget] = useState(undefined);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [busy, setBusy] = useState(false);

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
      setData(await listAdmin('/users', { search: term, role, page, limit: 10 }));
      setError('');
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }, [term, role, page]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const confirmDelete = async () => {
    if (!deleteTarget) return;

    setBusy(true);

    try {
      await writeAdmin(`/users/${idOf(deleteTarget)}`, { method: 'DELETE' });
      notify('Customer deleted');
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
        title="Customers"
        description="Manage customer accounts, contact details and admin permissions."
        action={
          <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600">
            <UsersRound className="h-4 w-4" /> {data.total} total
          </span>
        }
      />

      <Alert message={error} />

      <Card>
        <div className="mb-5 grid gap-3 sm:grid-cols-2">
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search name or email"
            className={inputClass}
            aria-label="Search customers"
          />
          <select value={role} onChange={(event) => { setRole(event.target.value); setPage(1); }} className={inputClass} aria-label="Filter by role">
            <option value="">All roles</option>
            <option value="user">Customers</option>
            <option value="admin">Admins</option>
          </select>
        </div>

        {loading ? (
          <div className="h-48 animate-pulse rounded-2xl bg-slate-100" />
        ) : (
          <>
            <Table
              columns={[
                {
                  key: 'name',
                  label: 'Customer',
                  render: (user) => (
                    <div className="flex items-center gap-3">
                      <span className="grid h-9 w-9 place-items-center rounded-full bg-indigo-50 text-sm font-black text-indigo-600">
                        {user.name?.charAt(0)?.toUpperCase() || 'U'}
                      </span>
                      <div>
                        <p className="font-bold text-slate-900">{user.name}</p>
                        <p className="text-xs text-slate-400">{user.email}</p>
                      </div>
                    </div>
                  )
                },
                { key: 'phone', label: 'Phone', render: (user) => user.phone || '-' },
                { key: 'role', label: 'Role', render: (user) => <Badge tone={statusTone(user.role)}>{user.role}</Badge> },
                { key: 'createdAt', label: 'Joined', render: (user) => formatDate(user.createdAt) },
                {
                  key: 'actions',
                  label: 'Actions',
                  render: (user) => (
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditTarget(user)}
                        className="rounded-lg bg-slate-100 p-2 text-slate-600 transition hover:bg-slate-200"
                        aria-label={`Edit ${user.name}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        disabled={idOf(currentUser) === idOf(user)}
                        onClick={() => setDeleteTarget(user)}
                        className="rounded-lg bg-rose-50 p-2 text-rose-600 transition hover:bg-rose-100 disabled:opacity-40"
                        aria-label={`Delete ${user.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  )
                }
              ]}
              rows={data.items}
              empty={<EmptyState title="No customers found" description="Customers who sign up will appear here." />}
            />
            <Pagination page={data.page} pages={data.pages} total={data.total} onPage={setPage} />
          </>
        )}
      </Card>

      {editTarget !== undefined && (
        <CustomerForm key={idOf(editTarget)} user={editTarget} onClose={() => setEditTarget(undefined)} onSaved={() => { setEditTarget(undefined); void load(); }} />
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete customer?"
        message={`${deleteTarget?.name || 'This customer'} and all related addresses, cart items, orders and payments will be permanently removed.`}
        busy={busy}
        onConfirm={() => void confirmDelete()}
      />
    </main>
  );
}
