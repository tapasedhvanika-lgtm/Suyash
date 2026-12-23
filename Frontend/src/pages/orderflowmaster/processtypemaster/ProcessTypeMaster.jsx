// Frontend/src/pages/orderflowmaster/processtypemaster/ProcessTypeMaster.jsx
import { useCallback, useEffect, useState } from 'react';

// Same API settings as the Tax Config page
const BASE = (import.meta.env.VITE_API_URL || 'http://localhost:5009').replace(/\/(api\/?)?$/, '');
const ROOT = `${BASE}/api/order-flow`;
const API = `${ROOT}/process-type`;
const getToken = () => localStorage.getItem('token');

const EMPTY = { name: '', description: '', status: 'Active' };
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
.pt-page { padding: 18px 24px 32px; color: #334155; }
.pt-page h1 { margin: 0 0 4px; font-size: 24px; font-weight: 700; color: #0b5c60; }
.pt-sub { margin: 0 0 20px; color: #64748b; font-size: 14px; }
.pt-card { background: #fff; border-radius: 14px; box-shadow: 0 1px 6px rgba(15,23,42,.08); margin-bottom: 20px; overflow: hidden; }
.pt-toolbar { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px; padding: 16px; }
.pt-search { position: relative; width: 100%; max-width: 448px; }
.pt-search svg { position: absolute; left: 14px; top: 50%; transform: translateY(-50%); color: #94a3b8; }
.pt-page input, .pt-page select { box-sizing: border-box; width: 100%; height: 42px; padding: 0 14px; border: 1px solid #e2e8f0; border-radius: 9px; background: #fff; font: inherit; font-size: 14px; color: #334155; }
.pt-page .pt-search input { padding-left: 42px; }
.pt-page input:focus, .pt-page select:focus { outline: none; border-color: #0b5c60; box-shadow: 0 0 0 3px rgba(11,92,96,.14); }
.pt-page button { padding: 9px 18px; border: 1px solid #e2e8f0; border-radius: 9px; background: #fff; font: inherit; font-size: 14px; font-weight: 600; color: #334155; cursor: pointer; }
.pt-page button:disabled { opacity: .35; cursor: default; }
.pt-page button:focus-visible { outline: 2px solid #14918f; outline-offset: 2px; }
.pt-page .pt-btn { min-height: 40px; background: #0b5c60; border-color: #0b5c60; color: #fff; }
.pt-scroll { overflow-x: auto; }
.pt-page table { width: 100%; border-collapse: collapse; font-size: 14px; }
.pt-page th { background: #0b5c60; color: #fff; text-align: left; padding: 12px; font-size: 13px; text-transform: uppercase; white-space: nowrap; }
.pt-page td { padding: 13px 12px; border-bottom: 1px solid #f1f5f9; }
.pt-page th:last-child, .pt-page td:last-child { text-align: right; }
.pt-page tbody tr:hover { background: #f8fcfc; }
.pt-page td.pt-name { color: #0f172a; font-weight: 600; }
.pt-page td.pt-empty { text-align: center; color: #64748b; padding: 44px; }
.pt-badge { display: inline-block; padding: 3px 12px; border-radius: 20px; font-size: 12px; background: #dcfce7; color: #15803d; }
.pt-badge.off { background: #fee2e2; color: #991b1b; }
.pt-page button.pt-dots { border: none; background: transparent; font-size: 20px; line-height: 1; padding: 0 10px; color: #475569; }
.pt-backdrop { position: fixed; inset: 0; z-index: 1500; }
.pt-menu { position: fixed; z-index: 1501; width: 140px; padding: 6px; background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; box-shadow: 0 8px 24px rgba(15,23,42,.16); }
.pt-page .pt-menu button { display: block; width: 100%; border: none; text-align: left; padding: 8px 12px; }
.pt-page button.danger { color: #b91c1c; }
.pt-footer { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px; padding: 12px; color: #64748b; font-size: 12px; }
.pt-pager, .pt-pager label { display: flex; align-items: center; gap: 10px; }
.pt-pager { gap: 16px; }
.pt-page .pt-pager select { width: 56px; height: 28px; padding: 0 6px; font-size: 12px; }
.pt-page .pt-pager button { border: none; background: transparent; font-size: 20px; line-height: 1; padding: 2px 10px; }
.pt-error { margin: 0 0 14px; padding: 10px 14px; border-radius: 9px; background: #fef2f2; color: #991b1b; font-size: 14px; }
.pt-overlay { position: fixed; inset: 0; z-index: 2000; display: grid; place-items: center; padding: 16px; background: rgba(15,23,42,.55); }
.pt-modal { box-sizing: border-box; width: 100%; max-width: 720px; max-height: 90vh; overflow-y: auto; padding: 0 24px; border-radius: 14px; background: #fff; }
.pt-modal h2 { margin: 0 -24px; padding: 18px 24px; color: #fff; font-size: 20px; background: linear-gradient(120deg, #06393c, #00a9c7 55%, #06393c); }
.pt-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px 20px; margin-top: 20px; }
.pt-grid label { display: grid; gap: 7px; font-size: 13px; font-weight: 600; color: #475569; }
.pt-view { margin-top: 20px; }
.pt-view p { margin: 0; }
.pt-view small { display: block; color: #64748b; }
.pt-modal-actions { position: sticky; bottom: 0; display: flex; justify-content: flex-end; gap: 10px; margin: 22px -24px 0; padding: 14px 24px; border-top: 1px solid #e2e8f0; background: #fff; }
@media (max-width: 700px) {
  .pt-page { padding: 18px 12px; }
  .pt-grid { grid-template-columns: 1fr; }
}
.pt-filters { display: flex; flex-wrap: wrap; gap: 12px; flex: 1; }
.pt-page .pt-filters select { width: 160px; }
.pt-page .pt-modal h2 { color: #fff; }
.pt-page .pt-full { grid-column: 1 / -1; }
.pt-page textarea { box-sizing: border-box; width: 100%; padding: 10px 14px; border: 1px solid #e2e8f0; border-radius: 9px; font: inherit; font-size: 14px; color: #334155; resize: vertical; }
.pt-page textarea:focus { outline: none; border-color: #0b5c60; box-shadow: 0 0 0 3px rgba(11,92,96,.14); }
`;

export default function ProcessTypeMaster() {
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState({ search: '', status: '', page: 1, limit: 5 });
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

  const change = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormError('');
    try {
      await request(form._id ? `${API}/${form._id}` : API, {
        method: form._id ? 'PUT' : 'POST',
        body: JSON.stringify({
          name: form.name.trim(),
          description: form.description.trim(),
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
    if (!window.confirm(`Permanently delete process type "${row.name}"?`)) return;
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
    <div className="pt-page">
      <style>{CSS}</style>
      <h1>Process Type</h1>
      <p className="pt-sub">
        Manage job work process types such as Plating, Paint and Polish.
      </p>

      <div className="pt-card pt-toolbar">
        <div className="pt-filters">
          <div className="pt-search">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="7" />
              <path d="M21 21l-4.3-4.3" />
            </svg>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by process name or description..."
              aria-label="Search process types"
            />
          </div>
          <select
            value={query.status}
            aria-label="Filter by status"
            onChange={(e) => setQuery((q) => ({ ...q, status: e.target.value, page: 1 }))}
          >
            <option value="">All Status</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>
        <button className="pt-btn" onClick={() => openForm()}>+ Add Process Type</button>
      </div>

      {error && <p className="pt-error" role="alert">{error}</p>}

      <div className="pt-card">
        <div className="pt-scroll">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Process Name</th>
                <th>Description</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading || !result.data.length ? (
                <tr>
                  <td colSpan="5" className="pt-empty">
                    {loading ? 'Loading...' : 'No records found'}
                  </td>
                </tr>
              ) : (
                result.data.map((r, i) => (
                  <tr key={r._id}>
                    <td>{from + i}</td>
                    <td className="pt-name">{r.name}</td>
                    <td>{r.description || '-'}</td>
                    <td>
                      <span className={`pt-badge ${r.status === 'Active' ? '' : 'off'}`}>
                        {r.status}
                      </span>
                    </td>
                    <td>
                      <button
                        className="pt-dots"
                        aria-label={`Actions for ${r.name}`}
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

        <div className="pt-footer">
          <span>Total: {result.total} record(s)</span>
          <div className="pt-pager">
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
          <div className="pt-backdrop" onClick={() => setMenu(null)} onWheel={() => setMenu(null)} />
          <div className="pt-menu" style={{ top: menu.top, left: menu.left }}>
            <button onClick={() => { setView(menu.row); setMenu(null); }}>View</button>
            <button onClick={() => { openForm(menu.row); setMenu(null); }}>Edit</button>
            <button className="danger" onClick={() => { remove(menu.row); setMenu(null); }}>Delete</button>
          </div>
        </>
      )}

      {view && (
        <div className="pt-overlay">
          <div className="pt-modal">
            <h2>Process Type Details</h2>
            <div className="pt-grid pt-view">
              {[
                ['Process Name', view.name],
                ['Status', view.status],
                ['Description', view.description],
              ].map(([k, v]) => (
                <p key={k}><small>{k}</small>{v || '-'}</p>
              ))}
            </div>
            <div className="pt-modal-actions">
              <button onClick={() => setView(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {form && (
        <div className="pt-overlay">
          <form className="pt-modal" onSubmit={save}>
            <h2>{form._id ? 'Edit' : 'Add'} Process Type</h2>
            <div className="pt-grid">
              <label>
                Process Name *
                <input required autoFocus value={form.name} onChange={(e) => change('name', e.target.value)} placeholder="e.g. Plating" />
              </label>
              <label>
                Status *
                <select value={form.status} onChange={(e) => change('status', e.target.value)}>
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </label>
              <label className="pt-full">
                Description
                <textarea rows="3" value={form.description} onChange={(e) => change('description', e.target.value)} />
              </label>
            </div>
            {formError && <p className="pt-error" role="alert">{formError}</p>}
            <div className="pt-modal-actions">
              <button type="button" onClick={() => setForm(null)}>Cancel</button>
              <button className="pt-btn" disabled={saving}>
                {saving ? 'Saving...' : form._id ? 'Save' : 'Create Process Type'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}