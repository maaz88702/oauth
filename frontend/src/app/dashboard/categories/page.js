'use client';

import { useCallback, useEffect, useState } from 'react';
import { Pencil, Plus, Tags, Trash2 } from 'lucide-react';
import { formatNumber, idOf, listAdmin, writeAdmin } from '@/lib/admin';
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

function CategoryForm({ category, onClose, onSaved }) {
  const { notify } = useStore();
  const [name, setName] = useState(category?.name || '');
  const [description, setDescription] = useState(category?.description || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');

    try {
      await writeAdmin(category ? `/categories/${idOf(category)}` : '/categories', {
        method: category ? 'PUT' : 'POST',
        body: { name, description }
      });
      notify(category ? 'Category updated' : 'Category created');
      onSaved();
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open onClose={onClose} title={category ? 'Edit category' : 'Add category'}>
      <form onSubmit={submit} className="space-y-4">
        <Alert message={error} />
        <Field label="Name">
          <input required value={name} onChange={(event) => setName(event.target.value)} className={inputClass} placeholder="Home decor" />
        </Field>
        <Field label="Description" hint="Optional">
          <textarea rows={3} value={description} onChange={(event) => setDescription(event.target.value)} className={inputClass} />
        </Field>
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} className={secondaryButtonClass}>Cancel</button>
          <button type="submit" disabled={saving} className={primaryButtonClass}>
            {saving ? 'Saving...' : category ? 'Save changes' : 'Create category'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function AdminCategoriesPage() {
  const { notify } = useStore();
  const [data, setData] = useState({ items: [], page: 1, pages: 1, total: 0 });
  const [search, setSearch] = useState('');
  const [term, setTerm] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formTarget, setFormTarget] = useState(undefined);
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
      setData(await listAdmin('/categories', { search: term, page, limit: 10 }));
      setError('');
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }, [term, page]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const confirmDelete = async () => {
    if (!deleteTarget) return;

    setBusy(true);

    try {
      await writeAdmin(`/categories/${idOf(deleteTarget)}`, { method: 'DELETE' });
      notify('Category deleted');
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
        title="Categories"
        description="Organize the catalog. Deleting a category leaves its products uncategorized."
        action={
          <button type="button" onClick={() => setFormTarget(null)} className={primaryButtonClass}>
            <Plus className="h-4 w-4" /> Add category
          </button>
        }
      />

      <Alert message={error} />

      <Card>
        <div className="mb-5 max-w-sm">
          <div className="relative">
            <Tags className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search categories"
              className={`${inputClass} pl-9`}
              aria-label="Search categories"
            />
          </div>
        </div>

        {loading ? (
          <div className="h-48 animate-pulse rounded-2xl bg-slate-100" />
        ) : (
          <>
            <Table
              columns={[
                { key: 'name', label: 'Name', render: (item) => <span className="font-bold text-slate-900">{item.name}</span> },
                { key: 'description', label: 'Description', render: (item) => item.description || '-' },
                { key: 'productCount', label: 'Products', render: (item) => <Badge tone="indigo">{formatNumber(item.productCount)}</Badge> },
                {
                  key: 'actions',
                  label: 'Actions',
                  render: (item) => (
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setFormTarget(item)}
                        className="rounded-lg bg-slate-100 p-2 text-slate-600 transition hover:bg-slate-200"
                        aria-label={`Edit ${item.name}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(item)}
                        className="rounded-lg bg-rose-50 p-2 text-rose-600 transition hover:bg-rose-100"
                        aria-label={`Delete ${item.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  )
                }
              ]}
              rows={data.items}
              empty={<EmptyState title="No categories found" description="Add a category to group your products." />}
            />
            <Pagination page={data.page} pages={data.pages} total={data.total} onPage={setPage} />
          </>
        )}
      </Card>

      {formTarget !== undefined && (
        <CategoryForm key={idOf(formTarget) || 'new'} category={formTarget} onClose={() => setFormTarget(undefined)} onSaved={() => { setFormTarget(undefined); void load(); }} />
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete category?"
        message={`“${deleteTarget?.name || ''}” will be removed. Its products will stay in the catalog without a category.`}
        busy={busy}
        onConfirm={() => void confirmDelete()}
      />
    </main>
  );
}
