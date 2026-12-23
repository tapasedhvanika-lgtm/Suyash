// Frontend/src/pages/orderflowmaster/bommaster/BomMaster.jsx
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import axios from 'axios';
import BASE_URL from '../../../config/Config';

const FONT = { fontFamily: 'Roboto, Helvetica, Arial, sans-serif' };

const ROOT = `${BASE_URL}/api/order-flow`;
const API = `${ROOT}/bom`;
const getToken = () => localStorage.getItem('token');

const EMPTY_LINE = { rawMaterial: '', quantity: '', uom: '' };
const EMPTY = { product: '', version: 'V1', effectiveDate: '', remarks: '', status: 'Active' };
const PAGE_SIZES = [5, 10, 25, 50];

async function request(url, options = {}) {
  const token = getToken();
  const res = await axios({
    url,
    method: options.method || 'GET',
    data: options.body ? JSON.parse(options.body) : undefined,
    params: options.params,
    headers: { Authorization: `Bearer ${token}` },
    signal: options.signal,
  });
  return res.data;
}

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
.bm-page { padding: 24px 32px; color: #334155; }
.bm-page h1 { margin: 0 0 4px; font-size: 24px; font-weight: 700; color: #151C26; }
.bm-sub { margin: 0 0 20px; color: #64748b; font-size: 14px; }
.bm-card { background: #fff; border-radius: 12px; border: 1px solid #e5e7eb; box-shadow: 0 1px 3px rgba(0,0,0,0.04); margin-bottom: 20px; overflow: visible; }
.bm-toolbar { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px; padding: 16px; }
.bm-filters { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; flex: 1; }
.bm-search { position: relative; width: 100%; max-width: 448px; }
.bm-search svg { position: absolute; left: 14px; top: 50%; transform: translateY(-50%); color: #94a3b8; }
.bm-page input, .bm-page select { box-sizing: border-box; width: 100%; height: 42px; padding: 0 14px; border: 1px solid #e2e8f0; border-radius: 8px; background: #fff; font: inherit; font-size: 14px; color: #334155; }
.bm-page .bm-search input { padding-left: 42px; }
.bm-page input:focus, .bm-page select:focus { outline: none; border-color: #0b5c60; box-shadow: 0 0 0 3px rgba(11,92,96,.14); }
.bm-page button { padding: 9px 18px; border: 1px solid #e2e8f0; border-radius: 8px; background: #fff; font: inherit; font-size: 14px; font-weight: 600; color: #334155; cursor: pointer; }
.bm-page button:disabled { opacity: .35; cursor: default; }
.bm-page button:focus-visible { outline: 2px solid #14918f; outline-offset: 2px; }
.bm-page .bm-btn { min-height: 40px; background: #063C3F; border-color: #063C3F; color: #fff; }
.bm-scroll { overflow-x: auto; }
.bm-page table { width: 100%; border-collapse: collapse; font-size: 14px; }
.bm-page th { background: #063C3F; color: #fff; text-align: left; padding: 14px 12px; font-size: 12px; text-transform: uppercase; white-space: nowrap; letter-spacing: 0.02em; }
.bm-page td { padding: 14px 12px; border-bottom: 1px solid #f1f5f9; }
.bm-page th:last-child, .bm-page td:last-child { text-align: right; }
.bm-page tbody tr:hover { background: #f8fcfc; }
.bm-page td.bm-name { color: #151C26; font-weight: 700; }
.bm-page td.bm-empty { text-align: center; color: #64748b; padding: 44px; }
.bm-badge { display: inline-block; padding: 3px 12px; border-radius: 20px; font-size: 12px; background: #dcfce7; color: #15803d; font-weight: 500; }
.bm-badge.off { background: #fee2e2; color: #991b1b; }
.bm-page button.bm-dots { border: none; background: transparent; font-size: 20px; line-height: 1; padding: 0 10px; color: #475569; }
.bm-backdrop { position: fixed; inset: 0; z-index: 1500; }
.bm-menu { position: fixed; z-index: 1501; width: 140px; padding: 6px; background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; box-shadow: 0 8px 24px rgba(15,23,42,.16); }
.bm-menu button { display: block; width: 100%; border: none; text-align: left; padding: 8px 12px; font-size: 13px; cursor: pointer; background: transparent; color: #374151; }
.bm-menu button:hover { background: #f3f4f6; }
.bm-menu button.danger { color: #b91c1c; }
.bm-footer { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px; padding: 12px 16px; color: #64748b; font-size: 12px; }
.bm-pager, .bm-pager label { display: flex; align-items: center; gap: 10px; }
.bm-pager { gap: 16px; }
.bm-page .bm-pager select { width: 56px; height: 28px; padding: 0 6px; font-size: 12px; }
.bm-page .bm-pager button { border: none; background: transparent; font-size: 20px; line-height: 1; padding: 2px 10px; }
.bm-error { margin: 0 0 14px; padding: 10px 14px; border-radius: 8px; background: #fef2f2; color: #991b1b; font-size: 14px; }
.bm-section { margin: 22px 0 10px; font-size: 15px; font-weight: 700; color: #0b5c60; }
.bm-line { display: grid; grid-template-columns: 2fr 1fr 1fr auto; gap: 10px; margin-bottom: 10px; }
.bm-page button.bm-remove { color: #b91c1c; }
.bm-view-table { margin-top: 20px; }
`;

// Modal rendered into body with CSS included so styles never break
const Modal = ({ title, onClose, children }) =>
  createPortal(
    <>
      <style>{CSS}</style>
      <div
        style={{
          ...FONT,
          position: 'fixed',
          inset: 0,
          zIndex: 9999,
          background: 'rgba(15,23,42,0.55)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '88px 16px 16px',
        }}
      >
        <div
          style={{
            background: '#fff',
            borderRadius: 16,
            boxShadow: '0 20px 50px rgba(0,0,0,.25)',
            width: '100%',
            maxWidth: 720,
            maxHeight: '100%',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '16px 24px',
              borderBottom: '1px solid #e5e7eb',
            }}
          >
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: '#151C26' }}>{title}</h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              style={{
                border: 'none',
                background: 'transparent',
                fontSize: 24,
                lineHeight: 1,
                color: '#9ca3af',
                cursor: 'pointer',
              }}
            >
              ×
            </button>
          </div>
          <div style={{ padding: 24, overflowY: 'auto' }}>{children}</div>
        </div>
      </div>
    </>,
    document.body
  );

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
  const [selected, setSelected] = useState([]);
  const actionMenuRef = useRef(null);

  useEffect(() => { setSelected([]); }, [result]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (actionMenuRef.current && !actionMenuRef.current.contains(e.target)) {
        setMenu(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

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
      if (e.name !== 'AbortError' && e.name !== 'CanceledError') setError(e.message);
    }
    if (!signal?.aborted) setLoading(false);
  }, [query]);

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load]);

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

  const options = (items, selectedId) =>
    items.filter((x) => x.status !== 'Inactive' || x._id === selectedId);
  const unitNames = (current) => {
    const names = lists.uoms.filter((u) => u.status !== 'Inactive').map((u) => u.name);
    if (current) names.push(current);
    return [...new Set(names.filter(Boolean))];
  };

  const goTo = (page) => setQuery((q) => ({ ...q, page }));
  const from = result.total ? (query.page - 1) * query.limit + 1 : 0;
  const to = Math.min(query.page * query.limit, result.total);

  const allSelected = result.data.length > 0 && selected.length === result.data.length;
  const someSelected = selected.length > 0 && !allSelected;
  const toggleAll = () => setSelected(allSelected ? [] : result.data.map((r) => r._id));
  const toggleRow = (id) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const inputClass =
    'w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm bg-white focus:outline-none focus:border-[#0A5C60]';
  const primaryBtn =
    'bg-[#063C3F] text-white rounded-lg text-sm font-semibold hover:bg-[#0A5C60] transition';

  return (
    <div className="p-6 bg-[#F8FFFC] min-h-screen" style={FONT}>
      <style>{CSS}</style>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-[#151C26]">Bill of Materials</h1>
        <p className="text-sm text-gray-600 mt-1">
          Map products to raw materials with quantities, units, version and effective date.
        </p>
      </div>

      {/* Toolbar */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4 flex-1">
          <div className="relative flex-1 min-w-[240px] max-w-xl">
            <input
              type="text"
              placeholder="Search by product, raw material, version..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setQuery((q) => ({ ...q, page: 1 })); }}
              className="w-full h-[45px] pl-12 pr-4 text-sm border border-gray-300 rounded-lg focus:outline-none focus:border-[#0A5C60]"
            />
            <svg className="w-5 h-5 text-gray-400 absolute left-4 top-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          <select
            value={query.status}
            aria-label="Filter by status"
            onChange={(e) => setQuery((q) => ({ ...q, status: e.target.value, page: 1 }))}
            className="h-[45px] px-4 text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:border-[#0A5C60]"
          >
            <option value="">All Status</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>
        <button onClick={() => openForm()} className={`${primaryBtn} flex items-center gap-3 px-6 h-[45px]`}>
          <span className="text-xl leading-none">+</span> Add BOM
        </button>
      </div>

      {error && <p className="bm-error" role="alert">{error}</p>}

      {/* Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        <table className="w-full text-sm text-left">
          <thead>
            <tr className="bg-[#063C3F] text-white">
              <th className="px-6 py-5 w-20 rounded-tl-xl">
                <input
                  type="checkbox"
                  aria-label="Select all"
                  checked={allSelected}
                  ref={(el) => { if (el) el.indeterminate = someSelected; }}
                  onChange={toggleAll}
                  className="w-[18px] h-[18px] align-middle cursor-pointer accent-[#0A5C60]"
                />
              </th>
              {['Product', 'Version', 'Effective Date', 'Components', 'Status'].map((h) => (
                <th key={h} className="px-3 py-5 font-bold">{h}</th>
              ))}
              <th className="px-6 py-5 font-bold text-right rounded-tr-xl">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading || result.data.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-10 text-center text-gray-400">
                  {loading ? 'Loading...' : 'No records found'}
                </td>
              </tr>
            ) : (
              result.data.map((row) => (
                <tr key={row._id} className="border-b border-gray-200 hover:bg-gray-50 transition">
                  <td className="px-6 py-5">
                    <input
                      type="checkbox"
                      aria-label={`Select ${label(row.product)}`}
                      checked={selected.includes(row._id)}
                      onChange={() => toggleRow(row._id)}
                      className="w-[18px] h-[18px] align-middle cursor-pointer accent-[#0A5C60]"
                    />
                  </td>
                  <td className="px-3 py-5 font-bold text-[#151C26]">{label(row.product)}</td>
                  <td className="px-3 py-5 text-[#151C26]">{row.version}</td>
                  <td className="px-3 py-5 text-[#151C26]">{showDate(row.effectiveDate)}</td>
                  <td className="px-3 py-5 text-[#151C26]">{row.components.length}</td>
                  <td className="px-3 py-5">
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${row.status === 'Active' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                      {row.status}
                    </span>
                  </td>
                  <td className="px-6 py-5 text-right relative">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        const box = e.currentTarget.getBoundingClientRect();
                        setMenu(menu?.row?._id === row._id ? null : { row, top: box.bottom + 4, left: box.right - 140 });
                      }}
                      aria-label="Actions"
                      className="px-2 text-xl font-bold text-gray-600 rounded-md hover:bg-gray-100"
                    >
                      ⋮
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        <div className="flex items-center justify-between px-6 py-3 text-xs text-gray-500">
          <div>
            Total: {result.total} record(s)
            {selected.length > 0 && ` | ${selected.length} selected`}
          </div>
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-1">
              Rows per page:
              <select
                value={query.limit}
                onChange={(e) => setQuery((q) => ({ ...q, page: 1, limit: Number(e.target.value) }))}
                className="border border-gray-200 rounded px-2 py-1"
              >
                {PAGE_SIZES.map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </label>
            <div>{result.total === 0 ? 0 : (query.page - 1) * query.limit + 1}–{Math.min(query.page * query.limit, result.total)} of {result.total}</div>
            <button onClick={() => goTo(query.page - 1)} disabled={loading || query.page <= 1} aria-label="Previous page" className="px-2 text-lg disabled:opacity-40">‹</button>
            <button onClick={() => goTo(query.page + 1)} disabled={loading || query.page >= result.totalPages} aria-label="Next page" className="px-2 text-lg disabled:opacity-40">›</button>
          </div>
        </div>
      </div>

      {/* 3-dot Action Menu */}
      {menu &&
        createPortal(
          <>
            <style>{CSS}</style>
            <div className="bm-backdrop" onClick={() => setMenu(null)} onWheel={() => setMenu(null)} />
            <div ref={actionMenuRef} className="bm-menu" style={{ top: menu.top, left: menu.left }}>
              <button onClick={() => { setView(menu.row); setMenu(null); }}>View Details</button>
              <button onClick={() => { openForm(menu.row); setMenu(null); }}>Edit</button>
              <button className="danger" onClick={() => { remove(menu.row); setMenu(null); }}>Delete</button>
            </div>
          </>,
          document.body
        )}

      {/* View Modal */}
      {view && (
        <Modal title="BOM Details" onClose={() => setView(null)}>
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
          <div className="flex justify-end mt-6">
            <button onClick={() => setView(null)} className={`${primaryBtn} px-5 py-2.5`}>Close</button>
          </div>
        </Modal>
      )}

      {/* Add / Edit Modal */}
      {form && (
        <Modal title={form._id ? 'Edit Bill of Materials' : 'Add New Bill of Materials'} onClose={() => setForm(null)}>
          <form onSubmit={save}>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block text-sm font-medium text-gray-700">
                <span className="block mb-1">Product *</span>
                <select required value={form.product} onChange={(e) => change('product', e.target.value)} className={inputClass}>
                  <option value="">Select Product</option>
                  {options(lists.products, form.product).map((p) => (
                    <option key={p._id} value={p._id}>{label(p)}</option>
                  ))}
                </select>
              </label>

              <label className="block text-sm font-medium text-gray-700">
                <span className="block mb-1">Version *</span>
                <input required value={form.version} onChange={(e) => change('version', e.target.value)} className={inputClass} />
              </label>

              <label className="block text-sm font-medium text-gray-700">
                <span className="block mb-1">Effective Date *</span>
                <input type="date" required value={form.effectiveDate} onChange={(e) => change('effectiveDate', e.target.value)} className={inputClass} />
              </label>

              <label className="block text-sm font-medium text-gray-700">
                <span className="block mb-1">Status *</span>
                <select value={form.status} onChange={(e) => change('status', e.target.value)} className={inputClass}>
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </label>

              <label className="block text-sm font-medium text-gray-700 sm:col-span-2">
                <span className="block mb-1">Remarks</span>
                <textarea rows="2" value={form.remarks} onChange={(e) => change('remarks', e.target.value)} className={inputClass} />
              </label>
            </div>

            <p className="bm-section">Raw Materials (quantity needed for 1 unit of product)</p>
            {form.components.map((line, i) => (
              <div className="bm-line" key={i}>
                <select required aria-label="Raw material" value={line.rawMaterial} onChange={(e) => changeLine(i, 'rawMaterial', e.target.value)} className={inputClass}>
                  <option value="">Select Raw Material</option>
                  {options(lists.materials, line.rawMaterial).map((m) => (
                    <option key={m._id} value={m._id}>{label(m)}</option>
                  ))}
                </select>
                <input type="number" required min="0.001" step="0.001" aria-label="Quantity" placeholder="Quantity" value={line.quantity} onChange={(e) => changeLine(i, 'quantity', e.target.value)} className={inputClass} />
                <select required aria-label="Unit of measure" value={line.uom} onChange={(e) => changeLine(i, 'uom', e.target.value)} className={inputClass}>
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
            <div className="flex justify-end gap-3 pt-5">
              <button type="button" onClick={() => setForm(null)} className="px-5 py-2.5 text-sm border border-gray-300 rounded-lg text-gray-600 hover:bg-gray-50">
                Cancel
              </button>
              <button type="submit" disabled={saving} className={`${primaryBtn} px-5 py-2.5`}>
                {saving ? 'Saving...' : form._id ? 'Update' : 'Save'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}