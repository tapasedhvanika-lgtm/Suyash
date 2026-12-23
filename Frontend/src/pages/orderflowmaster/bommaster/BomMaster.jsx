// Frontend/src/pages/orderflowmaster/bommaster/BomMaster.jsx
import { useCallback, useEffect, useState } from 'react';

const BASE = (import.meta.env.VITE_API_URL || 'http://localhost:5009').replace(/\/(api\/?)?$/, '');
const ROOT = `${BASE}/api/order-flow`;
const API = `${ROOT}/bom`;
const getToken = () => localStorage.getItem('token');

const EMPTY_LINE = { rawMaterial: '', quantity: '', uom: '' };
const EMPTY = { product: '', version: 'V1', effectiveDate: '', remarks: '', status: 'Active' };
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

// Reads every page. Works with { data, pagination } and with { rows, total } (Product)
async function fetchAll(path) {
  const all = [];
  let page = 1;
  let total = 0;
  let rows = [];
  do {
    const res = await request(`${ROOT}/${path}?page=${page}&limit=100`);
    rows = res.data || res.rows;
    if (!Array.isArray(rows)) throw new Error('unexpected response format');
    all.push(...rows);
    total = res.pagination?.total ?? res.total ?? all.length;
    page += 1;
  } while (rows.length && all.length < total);
  return all;
}

const label = (item) => (item ? [item.code, item.name].filter(Boolean).join(' - ') : '-');
const showDate = (d) => (d ? new Date(d).toLocaleDateString('en-GB', { timeZone: 'UTC' }) : '-');

