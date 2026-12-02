'use client';

import { useCallback, useEffect, useState } from 'react';
import { ImagePlus, Pencil, Plus, Trash2 } from 'lucide-react';
import { formatDate, idOf, labelOf, listAdmin, writeAdmin } from '@/lib/admin';
import { formatMoney, productImageUrl } from '@/lib/catalog';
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

function ProductForm({ product, categories, onClose, onSaved }) {
  const { notify } = useStore();
  const [form, setForm] = useState(() => ({
    name: product?.name || '',
    description: product?.description || '',
    price: product?.price ?? '',
    category: idOf(product?.category) || '',
    stock: product?.stock ?? 0,
    lowStockThreshold: product?.lowStockThreshold ?? 5
  }));
  const [files, setFiles] = useState([]);
  const [removed, setRemoved] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const existingImages = Array.isArray(product?.images) ? product.images : [];
  const visibleImages = existingImages.filter((image) => !removed.includes(image));

  const change = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');

    const payload = new FormData();
    payload.append('name', form.name);
    payload.append('description', form.description);
    payload.append('price', form.price);
    payload.append('stock', form.stock);
    payload.append('lowStockThreshold', form.lowStockThreshold);

    if (form.category) payload.append('category', form.category);
    files.forEach((file) => payload.append('images', file));
    if (removed.length) payload.append('removeImages', JSON.stringify(removed));

    try {
      await writeAdmin(product ? `/products/${idOf(product)}` : '/products', {
        method: product ? 'PUT' : 'POST',
        body: payload,
        multipart: true
      });
      notify(product ? 'Product updated' : 'Product created');
      onSaved();
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      wide
      title={product ? 'Edit product' : 'Add product'}
      description="Products appear in the storefront as soon as they are saved."
    >
      <form onSubmit={submit} className="space-y-4">
        <Alert message={error} />

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name">
            <input required value={form.name} onChange={change('name')} className={inputClass} placeholder="Linen tote" />
          </Field>
          <Field label="Price">
            <input
              required
              type="number"
              min="0"
              step="0.01"
              value={form.price}
              onChange={change('price')}
              className={inputClass}
              placeholder="49.00"
            />
          </Field>
          <Field label="Stock count">
            <input
              required
              type="number"
              min="0"
              value={form.stock}
              onChange={change('stock')}
              className={inputClass}
            />
          </Field>
          <Field label="Low-stock alert at">
            <input
              required
              type="number"
              min="0"
              value={form.lowStockThreshold}
              onChange={change('lowStockThreshold')}
              className={inputClass}
            />
          </Field>
        </div>

        <Field label="Description">
          <textarea
            required
            rows={3}
            value={form.description}
            onChange={change('description')}
            className={inputClass}
            placeholder="Describe the product"
          />
        </Field>

        <Field label="Category" hint="Optional — uncategorized products still appear in the store.">
          <select value={form.category} onChange={change('category')} className={inputClass}>
            <option value="">No category</option>
            {categories.map((category) => (
              <option key={idOf(category)} value={idOf(category)}>
                {category.name}
              </option>
            ))}
          </select>
        </Field>

        {existingImages.length > 0 && (
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">Current images</p>
            <div className="flex flex-wrap gap-3">
              {existingImages.map((image, index) => {
                const checked = removed.includes(image);

                return (
                  <label
                    key={`${image}-${index}`}
                    className={`relative overflow-hidden rounded-xl border-2 ${
                      checked ? 'border-rose-300 opacity-50' : 'border-slate-200'
                    }`}
                  >
                    <img src={productImageUrl(image)} alt="" className="h-20 w-20 object-cover" />
                    <span className="absolute inset-x-0 bottom-0 flex items-center gap-1 bg-white/90 px-1.5 py-1 text-[10px] font-bold text-slate-700">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setRemoved((current) =>
                            checked ? current.filter((entry) => entry !== image) : [...current, image]
                          )
                        }
                      />
                      Remove
                    </span>
                  </label>
                );
              })}
            </div>
            {visibleImages.length === 0 && (
              <p className="mt-2 text-xs text-rose-600">Add a new image or the product will have none.</p>
            )}
          </div>
        )}

        <Field label="New images" hint="Upload up to 10 images. First image is used as the cover.">
          <div className="flex items-center gap-3 rounded-xl border border-dashed border-slate-300 p-3">
            <ImagePlus className="h-5 w-5 shrink-0 text-indigo-500" />
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={(event) => setFiles(Array.from(event.target.files || []))}
              className="w-full text-xs text-slate-500"
            />
          </div>
          {files.length > 0 && (
            <p className="mt-1 text-[11px] font-normal normal-case tracking-normal text-slate-500">
              {files.map((file) => file.name).join(', ')}
            </p>
          )}
        </Field>

        <div className="flex flex-wrap justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} className={secondaryButtonClass}>
            Cancel
          </button>
          <button type="submit" disabled={saving} className={primaryButtonClass}>
            {saving ? 'Saving...' : product ? 'Save changes' : 'Create product'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function AdminProductsPage() {
  const { notify } = useStore();
  const [data, setData] = useState({ items: [], page: 1, pages: 1, total: 0 });
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [term, setTerm] = useState('');
  const [category, setCategory] = useState('');
  const [sort, setSort] = useState('newest');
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
      setData(await listAdmin('/products', { search: term, category, sort, page, limit: 10 }));
      setError('');
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }, [term, category, sort, page]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  useEffect(() => {
    const loadCategories = async () => {
      try {
        const result = await listAdmin('/categories', { limit: 100 });
        setCategories(result.items);
      } catch {
        setCategories([]);
      }
    };

    void loadCategories();
  }, []);

  const confirmDelete = async () => {
    if (!deleteTarget) return;

    setBusy(true);

    try {
      await writeAdmin(`/products/${idOf(deleteTarget)}`, { method: 'DELETE' });
      notify('Product deleted');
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
        title="Products"
        description="Create, edit and remove catalog items with their images."
        action={
          <button type="button" onClick={() => setFormTarget(null)} className={primaryButtonClass}>
            <Plus className="h-4 w-4" /> Add product
          </button>
        }
      />

      <Alert message={error} />

      <Card>
        <div className="mb-5 grid gap-3 sm:grid-cols-3">
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search products"
            className={inputClass}
            aria-label="Search products"
          />
          <select
            value={category}
            onChange={(event) => {
              setCategory(event.target.value);
              setPage(1);
            }}
            className={inputClass}
            aria-label="Filter by category"
          >
            <option value="">All categories</option>
            {categories.map((entry) => (
              <option key={idOf(entry)} value={idOf(entry)}>
                {entry.name}
              </option>
            ))}
          </select>
          <select
            value={sort}
            onChange={(event) => {
              setSort(event.target.value);
              setPage(1);
            }}
            className={inputClass}
            aria-label="Sort products"
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="name">Name A-Z</option>
            <option value="price_asc">Price: low to high</option>
            <option value="price_desc">Price: high to low</option>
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
                  label: 'Product',
                  render: (item) => (
                    <div className="flex items-center gap-3">
                      <img
                        src={productImageUrl(item.images?.[0]) || undefined}
                        alt=""
                        className="h-11 w-11 rounded-lg bg-slate-100 object-cover"
                      />
                      <div className="min-w-0">
                        <p className="font-bold text-slate-900">{item.name}</p>
                        <p className="truncate text-xs text-slate-400">{idOf(item)}</p>
                      </div>
                    </div>
                  )
                },
                { key: 'price', label: 'Price', render: (item) => formatMoney(item.price) },
                { key: 'category', label: 'Category', render: (item) => labelOf(item.category) },
                {
                  key: 'stock',
                  label: 'Stock',
                  render: (item) => (
                    <Badge tone={Number(item.stock) <= Number(item.lowStockThreshold || 5) ? 'rose' : 'emerald'}>
                      {Number(item.stock) || 0}
                    </Badge>
                  )
                },
                {
                  key: 'images',
                  label: 'Images',
                  render: (item) => <Badge tone="indigo">{item.images?.length || 0}</Badge>
                },
                { key: 'createdAt', label: 'Added', render: (item) => formatDate(item.createdAt) },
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
              empty={<EmptyState title="No products found" description="Add your first product to get started." />}
            />
            <Pagination page={data.page} pages={data.pages} total={data.total} onPage={setPage} />
          </>
        )}
      </Card>

      {formTarget !== undefined && (
        <ProductForm
          key={idOf(formTarget) || 'new'}
          product={formTarget}
          categories={categories}
          onClose={() => setFormTarget(undefined)}
          onSaved={() => {
            setFormTarget(undefined);
            void load();
          }}
        />
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete product?"
        message={`“${deleteTarget?.name || ''}” and its uploaded images will be permanently removed.`}
        busy={busy}
        onConfirm={() => void confirmDelete()}
      />
    </main>
  );
}
