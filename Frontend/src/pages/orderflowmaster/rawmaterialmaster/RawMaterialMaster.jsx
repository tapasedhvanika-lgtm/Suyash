// Frontend/src/pages/orderflowmaster/rawmaterialmaster/RawMaterialMaster.jsx
import { useCallback, useEffect, useState } from 'react';

// Same API settings as the Tax Config page
const BASE = (import.meta.env.VITE_API_URL || 'http://localhost:5009').replace(/\/(api\/?)?$/, '');
const ROOT = `${BASE}/api/order-flow`;
const API = `${ROOT}/raw-material`;
const getToken = () => localStorage.getItem('token');

const EMPTY = {
  code: '',
  name: '',
  description: '',
  category: '',
  uom: '',
  stockTracking: true,
  status: 'Active',
};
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
.rm-page { padding: 18px 24px 32px; color: #334155; }
.rm-page h1 { margin: 0 0 4px; font-size: 24px; font-weight: 700; color: #0b5c60; }
.rm-sub { margin: 0 0 20px; color: #64748b; font-size: 14px; }
.rm-card { background: #fff; border-radius: 14px; box-shadow: 0 1px 6px rgba(15,23,42,.08); margin-bottom: 20px; overflow: hidden; }
.rm-toolbar { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px; padding: 16px; }
.rm-search { position: relative; width: 100%; max-width: 448px; }
.rm-search svg { position: absolute; left: 14px; top: 50%; transform: translateY(-50%); color: #94a3b8; }
.rm-page input, .rm-page select { box-sizing: border-box; width: 100%; height: 42px; padding: 0 14px; border: 1px solid #e2e8f0; border-radius: 9px; background: #fff; font: inherit; font-size: 14px; color: #334155; }
.rm-page .rm-search input { padding-left: 42px; }
.rm-page input:focus, .rm-page select:focus { outline: none; border-color: #0b5c60; box-shadow: 0 0 0 3px rgba(11,92,96,.14); }
.rm-page button { padding: 9px 18px; border: 1px solid #e2e8f0; border-radius: 9px; background: #fff; font: inherit; font-size: 14px; font-weight: 600; color: #334155; cursor: pointer; }
.rm-page button:disabled { opacity: .35; cursor: default; }
.rm-page button:focus-visible { outline: 2px solid #14918f; outline-offset: 2px; }
.rm-page .rm-btn { min-height: 40px; background: #0b5c60; border-color: #0b5c60; color: #fff; }
.rm-scroll { overflow-x: auto; }
.rm-page table { width: 100%; border-collapse: collapse; font-size: 14px; }
.rm-page th { background: #0b5c60; color: #fff; text-align: left; padding: 12px; font-size: 13px; text-transform: uppercase; white-space: nowrap; }
.rm-page td { padding: 13px 12px; border-bottom: 1px solid #f1f5f9; }
.rm-page th:last-child, .rm-page td:last-child { text-align: right; }
.rm-page tbody tr:hover { background: #f8fcfc; }
.rm-page td.rm-name { color: #0f172a; font-weight: 600; }
.rm-page td.rm-empty { text-align: center; color: #64748b; padding: 44px; }
.rm-badge { display: inline-block; padding: 3px 12px; border-radius: 20px; font-size: 12px; background: #dcfce7; color: #15803d; }
.rm-badge.off { background: #fee2e2; color: #991b1b; }
.rm-page button.rm-dots { border: none; background: transparent; font-size: 20px; line-height: 1; padding: 0 10px; color: #475569; }
.rm-backdrop { position: fixed; inset: 0; z-index: 1500; }
.rm-menu { position: fixed; z-index: 1501; width: 140px; padding: 6px; background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; box-shadow: 0 8px 24px rgba(15,23,42,.16); }
.rm-page .rm-menu button { display: block; width: 100%; border: none; text-align: left; padding: 8px 12px; }
.rm-page button.danger { color: #b91c1c; }
.rm-footer { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px; padding: 12px; color: #64748b; font-size: 12px; }
.rm-pager, .rm-pager label { display: flex; align-items: center; gap: 10px; }
.rm-pager { gap: 16px; }
.rm-page .rm-pager select { width: 56px; height: 28px; padding: 0 6px; font-size: 12px; }
.rm-page .rm-pager button { border: none; background: transparent; font-size: 20px; line-height: 1; padding: 2px 10px; }
.rm-error { margin: 0 0 14px; padding: 10px 14px; border-radius: 9px; background: #fef2f2; color: #991b1b; font-size: 14px; }
.rm-overlay { position: fixed; inset: 0; z-index: 2000; display: grid; place-items: center; padding: 16px; background: rgba(15,23,42,.55); }
.rm-modal { box-sizing: border-box; width: 100%; max-width: 720px; max-height: 90vh; overflow-y: auto; padding: 0 24px; border-radius: 14px; background: #fff; }
.rm-modal h2 { margin: 0 -24px; padding: 18px 24px; color: #fff; font-size: 20px; background: linear-gradient(120deg, #06393c, #00a9c7 55%, #06393c); }
.rm-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px 20px; margin-top: 20px; }
.rm-grid label { display: grid; gap: 7px; font-size: 13px; font-weight: 600; color: #475569; }
.rm-view { margin-top: 20px; }
.rm-view p { margin: 0; }
.rm-view small { display: block; color: #64748b; }
.rm-modal-actions { position: sticky; bottom: 0; display: flex; justify-content: flex-end; gap: 10px; margin: 22px -24px 0; padding: 14px 24px; border-top: 1px solid #e2e8f0; background: #fff; }
@media (max-width: 700px) {
  .rm-page { padding: 18px 12px; }
  .rm-grid { grid-template-columns: 1fr; }
}
.rm-filters { display: flex; flex-wrap: wrap; gap: 12px; flex: 1; }
.rm-page .rm-filters select { width: 160px; }
.rm-page .rm-modal h2 { color: #fff; }
.rm-page .rm-full { grid-column: 1 / -1; }
.rm-page textarea { box-sizing: border-box; width: 100%; padding: 10px 14px; border: 1px solid #e2e8f0; border-radius: 9px; font: inherit; font-size: 14px; color: #334155; resize: vertical; }
.rm-page textarea:focus { outline: none; border-color: #0b5c60; box-shadow: 0 0 0 3px rgba(11,92,96,.14); }
.rm-page .rm-grid label.rm-check { display: flex; align-items: center; gap: 10px; }
.rm-page .rm-check input { width: 18px; height: 18px; accent-color: #0b5c60; }
.rm-hint { font-weight: 400; color: #b45309; }
`;

export default function RawMaterialMaster() {
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState({ search: '', status: '', page: 1, limit: 5 });
  const [result, setResult] = useState({ data: [], total: 0, totalPages: 1 });
  const [uoms, setUoms] = useState([]);
  const [uomError, setUomError] = useState('');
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

  const loadUoms = useCallback(async () => {
    setUomError('');
    try {
      const res = await request(`${ROOT}/uom?page=1&limit=100`);
      setUoms(res.data.filter((u) => u.status !== 'Inactive'));
    } catch (e) {
      setUomError(e.message);
    }
  }, []);

  useEffect(() => {
    loadUoms();
  }, [loadUoms]);

  const openForm = (row) => {
    setFormError('');
    setForm({ ...EMPTY, ...row });
    loadUoms(); // picks up units added recently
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
          code: form.code.trim(),
          name: form.name.trim(),
          description: form.description.trim(),
          category: form.category.trim(),
          uom: form.uom,
          stockTracking: form.stockTracking,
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
    if (!window.confirm(`Delete raw material "${row.name}"?`)) return;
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

  // The dropdown shows the unit name (nos, kg, ...)
  const uomOptions = [...new Set(uoms.map((u) => u.name).filter(Boolean))];
  if (form?.uom && !uomOptions.includes(form.uom)) uomOptions.push(form.uom);

  return (
    <div className="rm-page">
      <style>{CSS}</style>
      <h1>Raw Material Master</h1>
      <p className="rm-sub">
        Manage raw material code, name, unit, category, stock tracking and status.
      </p>

      <div className="rm-card rm-toolbar">
        <div className="rm-filters">
          <div className="rm-search">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="7" />
              <path d="M21 21l-4.3-4.3" />
            </svg>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by code, name, category..."
              aria-label="Search raw materials"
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
        <button className="rm-btn" onClick={() => openForm()}>+ Add Raw Material</button>
      </div>

      {error && <p className="rm-error" role="alert">{error}</p>}

      <div className="rm-card">
        <div className="rm-scroll">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Code</th>
                <th>Name</th>
                <th>Category</th>
                <th>UOM</th>
                <th>Stock Tracking</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading || !result.data.length ? (
                <tr>
                  <td colSpan="8" className="rm-empty">
                    {loading ? 'Loading...' : 'No records found'}
                  </td>
                </tr>
              ) : (
                result.data.map((r, i) => (
                  <tr key={r._id}>
                    <td>{from + i}</td>
                    <td className="rm-name">{r.code}</td>
                    <td>{r.name}</td>
                    <td>{r.category}</td>
                    <td>{r.uom}</td>
                    <td>{r.stockTracking ? 'Yes' : 'No'}</td>
                    <td>
                      <span className={`rm-badge ${r.status === 'Active' ? '' : 'off'}`}>
                        {r.status}
                      </span>
                    </td>
                    <td>
                      <button
                        className="rm-dots"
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

        <div className="rm-footer">
          <span>Total: {result.total} record(s)</span>
          <div className="rm-pager">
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
          <div className="rm-backdrop" onClick={() => setMenu(null)} onWheel={() => setMenu(null)} />
          <div className="rm-menu" style={{ top: menu.top, left: menu.left }}>
            <button onClick={() => { setView(menu.row); setMenu(null); }}>View</button>
            <button onClick={() => { openForm(menu.row); setMenu(null); }}>Edit</button>
            <button className="danger" onClick={() => { remove(menu.row); setMenu(null); }}>Delete</button>
          </div>
        </>
      )}

      {view && (
        <div className="rm-overlay">
          <div className="rm-modal">
            <h2>Raw Material Details</h2>
            <div className="rm-grid rm-view">
              {[
                ['Code', view.code],
                ['Name', view.name],
                ['Category', view.category],
                ['Unit of Measure', view.uom],
                ['Stock Tracking', view.stockTracking ? 'Yes' : 'No'],
                ['Status', view.status],
                ['Description', view.description],
              ].map(([k, v]) => (
                <p key={k}><small>{k}</small>{v || '-'}</p>
              ))}
            </div>
            <div className="rm-modal-actions">
              <button onClick={() => setView(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {form && (
        <div className="rm-overlay">
          <form className="rm-modal" onSubmit={save}>
            <h2>{form._id ? 'Edit' : 'Add'} Raw Material</h2>
            <div className="rm-grid">
              <label>
                Code *
                <input required autoFocus value={form.code} onChange={(e) => change('code', e.target.value)} placeholder="e.g. RM001" />
              </label>
              <label>
                Name *
                <input required value={form.name} onChange={(e) => change('name', e.target.value)} placeholder="e.g. MS Rod" />
              </label>
              <label>
                Category *
                <input required value={form.category} onChange={(e) => change('category', e.target.value)} placeholder="e.g. Steel" />
              </label>
              <label>
                Unit of Measure *
                <select required value={form.uom} onChange={(e) => change('uom', e.target.value)}>
                  <option value="">Select UOM</option>
                  {uomOptions.map((u) => <option key={u} value={u}>{u}</option>)}
                </select>
                {uomError && <span className="rm-hint">Could not load units: {uomError}</span>}
              </label>
              <label className="rm-full">
                Description
                <textarea rows="3" value={form.description} onChange={(e) => change('description', e.target.value)} />
              </label>
              <label>
                Status *
                <select value={form.status} onChange={(e) => change('status', e.target.value)}>
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </label>
              <label className="rm-check">
                <input type="checkbox" checked={form.stockTracking} onChange={(e) => change('stockTracking', e.target.checked)} />
                Track stock for this material
              </label>
            </div>
            {formError && <p className="rm-error" role="alert">{formError}</p>}
            <div className="rm-modal-actions">
              <button type="button" onClick={() => setForm(null)}>Cancel</button>
              <button className="rm-btn" disabled={saving}>
                {saving ? 'Saving...' : form._id ? 'Save' : 'Create Raw Material'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}