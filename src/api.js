import { useCallback, useEffect, useState } from 'react';

const BASE = import.meta.env.VITE_API_BASE_URL || '';

const SESSION_KEY = 'inventory.session';

export const session = {
  load() {
    try {
      const s = JSON.parse(localStorage.getItem(SESSION_KEY));
      if (s && new Date(s.expiresAt) > new Date()) return s;
    } catch {
      /* no usable session */
    }
    return null;
  },
  save(s) {
    try {
      localStorage.setItem(SESSION_KEY, JSON.stringify(s));
    } catch {
      /* storage unavailable: the session lasts until reload */
    }
  },
  clear() {
    try {
      localStorage.removeItem(SESSION_KEY);
    } catch {
      /* ignore */
    }
  },
};

let onUnauthorized = () => {};
export const setUnauthorizedHandler = (fn) => {
  onUnauthorized = fn;
};

async function request(path, options = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const current = session.load();
  if (current) headers.Authorization = `Bearer ${current.token}`;

  let res;
  try {
    res = await fetch(`${BASE}/api${path}`, { ...options, headers });
  } catch {
    throw new Error('Cannot reach the inventory service. Check that it is running.');
  }
  if (res.status === 401 && path !== '/auth/login') {
    session.clear();
    onUnauthorized();
    throw new Error('Your session has ended. Sign in again.');
  }
  if (res.status === 403) {
    throw new Error('Your role does not allow this action.');
  }
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const problem = await res.json();
      if (problem.detail) message = problem.detail;
      if (problem.errors) {
        message += ': ' + Object.entries(problem.errors).map(([f, m]) => `${f} ${m}`).join(', ');
      }
    } catch {
      /* response had no JSON body */
    }
    throw new Error(message);
  }
  return res.json();
}

const post = (path, body) => request(path, { method: 'POST', body: JSON.stringify(body) });
const put = (path, body) => request(path, { method: 'PUT', body: JSON.stringify(body) });

export const api = {
  login: (body) => post('/auth/login', body),
  users: () => request('/users'),
  createUser: (body) => post('/users', body),
  setUserEnabled: (id, enabled) => put(`/users/${id}/enabled`, { enabled }),
  products: () => request('/products'),
  createProduct: (body) => post('/products', body),
  stocks: () => request('/stocks'),
  movements: (productId) => request(`/stocks/product/${productId}/movements`),
  grns: () => request('/grns'),
  createGrn: (body) => post('/grns', body),
  gins: () => request('/gins'),
  createGin: (body) => post('/gins', body),
};

/** Loads data on mount / when deps change. `reload()` fetches again. */
export function useLoad(fn, deps = []) {
  const [state, setState] = useState({ data: null, error: null, loading: true });
  const [tick, setTick] = useState(0);
  const reload = useCallback(() => setTick((t) => t + 1), []);

  useEffect(() => {
    let cancelled = false;
    setState((s) => ({ ...s, loading: true }));
    fn()
      .then((data) => !cancelled && setState({ data, error: null, loading: false }))
      .catch((e) => !cancelled && setState({ data: null, error: e.message, loading: false }));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);

  return { ...state, reload };
}

export const money = (n) =>
  new Intl.NumberFormat(undefined, { style: 'currency', currency: 'ETB' }).format(n ?? 0);
export const roleLabel = (role) => (role === 'ADMIN' ? 'Admin' : 'Stock user');
export const num = (n) => new Intl.NumberFormat().format(n ?? 0);
export const when = (iso) =>
  iso ? new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '';