const CSS = `
.bm-page { padding: 18px 24px 32px; color: #334155; }
.bm-page h1 { margin: 0 0 4px; font-size: 24px; font-weight: 700; color: #0b5c60; }
.bm-sub { margin: 0 0 20px; color: #64748b; font-size: 14px; }
.bm-card { background: #fff; border-radius: 14px; box-shadow: 0 1px 6px rgba(15,23,42,.08); margin-bottom: 20px; overflow: hidden; }
.bm-toolbar { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px; padding: 16px; }
.bm-search { position: relative; width: 100%; max-width: 448px; }
.bm-search svg { position: absolute; left: 14px; top: 50%; transform: translateY(-50%); color: #94a3b8; }
.bm-page input, .bm-page select { box-sizing: border-box; width: 100%; height: 42px; padding: 0 14px; border: 1px solid #e2e8f0; border-radius: 9px; background: #fff; font: inherit; font-size: 14px; color: #334155; }
.bm-page .bm-search input { padding-left: 42px; }
.bm-page input:focus, .bm-page select:focus { outline: none; border-color: #0b5c60; box-shadow: 0 0 0 3px rgba(11,92,96,.14); }
.bm-page button { padding: 9px 18px; border: 1px solid #e2e8f0; border-radius: 9px; background: #fff; font: inherit; font-size: 14px; font-weight: 600; color: #334155; cursor: pointer; }
.bm-page button:disabled { opacity: .35; cursor: default; }
.bm-page button:focus-visible { outline: 2px solid #14918f; outline-offset: 2px; }
.bm-page .bm-btn { min-height: 40px; background: #0b5c60; border-color: #0b5c60; color: #fff; }
.bm-scroll { overflow-x: auto; }
.bm-page table { width: 100%; border-collapse: collapse; font-size: 14px; }
.bm-page th { background: #0b5c60; color: #fff; text-align: left; padding: 12px; font-size: 13px; text-transform: uppercase; white-space: nowrap; }
.bm-page td { padding: 13px 12px; border-bottom: 1px solid #f1f5f9; }
.bm-page th:last-child, .bm-page td:last-child { text-align: right; }
.bm-page tbody tr:hover { background: #f8fcfc; }
.bm-page td.bm-name { color: #0f172a; font-weight: 600; }
.bm-page td.bm-empty { text-align: center; color: #64748b; padding: 44px; }
.bm-badge { display: inline-block; padding: 3px 12px; border-radius: 20px; font-size: 12px; background: #dcfce7; color: #15803d; }
.bm-badge.off { background: #fee2e2; color: #991b1b; }
.bm-page button.bm-dots { border: none; background: transparent; font-size: 20px; line-height: 1; padding: 0 10px; color: #475569; }
.bm-backdrop { position: fixed; inset: 0; z-index: 1500; }
.bm-menu { position: fixed; z-index: 1501; width: 140px; padding: 6px; background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; box-shadow: 0 8px 24px rgba(15,23,42,.16); }
.bm-page .bm-menu button { display: block; width: 100%; border: none; text-align: left; padding: 8px 12px; }
.bm-page button.danger { color: #b91c1c; }
.bm-footer { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px; padding: 12px; color: #64748b; font-size: 12px; }
.bm-pager, .bm-pager label { display: flex; align-items: center; gap: 10px; }
.bm-pager { gap: 16px; }
.bm-page .bm-pager select { width: 56px; height: 28px; padding: 0 6px; font-size: 12px; }
.bm-page .bm-pager button { border: none; background: transparent; font-size: 20px; line-height: 1; padding: 2px 10px; }
.bm-error { margin: 0 0 14px; padding: 10px 14px; border-radius: 9px; background: #fef2f2; color: #991b1b; font-size: 14px; }
.bm-overlay { position: fixed; inset: 0; z-index: 2000; display: grid; place-items: center; padding: 16px; background: rgba(15,23,42,.55); }
.bm-modal { box-sizing: border-box; width: 100%; max-width: 720px; max-height: 90vh; overflow-y: auto; padding: 0 24px; border-radius: 14px; background: #fff; }
.bm-modal h2 { margin: 0 -24px; padding: 18px 24px; color: #fff; font-size: 20px; background: linear-gradient(120deg, #06393c, #00a9c7 55%, #06393c); }
.bm-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px 20px; margin-top: 20px; }
.bm-grid label { display: grid; gap: 7px; font-size: 13px; font-weight: 600; color: #475569; }
.bm-view { margin-top: 20px; }
.bm-view p { margin: 0; }
.bm-view small { display: block; color: #64748b; }
.bm-modal-actions { position: sticky; bottom: 0; display: flex; justify-content: flex-end; gap: 10px; margin: 22px -24px 0; padding: 14px 24px; border-top: 1px solid #e2e8f0; background: #fff; }
@media (max-width: 700px) {
  .bm-page { padding: 18px 12px; }
  .bm-grid { grid-template-columns: 1fr; }
}
.bm-filters { display: flex; flex-wrap: wrap; gap: 12px; flex: 1; }
.bm-page .bm-filters select { width: 160px; }
.bm-page .bm-modal h2 { color: #fff; }
.bm-page .bm-full { grid-column: 1 / -1; }
.bm-page textarea { box-sizing: border-box; width: 100%; padding: 10px 14px; border: 1px solid #e2e8f0; border-radius: 9px; font: inherit; font-size: 14px; color: #334155; resize: vertical; }
.bm-page textarea:focus { outline: none; border-color: #0b5c60; box-shadow: 0 0 0 3px rgba(11,92,96,.14); }
.bm-page .bm-grid label.bm-check { display: flex; align-items: center; gap: 10px; }
.bm-page .bm-check input { width: 18px; height: 18px; accent-color: #0b5c60; }
.bm-hint { font-weight: 400; color: #b45309; }
.bm-section { margin: 22px 0 10px; font-size: 15px; font-weight: 700; color: #0b5c60; }
.bm-line { display: grid; grid-template-columns: 2fr 1fr 1fr auto; gap: 10px; margin-bottom: 10px; }
.bm-page button.bm-remove { color: #b91c1c; }
.bm-view-table { margin-top: 20px; }
@media (max-width: 700px) { .bm-line { grid-template-columns: 1fr; } }
`;

