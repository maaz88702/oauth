'use client';

import { useCallback, useEffect, useState } from 'react';
import { apiFetch, errorMessage } from '@/lib/api';

const listKeys = ['data', 'Categorydata', 'users', 'products', 'items'];

const extractItems = (data) => {
  if (Array.isArray(data)) return data;

  for (const key of listKeys) {
    if (Array.isArray(data?.[key])) return data[key];
  }

  return [];
};

const idOf = (item) => item?._id || item?.id;

const castValue = (field, value) => {
  if (field.type === 'number' && value !== '') return Number(value);

  return field.transform ? field.transform(value) : value;
};

const getNestedValue = (item, key) => {
  const value = key.split('.').reduce((current, part) => current?.[part], item);

  if (value === undefined || value === null || value === '') return '-';
  if (typeof value === 'object') return JSON.stringify(value);

  return String(value);
};

export default function ResourcePanel({
  title,
  description,
  endpoint,
  fields,
  columns,
  initialForm = {},
  multipart = false,
  actions = [],
  deletable = true,
  idKey = '_id'
}) {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [formKey, setFormKey] = useState(0);
  const [message, setMessage] = useState('');
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState('');

  const refresh = useCallback(async () => {
    const { ok, data } = await apiFetch(endpoint);

    if (ok) {
      setItems(extractItems(data));
    }
  }, [endpoint]);

  useEffect(() => {
    const controller = new AbortController();

    const load = async () => {
      const { ok, data } = await apiFetch(endpoint, { signal: controller.signal });

      if (ok && !controller.signal.aborted) {
        setItems(extractItems(data));
      }
    };

    void load();

    return () => controller.abort();
  }, [endpoint]);

  const handleChange = (event) => {
    const { name, value, files } = event.target;
    setForm((current) => ({ ...current, [name]: files ? files : value }));
  };

  const buildPayload = () => {
    if (multipart) {
      const payload = new FormData();

      fields.forEach((field) => {
        const value = form[field.name];

        if (field.type === 'file') {
          Array.from(value || []).forEach((file) => payload.append(field.name, file));
          return;
        }

        if (field.skipEmpty && (value === '' || value === undefined)) return;
        payload.append(field.name, castValue(field, value) ?? '');
      });

      return payload;
    }

    const payload = {};

    fields.forEach((field) => {
      const value = form[field.name];

      if (field.skipEmpty && (value === '' || value === undefined)) return;
      payload[field.name] = castValue(field, value);
    });

    return payload;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setMessage('');
    setLoading(true);

    try {
      const payload = buildPayload();
      const { ok, data } = await apiFetch(endpoint, {
        method: 'POST',
        body: multipart ? payload : JSON.stringify(payload)
      });

      if (!ok) {
        throw new Error(errorMessage(data, `Unable to create ${title}.`));
      }

      setSuccess(true);
      setMessage(`${title} created.`);
      setForm(initialForm);
      setFormKey((current) => current + 1);
      await refresh();
    } catch (error) {
      setSuccess(false);
      setMessage(error instanceof Error ? error.message : `Unable to create ${title}.`);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (item) => {
    const id = idOf(item);

    if (!id) return;

    setMessage('');
    setBusyId(String(id));

    try {
      const { ok, data } = await apiFetch(`${endpoint}/${encodeURIComponent(String(id))}`, {
        method: 'DELETE'
      });

      if (!ok) {
        throw new Error(errorMessage(data, `Unable to delete ${title}.`));
      }

      setSuccess(true);
      setMessage(`${title} deleted.`);
      await refresh();
    } catch (error) {
      setSuccess(false);
      setMessage(error instanceof Error ? error.message : `Unable to delete ${title}.`);
    } finally {
      setBusyId('');
    }
  };

  const handleAction = async (action, item) => {
    const id = idOf(item);

    if (!id) return;

    setMessage('');
    setBusyId(String(id));

    try {
      const path = action.path ? action.path(item) : `${endpoint}/${encodeURIComponent(String(id))}`;
      const body = typeof action.body === 'function' ? action.body(item) : action.body;
      const { ok, data } = await apiFetch(path, {
        method: action.method || 'PATCH',
        body: JSON.stringify(body || {})
      });

      if (!ok) {
        throw new Error(errorMessage(data, `Unable to update ${title}.`));
      }

      setSuccess(true);
      setMessage(`${title} updated.`);
      await refresh();
    } catch (error) {
      setSuccess(false);
      setMessage(error instanceof Error ? error.message : `Unable to update ${title}.`);
    } finally {
      setBusyId('');
    }
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-5">
        <h2 className="text-xl font-bold text-slate-900">{title}</h2>
        {description && <p className="mt-1 text-sm text-slate-600">{description}</p>}
      </div>

      {message && (
        <div
          className={`mb-4 rounded-lg border p-3 text-sm ${
            success
              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
              : 'border-red-200 bg-red-50 text-red-700'
          }`}
          role="status"
        >
          {message}
        </div>
      )}

      <form
        key={formKey}
        onSubmit={handleSubmit}
        className="mb-6 grid gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-2"
      >
        {fields.map((field) => (
          <label key={field.name} className="block text-sm font-medium text-slate-700">
            {field.label}
            {field.type === 'select' ? (
              <select
                name={field.name}
                value={form[field.name] ?? ''}
                onChange={handleChange}
                required={field.required}
                className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 font-normal text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              >
                <option value="">Select</option>
                {(field.options || []).map((option) => {
                  const value = typeof option === 'string' ? option : option.value;
                  const label = typeof option === 'string' ? option : option.label;

                  return (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  );
                })}
              </select>
            ) : (
              <input
                name={field.name}
                type={field.type || 'text'}
                value={field.type === 'file' ? undefined : form[field.name] ?? ''}
                onChange={handleChange}
                required={field.required}
                multiple={field.type === 'file' ? true : undefined}
                accept={field.accept}
                min={field.min}
                placeholder={field.placeholder}
                className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 font-normal text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            )}
          </label>
        ))}

        <div className="flex items-end sm:col-span-2">
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
          >
            {loading ? 'Saving...' : `Add ${title}`}
          </button>
        </div>
      </form>

      {items.length === 0 ? (
        <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-500">No records yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                {columns.map((column) => (
                  <th key={column.key} className="px-3 py-2 font-semibold">
                    {column.label}
                  </th>
                ))}
                <th className="px-3 py-2 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item, index) => (
                <tr key={idOf(item) || index} className="border-b border-slate-100 last:border-0">
                  {columns.map((column) => (
                    <td key={column.key} className="px-3 py-3 text-slate-700">
                      {column.render
                        ? column.render(item)
                        : getNestedValue(item, column.key)}
                    </td>
                  ))}
                  <td className="px-3 py-3">
                    <div className="flex flex-wrap justify-end gap-2">
                      {actions.map((action) => (
                        <button
                          key={action.label}
                          type="button"
                          disabled={busyId === String(idOf(item))}
                          onClick={() => handleAction(action, item)}
                          className="rounded-md bg-slate-100 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-200 disabled:opacity-50"
                        >
                          {action.label}
                        </button>
                      ))}
                      {deletable && (
                        <button
                          type="button"
                          disabled={busyId === String(idOf(item))}
                          onClick={() => handleDelete(item)}
                          className="rounded-md bg-red-50 px-2.5 py-1.5 text-xs font-medium text-red-700 transition hover:bg-red-100 disabled:opacity-50"
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <details className="mt-4 text-xs text-slate-500">
        <summary className="cursor-pointer">Raw response</summary>
        <pre className="mt-2 max-h-56 overflow-auto rounded-lg bg-slate-900 p-3 text-slate-100">
          {JSON.stringify(items, null, 2)}
        </pre>
      </details>

      <p className="mt-3 text-xs text-slate-400">Records use the {idKey} field as their identifier.</p>
    </section>
  );
}
