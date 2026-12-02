import { apiFetch, errorMessage } from './api';

export const adminFetch = (path, options = {}) => apiFetch(`/api/admin${path}`, options);

export const queryString = (params = {}) => {
  const search = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      search.set(key, String(value));
    }
  });

  const result = search.toString();
  return result ? `?${result}` : '';
};

export const listAdmin = async (resource, params = {}) => {
  const result = await adminFetch(`${resource}${queryString(params)}`);

  if (!result.ok) {
    throw new Error(errorMessage(result.data, `Unable to load ${resource}.`));
  }

  return {
    items: Array.isArray(result.data?.items) ? result.data.items : [],
    total: Number(result.data?.total) || 0,
    page: Number(result.data?.page) || 1,
    pages: Number(result.data?.pages) || 1
  };
};

export const readAdmin = async (path, fallback) => {
  const result = await adminFetch(path);

  if (!result.ok) {
    throw new Error(errorMessage(result.data, fallback));
  }

  return result.data;
};

export const writeAdmin = async (path, { method = 'POST', body, multipart = false } = {}) => {
  const result = await adminFetch(path, {
    method,
    body: multipart ? body : JSON.stringify(body || {})
  });

  if (!result.ok) {
    throw new Error(errorMessage(result.data, 'Unable to save changes.'));
  }

  return result.data;
};

export const idOf = (value) => {
  if (!value) return '';
  if (typeof value === 'object') return String(value._id || value.id || '');
  return String(value);
};

export const labelOf = (value, fallback = '-') => {
  if (Array.isArray(value)) {
    const labels = value.map((entry) => labelOf(entry, '')).filter(Boolean);
    return labels.length ? labels.join(', ') : fallback;
  }

  if (value && typeof value === 'object') {
    return value.name || value.email || value.title || idOf(value) || fallback;
  }

  return value === undefined || value === null || value === '' ? fallback : String(value);
};

export const formatDate = (value, withTime = false) => {
  if (!value) return '-';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return String(value);

  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {})
  });
};

export const formatNumber = (value) =>
  new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(Number(value) || 0);

export const statusTone = (status = '') => {
  const value = String(status).toLowerCase();

  if (['delivered', 'paid', 'success', 'admin'].includes(value)) return 'emerald';
  if (['shipped', 'pending'].includes(value)) return 'amber';
  if (['cancelled', 'failed', 'refunded'].includes(value)) return 'rose';

  return 'slate';
};