export default function BomMaster() {
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState({ search: '', status: '', page: 1, limit: 5 });
  const [result, setResult] = useState({ data: [], total: 0, totalPages: 1 });
  const [lists, setLists] = useState({ products: [], materials: [], uoms: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState(null);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [menu, setMenu] = useState(null);
  const [view, setView] = useState(null);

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

  // Each list loads separately, so one failure does not empty the others
  const loadLists = useCallback(async () => {
    const sources = [
      ['products', 'product'],
      ['materials', 'raw-material'],
      ['uoms', 'uom'],
    ];
    const results = await Promise.allSettled(sources.map(([, path]) => fetchAll(path)));
    const next = {};
    const failed = [];
    results.forEach((result, i) => {
      const [key, path] = sources[i];
      if (result.status === 'fulfilled') next[key] = result.value;
      else failed.push(`${path}: ${result.reason.message}`);
    });
    setLists((prev) => ({ ...prev, ...next }));
    if (failed.length) setFormError(`Could not load ${failed.join(', ')}`);
  }, []);

  const openForm = (row) => {
    setFormError('');
    setForm(
      row
        ? {
            _id: row._id,
            product: row.product?._id || '',
            version: row.version,
            effectiveDate: row.effectiveDate?.slice(0, 10) || '',
            remarks: row.remarks || '',
            status: row.status,
            components: row.components.map((c) => ({
              rawMaterial: c.rawMaterial?._id || '',
              quantity: c.quantity,
              uom: c.uom,
            })),
          }
        : { ...EMPTY, components: [{ ...EMPTY_LINE }] }
    );
    loadLists();
  };

  const change = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const changeLine = (index, key, value) =>
    setForm((f) => ({
      ...f,
      components: f.components.map((line, i) => {
        if (i !== index) return line;
        const next = { ...line, [key]: value };
        // Fill the unit from the selected raw material
        if (key === 'rawMaterial') next.uom = lists.materials.find((m) => m._id === value)?.uom || '';
        return next;
      }),
    }));

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormError('');
    try {
      const { _id, ...payload } = form;
      payload.components = payload.components.map((c) => ({ ...c, quantity: Number(c.quantity) }));
      await request(_id ? `${API}/${_id}` : API, {
        method: _id ? 'PUT' : 'POST',
        body: JSON.stringify(payload),
      });
      setForm(null);
      await load();
    } catch (err) {
      setFormError(err.message);
    }
    setSaving(false);
  };

  const remove = async (row) => {
    if (!window.confirm(`Delete BOM ${row.version} of "${label(row.product)}"?`)) return;
    try {
      await request(`${API}/${row._id}`, { method: 'DELETE' });
      await load();
    } catch (e) {
      setError(e.message);
    }
  };

  // Active records, plus whatever is already selected
  const options = (items, selected) =>
    items.filter((x) => x.status !== 'Inactive' || x._id === selected);
  const unitNames = (current) => {
    const names = lists.uoms.filter((u) => u.status !== 'Inactive').map((u) => u.name);
    if (current) names.push(current);
    return [...new Set(names.filter(Boolean))];
  };

  const goTo = (page) => setQuery((q) => ({ ...q, page }));
  const from = result.total ? (query.page - 1) * query.limit + 1 : 0;
  const to = Math.min(query.page * query.limit, result.total);

  return (
    <div className="bm-page">
      <style>{CSS}</style>
      <h1>Bill of Materials</h1>
      <p className="bm-sub">Map products to raw materials with quantities, units, version and effective date.</p>

      <div className="bm-card bm-toolbar">
        <div className="bm-filters">
          <div className="bm-search">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="7" />
              <path d="M21 21l-4.3-4.3" />
            </svg>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by product, raw material, version..."
              aria-label="Search BOM"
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
        <button className="bm-btn" onClick={() => openForm()}>+ Add BOM</button>
      </div>

      {error && <p className="bm-error" role="alert">{error}</p>}

      <div className="bm-card">
        <div className="bm-scroll">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Product</th>
                <th>Version</th>
                <th>Effective Date</th>
                <th>Components</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading || !result.data.length ? (
                <tr>
                  <td colSpan="7" className="bm-empty">{loading ? 'Loading...' : 'No records found'}</td>
                </tr>
              ) : (
                result.data.map((r, i) => (
                  <tr key={r._id}>
                    <td>{from + i}</td>
                    <td className="bm-name">{label(r.product)}</td>
                    <td>{r.version}</td>
                    <td>{showDate(r.effectiveDate)}</td>
                    <td>{r.components.length}</td>
                    <td>
                      <span className={`bm-badge ${r.status === 'Active' ? '' : 'off'}`}>{r.status}</span>
                    </td>
                    <td>
                      <button
                        className="bm-dots"
                        aria-label={`Actions for ${label(r.product)}`}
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

        <div className="bm-footer">
          <span>Total: {result.total} record(s)</span>
          <div className="bm-pager">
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
          <div className="bm-backdrop" onClick={() => setMenu(null)} onWheel={() => setMenu(null)} />
          <div className="bm-menu" style={{ top: menu.top, left: menu.left }}>
            <button onClick={() => { setView(menu.row); setMenu(null); }}>View</button>
            <button onClick={() => { openForm(menu.row); setMenu(null); }}>Edit</button>
            <button className="danger" onClick={() => { remove(menu.row); setMenu(null); }}>Delete</button>
          </div>
        </>
      )}

      {view && (
        <div className="bm-overlay">
          <div className="bm-modal">
            <h2>BOM Details</h2>
            <div className="bm-grid bm-view">
              {[
                ['Product', label(view.product)],
                ['Version', view.version],
                ['Effective Date', showDate(view.effectiveDate)],
                ['Status', view.status],
                ['Remarks', view.remarks],
              ].map(([k, v]) => (
                <p key={k}><small>{k}</small>{v || '-'}</p>
              ))}
            </div>
            <div className="bm-scroll bm-view-table">
              <table>
                <thead>
                  <tr><th>Raw Material</th><th>Quantity</th><th>UOM</th></tr>
                </thead>
                <tbody>
                  {view.components.map((c, i) => (
                    <tr key={i}>
                      <td>{label(c.rawMaterial)}</td>
                      <td>{c.quantity}</td>
                      <td>{c.uom}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="bm-modal-actions">
              <button onClick={() => setView(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {form && (
        <div className="bm-overlay">
          <form className="bm-modal" onSubmit={save}>
            <h2>{form._id ? 'Edit' : 'Add'} Bill of Materials</h2>
            <div className="bm-grid">
              <label>
                Product *
                <select required value={form.product} onChange={(e) => change('product', e.target.value)}>
                  <option value="">Select Product</option>
                  {options(lists.products, form.product).map((p) => (
                    <option key={p._id} value={p._id}>{label(p)}</option>
                  ))}
                </select>
              </label>
              <label>
                Version *
                <input required value={form.version} onChange={(e) => change('version', e.target.value)} />
              </label>
              <label>
                Effective Date *
                <input type="date" required value={form.effectiveDate} onChange={(e) => change('effectiveDate', e.target.value)} />
              </label>
              <label>
                Status *
                <select value={form.status} onChange={(e) => change('status', e.target.value)}>
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </label>
              <label className="bm-full">
                Remarks
                <textarea rows="2" value={form.remarks} onChange={(e) => change('remarks', e.target.value)} />
              </label>
            </div>

            <p className="bm-section">Raw Materials (quantity needed for 1 unit of product)</p>
            {form.components.map((line, i) => (
              <div className="bm-line" key={i}>
                <select required aria-label="Raw material" value={line.rawMaterial} onChange={(e) => changeLine(i, 'rawMaterial', e.target.value)}>
                  <option value="">Select Raw Material</option>
                  {options(lists.materials, line.rawMaterial).map((m) => (
                    <option key={m._id} value={m._id}>{label(m)}</option>
                  ))}
                </select>
                <input type="number" required min="0.001" step="0.001" aria-label="Quantity" placeholder="Quantity" value={line.quantity} onChange={(e) => changeLine(i, 'quantity', e.target.value)} />
                <select required aria-label="Unit of measure" value={line.uom} onChange={(e) => changeLine(i, 'uom', e.target.value)}>
                  <option value="">Select UOM</option>
                  {unitNames(line.uom).map((u) => <option key={u} value={u}>{u}</option>)}
                </select>
                <button
                  type="button"
                  className="bm-remove"
                  aria-label="Remove line"
                  disabled={form.components.length === 1}
                  onClick={() => change('components', form.components.filter((_, n) => n !== i))}
                >
                  ×
                </button>
              </div>
            ))}
            <button type="button" onClick={() => change('components', [...form.components, { ...EMPTY_LINE }])}>
              + Add Raw Material
            </button>

            {formError && <p className="bm-error" role="alert">{formError}</p>}
            <div className="bm-modal-actions">
              <button type="button" onClick={() => setForm(null)}>Cancel</button>
              <button className="bm-btn" disabled={saving}>
                {saving ? 'Saving...' : form._id ? 'Save' : 'Create BOM'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}