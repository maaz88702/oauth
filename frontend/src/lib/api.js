export const BACKEND_URL = (process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8080').replace(/\/+$/, '');

export const apiUrl = (path) => `${BACKEND_URL}${path.startsWith('/') ? path : `/${path}`}`;

export const errorMessage = (data, fallback = 'Something went wrong.') =>
  data?.message || data?.error || fallback;

export async function apiFetch(path, options = {}) {
  const { headers, ...rest } = options;
  const isFormData = typeof FormData !== 'undefined' && rest.body instanceof FormData;
  const response = await fetch(apiUrl(path), {
    credentials: 'include',
    cache: 'no-store',
    ...rest,
    headers: {
      ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
      ...headers
    }
  });

  const text = await response.text();
  let data = null;

  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  return { ok: response.ok, status: response.status, data, headers: response.headers };
}
