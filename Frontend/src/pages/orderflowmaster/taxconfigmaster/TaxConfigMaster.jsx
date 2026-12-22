import { useCallback, useEffect, useState } from 'react';

const BASE = (import.meta.env.VITE_API_URL || 'http://localhost:5009').replace(/\/(api\/?)?$/, '');
const API = `${BASE}/api/order-flow/tax-config`;
const getToken = () => localStorage.getItem('token');

const EMPTY = { taxName: '', rate: '', invoiceSeries: '', status: 'Active' };
const PAGE_SIZES = [5, 10, 25, 50];

async function request(url, options = {}) {
  const res = await fetch(url, {
    ...options,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}` },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.message || `Request failed (${res.status})`);
  return body;
}

const CSS = `
.tc-page { padding: 18px 24px 32px; color: #334155; }
.tc-page h1 { margin: 0 0 4px; font-size: 24px; font-weight: 700; color: #0b5c60; }
.tc-sub { margin: 0 0 20px; color: #64748b; font-size: 14px; }
.tc-card { background: #fff; border-radius: 14px; box-shadow: 0 1px 6px rgba(15,23,42,.08); margin-bottom: 20px; overflow: hidden; }
.tc-toolbar { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px; padding: 16px; }
.tc-search { position: relative; width: 100%; max-width: 448px; }
.tc-search svg { position: absolute; left: 14px; top: 50%; transform: translateY(-50%); color: #94a3b8; }
.tc-page input, .tc-page select { box-sizing: border-box; width: 100%; height: 42px; padding: 0 14px; border: 1px solid #e2e8f0; border-radius: 9px; background: #fff; font: inherit; font-size: 14px; color: #334155; }
.tc-page .tc-search input { padding-left: 42px; }
.tc-page input:focus, .tc-page select:focus { outline: none; border-color: #0b5c60; box-shadow: 0 0 0 3px rgba(11,92,96,.14); }
.tc-page button { padding: 9px 18px; border: 1px solid #e2e8f0; border-radius: 9px; background: #fff; font: inherit; font-size: 14px; font-weight: 600; color: #334155; cursor: pointer; }
.tc-page button:disabled { opacity: .35; cursor: default; }
.tc-page button:focus-visible { outline: 2px solid #14918f; outline-offset: 2px; }
.tc-page .tc-btn { min-height: 40px; background: #0b5c60; border-color: #0b5c60; color: #fff; }
.tc-scroll { overflow-x: auto; }
.tc-page table { width: 100%; border-collapse: collapse; font-size: 14px; }
.tc-page th { background: #0b5c60; color: #fff; text-align: left; padding: 12px; font-size: 13px; text-transform: uppercase; white-space: nowrap; }
.tc-page td { padding: 13px 12px; border-bottom: 1px solid #f1f5f9; }
.tc-page th:last-child, .tc-page td:last-child { text-align: right; }
.tc-page tbody tr:hover { background: #f8fcfc; }
.tc-page td.tc-name { color: #0f172a; font-weight: 600; }
.tc-page td.tc-empty { text-align: center; color: #64748b; padding: 44px; }
.tc-badge { display: inline-block; padding: 3px 12px; border-radius: 20px; font-size: 12px; background: #dcfce7; color: #15803d; }
.tc-badge.off { background: #fee2e2; color: #991b1b; }
.tc-page button.tc-dots { border: none; background: transparent; font-size: 20px; line-height: 1; padding: 0 10px; color: #475569; }
.tc-backdrop { position: fixed; inset: 0; z-index: 1500; }
.tc-menu { position: fixed; z-index: 1501; width: 140px; padding: 6px; background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; box-shadow: 0 8px 24px rgba(15,23,42,.16); }
.tc-page .tc-menu button { display: block; width: 100%; border: none; text-align: left; padding: 8px 12px; }
.tc-page button.danger { color: #b91c1c; }
.tc-footer { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px; padding: 12px; color: #64748b; font-size: 12px; }
.tc-pager, .tc-pager label { display: flex; align-items: center; gap: 10px; }
.tc-pager { gap: 16px; }
.tc-page .tc-pager select { width: 56px; height: 28px; padding: 0 6px; font-size: 12px; }
.tc-page .tc-pager button { border: none; background: transparent; font-size: 20px; line-height: 1; padding: 2px 10px; }
.tc-error { margin: 0 0 14px; padding: 10px 14px; border-radius: 9px; background: #fef2f2; color: #991b1b; font-size: 14px; }
.tc-overlay { position: fixed; inset: 0; z-index: 2000; display: grid; place-items: center; padding: 16px; background: rgba(15,23,42,.55); }
.tc-modal { box-sizing: border-box; width: 100%; max-width: 720px; max-height: 90vh; overflow-y: auto; padding: 0 24px; border-radius: 14px; background: #fff; }
.tc-modal h2 { margin: 0 -24px; padding: 18px 24px; color: #fff; font-size: 20px; background: linear-gradient(120deg, #06393c, #00a9c7 55%, #06393c); }
.tc-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px 20px; margin-top: 20px; }
.tc-grid label { display: grid; gap: 7px; font-size: 13px; font-weight: 600; color: #475569; }
.tc-view { margin-top: 20px; }
.tc-view p { margin: 0; }
.tc-view small { display: block; color: #64748b; }
.tc-modal-actions { position: sticky; bottom: 0; display: flex; justify-content: flex-end; gap: 10px; margin: 22px -24px 0; padding: 14px 24px; border-top: 1px solid #e2e8f0; background: #fff; }
@media (max-width: 700px) {
  .tc-page { padding: 18px 12px; }
  .tc-grid { grid-template-columns: 1fr; }
}
`;

export default function TaxConfigMaster() {
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState({ search: '', page: 1, limit: 5 });
  const [result, setResult] = useState({ data: [], total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState(null);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [menu, setMenu] = useState(null);
  const [view, setView] = useState(null);

  // debounce search
  useEffect(() => {
    const t = setTimeout(() => {
      setQuery((q) => (q.search === search.trim() ? q : { ...q, search: search.trim(), page: 1 }));
    }, 400);
    return () => clearTimeout(t);
  }, [search]);

  const load = useCallback(async (signal) => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams(query);
      const res = await request(`${API}?${params}`, { signal });
      const data = { data: res.data, ...res.pagination };
      if (query.page > data.totalPages) setQuery((q) => ({ ...q, page: data.totalPages }));
      else setResult(data);
    } catch (e) {
      if (e.name !== 'AbortError') setError(e.message);
    }
    if (!signal?.aborted) setLoading(false);
  }, [query]);

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load]);

  const openForm = (row) => {
    setFormError('');
    setForm({ ...EMPTY, ...row });
  };

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormError('');
    try {
      await request(form._id ? `${API}/${form._id}` : API, {
        method: form._id ? 'PUT' : 'POST',
        body: JSON.stringify({
          taxName: form.taxName.trim(),
          rate: Number(form.rate),
          invoiceSeries: form.invoiceSeries.trim(),
          status: form.status,
        }),
      });
      setForm(null);
      await load();
    } catch (err) {
      setFormError(err.message);
    }
    setSaving(false);
  };

  const remove = async (row) => {
    if (!window.confirm(`Delete tax config "${row.taxName}"?`)) return;
    try {
      await request(`${API}/${row._id}`, { method: 'DELETE' });
      await load();
    } catch (e) {
      setError(e.message);
    }
  };

  const goTo = (page) => setQuery((q) => ({ ...q, page }));
  const from = result.total ? (query.page - 1) * query.limit + 1 : 0;
  const to = Math.min(query.page * query.limit, result.total);

  return (
    <div className="tc-page">
      <style>{CSS}</style>
      <h1>Tax / Invoice Configuration</h1>
      <p className="tc-sub">
        Tax rates, invoice series and statutory fields, if these are not already managed elsewhere.
      </p>

      <div className="tc-card tc-toolbar">
        <div className="tc-search">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="7" />
            <path d="M21 21l-4.3-4.3" />
          </svg>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by tax name, invoice series..."
            aria-label="Search tax configs"
          />
        </div>
        <button className="tc-btn" onClick={() => openForm()}>+ Add Tax Config</button>
      </div>

      {error && <p className="tc-error" role="alert">{error}</p>}

      <div className="tc-card">
        <div className="tc-scroll">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Tax Name</th>
                <th>Rate (%)</th>
                <th>Invoice Series</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading || !result.data.length ? (
                <tr>
                  <td colSpan="6" className="tc-empty">
                    {loading ? 'Loading...' : 'No records found'}
                  </td>
                </tr>
              ) : (
                result.data.map((r, i) => (
                  <tr key={r._id}>
                    <td>{from + i}</td>
                    <td className="tc-name">{r.taxName}</td>
                    <td>{r.rate}</td>
                    <td>{r.invoiceSeries}</td>
                    <td>
                      <span className={`tc-badge ${r.status === 'Active' ? '' : 'off'}`}>
                        {r.status}
                      </span>
                    </td>
                    <td>
                      <button
                        className="tc-dots"
                        aria-label={`Actions for ${r.taxName}`}
                        onClick={(e) => {
                          const box = e.currentTarget.getBoundingClientRect();
                          setMenu({ row: r, top: box.bottom + 4, left: box.right - 140 });
                        }}
                      >
                        ⋮
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="tc-footer">
          <span>Total: {result.total} record(s)</span>
          <div className="tc-pager">
            <label>
              Rows per page:
              <select
                value={query.limit}
                onChange={(e) => setQuery((q) => ({ ...q, page: 1, limit: Number(e.target.value) }))}
              >
                {PAGE_SIZES.map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </label>
            <span>{from}–{to} of {result.total}</span>
            <button aria-label="Previous page" disabled={loading || query.page <= 1} onClick={() => goTo(query.page - 1)}>‹</button>
            <button aria-label="Next page" disabled={loading || query.page >= result.totalPages} onClick={() => goTo(query.page + 1)}>›</button>
          </div>
        </div>
      </div>

      {menu && (
        <>
          <div className="tc-backdrop" onClick={() => setMenu(null)} onWheel={() => setMenu(null)} />
          <div className="tc-menu" style={{ top: menu.top, left: menu.left }}>
            <button onClick={() => { setView(menu.row); setMenu(null); }}>View</button>
            <button onClick={() => { openForm(menu.row); setMenu(null); }}>Edit</button>
            <button className="danger" onClick={() => { remove(menu.row); setMenu(null); }}>Delete</button>
          </div>
        </>
      )}

      {view && (
        <div className="tc-overlay">
          <div className="tc-modal">
            <h2>Tax / Invoice Details</h2>
            <div className="tc-grid tc-view">
              {[
                ['Tax Name', view.taxName],
                ['Rate (%)', view.rate],
                ['Invoice Series', view.invoiceSeries],
                ['Status', view.status],
              ].map(([k, v]) => (
                <p key={k}><small>{k}</small>{v || v === 0 ? v : '-'}</p>
              ))}
            </div>
            <div className="tc-modal-actions">
              <button onClick={() => setView(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {form && (
        <div className="tc-overlay">
          <form className="tc-modal" onSubmit={save}>
            <h2>{form._id ? 'Edit' : 'Add'} Tax / Invoice Configuration</h2>
            {formError && <p className="tc-error" role="alert">{formError}</p>}
            <div className="tc-grid">
              <label>
                Tax Name *
                <input
                  required
                  autoFocus
                  value={form.taxName}
                  onChange={(e) => setForm({ ...form, taxName: e.target.value })}
                  placeholder="e.g. GST 18%"
                />
              </label>
              <label>
                Rate (%) *
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={form.rate}
                  onChange={(e) => setForm({ ...form, rate: e.target.value })}
                  placeholder="e.g. 18"
                />
              </label>
              <label>
                Invoice Series *
                <input
                  required
                  value={form.invoiceSeries}
                  onChange={(e) => setForm({ ...form, invoiceSeries: e.target.value })}
                  placeholder="e.g. INV/2026-27"
                />
              </label>
              <label>
                Status *
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </label>
            </div>
            <div className="tc-modal-actions">
              <button type="button" onClick={() => setForm(null)}>Cancel</button>
              <button className="tc-btn" disabled={saving}>
                {saving ? 'Saving...' : form._id ? 'Save' : 'Create Tax Config'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}