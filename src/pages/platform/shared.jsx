import { useCallback, useEffect, useState } from 'react';

export function useAdminLoad(fn, deps = []) {
  const [state, setState] = useState({ data: null, total: null, error: '', loading: true });
  const load = useCallback(() => {
    setState((s) => ({ ...s, loading: true }));
    fn()
      .then((r) => setState({ data: r.data, total: r.total ?? null, error: '', loading: false }))
      .catch((e) => setState({ data: null, total: null, error: e.message, loading: false }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  useEffect(load, [load]);
  return { ...state, reload: load };
}

export function Tabs({ tabs, value, onChange }) {
  return (
    <div className="mb-4 flex flex-wrap gap-1 border-b border-slate-200">
      {tabs.map((t) => (
        <button
          key={t.value}
          onClick={() => onChange(t.value)}
          className={`-mb-px border-b-2 px-4 py-2 text-sm font-medium ${value === t.value ? 'border-primary text-primary' : 'border-transparent text-muted hover:text-heading'}`}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

// Previous / Next under a list that the server sends one page at a time.
export function Pager({ page, limit, total, onPage }) {
  const pages = Math.ceil((total || 0) / limit);
  if (pages < 2) return null;
  return (
    <div className="mt-4 flex items-center justify-end gap-3 text-sm">
      <button type="button" className="btn-secondary" disabled={page <= 1} onClick={() => onPage(page - 1)}>Previous</button>
      <span className="text-muted">Page {page} of {pages} ({total})</span>
      <button type="button" className="btn-secondary" disabled={page >= pages} onClick={() => onPage(page + 1)}>Next</button>
    </div>
  );
}

const TONES = {
  gray: 'bg-slate-100 text-slate-700',
  green: 'bg-emerald-50 text-emerald-700',
  amber: 'bg-amber-50 text-amber-700',
  red: 'bg-red-50 text-red-700',
  blue: 'bg-blue-50 text-blue-700',
  purple: 'bg-primary-light text-primary',
};
export const Pill = ({ tone = 'gray', children }) => (
  <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold capitalize ${TONES[tone]}`}>{children}</span>
);

export const Empty = ({ children }) => <div className="card p-10 text-center text-sm text-muted">{children}</div>;
export const ErrorText = ({ children }) => (children ? <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{children}</div> : null);

export const when = (s) => (s ? new Date(s.includes('T') ? s : s.replace(' ', 'T') + 'Z').toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : '');

export const money = (n, region) => {
  if (n == null || n === '') return '—';
  if (region && region !== 'India') return `${region === 'UK' ? '£' : '$'}${Number(n).toLocaleString()}`;
  if (n >= 1e7) return `₹${(n / 1e7).toFixed(2).replace(/\.?0+$/, '')} Cr`;
  if (n >= 1e5) return `₹${(n / 1e5).toFixed(2).replace(/\.?0+$/, '')} L`;
  return `₹${Number(n).toLocaleString('en-IN')}`;
};
