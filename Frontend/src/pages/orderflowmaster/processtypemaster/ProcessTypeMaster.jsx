// Frontend/src/pages/orderflowmaster/processtypemaster/ProcessTypeMaster.jsx
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import axios from 'axios';
import BASE_URL from '../../../config/Config';

const FONT = { fontFamily: 'Roboto, Helvetica, Arial, sans-serif' };

const ROOT = `${BASE_URL}/api/order-flow`;
const API = `${ROOT}/process-type`;
const getToken = () => localStorage.getItem('token');

const EMPTY = { name: '', description: '', status: 'Active' };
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

const CSS = `
.pt-page { padding: 24px 32px; color: #334155; }
.pt-page h1 { margin: 0 0 4px; font-size: 24px; font-weight: 700; color: #151C26; }
.pt-sub { margin: 0 0 20px; color: #64748b; font-size: 14px; }
.pt-error { margin: 0 0 14px; padding: 10px 14px; border-radius: 8px; background: #fef2f2; color: #991b1b; font-size: 14px; }
.pt-backdrop { position: fixed; inset: 0; z-index: 1500; }
.pt-menu { position: fixed; z-index: 1501; width: 140px; padding: 6px; background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; box-shadow: 0 8px 24px rgba(15,23,42,.16); }
.pt-menu button { display: block; width: 100%; border: none; text-align: left; padding: 8px 12px; font-size: 13px; cursor: pointer; background: transparent; color: #374151; }
.pt-menu button:hover { background: #f3f4f6; }
.pt-menu button.danger { color: #b91c1c; }
`;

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
            maxWidth: 640,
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
          description: (form.description || '').trim(),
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
    if (!window.confirm(`Delete process type "${row.name}"?`)) return;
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
        <h1 className="text-2xl font-bold text-[#151C26]">Process Type</h1>
        <p className="text-sm text-gray-600 mt-1">
          Manage job work process types such as Plating, Paint and Polish.
        </p>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4 flex-1">
          <div className="relative flex-1 min-w-[240px] max-w-xl">
            <input
              type="text"
              placeholder="Search by process name or description..."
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
          <span className="text-xl leading-none">+</span> Add Process Type
        </button>
      </div>

      {error && <p className="pt-error" role="alert">{error}</p>}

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
              {['Process Name', 'Description', 'Status'].map((h) => (
                <th key={h} className="px-3 py-5 font-bold">{h}</th>
              ))}
              <th className="px-6 py-5 font-bold text-right rounded-tr-xl">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading || result.data.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-10 text-center text-gray-400">
                  {loading ? 'Loading...' : 'No records found'}
                </td>
              </tr>
            ) : (
              result.data.map((row) => (
                <tr key={row._id} className="border-b border-gray-200 hover:bg-gray-50 transition">
                  <td className="px-6 py-5">
                    <input
                      type="checkbox"
                      aria-label={`Select ${row.name}`}
                      checked={selected.includes(row._id)}
                      onChange={() => toggleRow(row._id)}
                      className="w-[18px] h-[18px] align-middle cursor-pointer accent-[#0A5C60]"
                    />
                  </td>
                  <td className="px-3 py-5 font-bold text-[#151C26]">{row.name}</td>
                  <td className="px-3 py-5 text-[#151C26]">{row.description || '-'}</td>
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

      {menu &&
        createPortal(
          <>
            <style>{CSS}</style>
            <div className="pt-backdrop" onClick={() => setMenu(null)} onWheel={() => setMenu(null)} />
            <div ref={actionMenuRef} className="pt-menu" style={{ top: menu.top, left: menu.left }}>
              <button onClick={() => { setView(menu.row); setMenu(null); }}>View Details</button>
              <button onClick={() => { openForm(menu.row); setMenu(null); }}>Edit</button>
              <button className="danger" onClick={() => { remove(menu.row); setMenu(null); }}>Delete</button>
            </div>
          </>,
          document.body
        )}

      {view && (
        <Modal title="Process Type Details" onClose={() => setView(null)}>
          <div className="space-y-3 text-sm">
            {[
              ['Process Name', view.name],
              ['Description', view.description],
              ['Status', view.status],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-6 border-b pb-2">
                <span className="text-gray-500">{k}:</span>
                <span className="font-medium text-right break-all">{v || '-'}</span>
              </div>
            ))}
          </div>
          <div className="flex justify-end mt-6">
            <button onClick={() => setView(null)} className={`${primaryBtn} px-5 py-2.5`}>Close</button>
          </div>
        </Modal>
      )}

      {form && (
        <Modal title={form._id ? 'Edit Process Type' : 'Add New Process Type'} onClose={() => setForm(null)}>
          <form onSubmit={save}>
            <div className="grid grid-cols-1 gap-4">
              <label className="block text-sm font-medium text-gray-700">
                <span className="block mb-1">Process Name *</span>
                <input
                  type="text"
                  required
                  autoFocus
                  value={form.name}
                  onChange={(e) => change('name', e.target.value)}
                  placeholder="e.g., Plating"
                  className={inputClass}
                />
              </label>

              <label className="block text-sm font-medium text-gray-700">
                <span className="block mb-1">Description</span>
                <textarea
                  rows="3"
                  value={form.description}
                  onChange={(e) => change('description', e.target.value)}
                  className={inputClass}
                />
              </label>

              <label className="block text-sm font-medium text-gray-700">
                <span className="block mb-1">Status *</span>
                <select
                  value={form.status}
                  onChange={(e) => change('status', e.target.value)}
                  className={inputClass}
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </label>
            </div>

            {formError && <p className="pt-error mt-4" role="alert">{formError}</p>}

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