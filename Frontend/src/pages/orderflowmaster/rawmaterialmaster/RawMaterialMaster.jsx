// Frontend/src/pages/orderflowmaster/rawmaterialmaster/RawMaterialMaster.jsx
import React, { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import axios from 'axios';
import BASE_URL from '../../../config/Config';

const FONT = { fontFamily: 'Roboto, Helvetica, Arial, sans-serif' };
const primaryBtn = 'bg-[#063C3F] text-white rounded-lg text-sm font-semibold hover:bg-[#0A5C60] disabled:opacity-50';
const plainBtn = 'px-5 py-2.5 text-sm bg-white border border-gray-300 rounded-lg text-gray-600 hover:bg-gray-50';
const badge = (s) => <span className={`px-3 py-1 rounded-full text-xs font-medium ${s === 'Active' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>{s}</span>;
const authConfig = () => ({ headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } });

const Modal = ({ title, onClose, children }) =>
  createPortal(
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center" style={{ ...FONT, zIndex: 9999, padding: '88px 16px 16px' }}>
      <div role="dialog" aria-modal="true" aria-label={title} className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-full flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <h2 className="text-xl font-bold text-[#151C26]">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="text-2xl text-gray-400 hover:text-gray-600">×</button>
        </div>
        <div className="p-6 overflow-y-auto min-h-0">{children}</div>
      </div>
    </div>,
    document.body
  );

// ⋮ menu. It is drawn in body so that the table does not cut it off
function ActionMenu({ onView, onEdit, onDelete }) {
  const [pos, setPos] = useState(null);
  const open = (e) => {
    const box = e.currentTarget.getBoundingClientRect();
    const top = box.bottom + 130 > window.innerHeight ? box.top - 130 : box.bottom + 4;
    setPos({ top, left: box.right - 160 });
  };
  const item = (label, action, color = 'text-gray-700') => (
    <button type="button" onClick={() => { setPos(null); action(); }} className={`w-full text-left px-4 py-2.5 text-sm hover:bg-gray-50 ${color}`}>{label}</button>
  );
  return (
    <>
      <button type="button" onClick={open} aria-label="Actions" className="px-3 text-xl font-bold text-gray-600 rounded-md hover:bg-gray-100">⋮</button>
      {pos && createPortal(
        <div style={FONT}>
          <div className="fixed inset-0" style={{ zIndex: 9000 }} onClick={() => setPos(null)} onWheel={() => setPos(null)} />
          <div className="fixed w-40 bg-white rounded-lg shadow-lg border border-gray-200 py-1" style={{ ...pos, zIndex: 9001 }}>
            {item('View Details', onView)}
            {item('Edit', onEdit)}
            {item('Delete', onDelete, 'text-red-600')}
          </div>
        </div>,
        document.body
      )}
    </>
  );
}

// fields: [{ key, label, wide }]
function ViewDetails({ title, heading, fields, row, onClose }) {
  return (
    <Modal title={title} onClose={onClose}>
      <div className="-m-6 p-6 bg-[#F8FFFC] space-y-4">
        <section className="bg-white border border-gray-200 rounded-xl shadow-sm p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h3 className="text-base font-bold text-[#063C3F]">{heading}</h3>
            {row.status && badge(row.status)}
          </div>
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
            {fields.filter((f) => f.key !== 'status').map((f) => (
              <div key={f.key} className={`min-w-0 ${f.wide ? 'sm:col-span-2' : ''}`}>
                <dt className="text-xs font-bold text-gray-500">{f.label}</dt>
                <dd className="mt-1.5 break-words text-[#151C26]">{row[f.key] || row[f.key] === 0 ? row[f.key] : '-'}</dd>
              </div>
            ))}
          </dl>
        </section>
        <div className="flex justify-end">
          <button type="button" onClick={onClose} className={plainBtn}>Close</button>
        </div>
      </div>
    </Modal>
  );
}

const ROOT = `${BASE_URL}/api/order-flow`;
const API = `${ROOT}/raw-material`;
const EMPTY = { code: '', name: '', category: '', uom: '', openingStock: '', description: '', status: 'Active', stockTracking: true };
const FIELDS = [
  { key: 'code', label: 'Code' },
  { key: 'name', label: 'Name' },
  { key: 'category', label: 'Category' },
  { key: 'uom', label: 'Unit of Measure' },
  { key: 'openingStock', label: 'Opening Stock' },
  { key: 'stockTracking', label: 'Stock Tracking' },
  { key: 'description', label: 'Description', wide: true }
];
const control = 'w-full h-[42px] border rounded-lg px-3 text-sm bg-white focus:outline-none focus:border-[#0A5C60]';
const check = 'w-[18px] h-[18px] align-middle cursor-pointer accent-[#0A5C60]';

const validate = (d) => {
  const e = {};
  if (!d.code) e.code = 'Code is required';
  if (d.name.length < 2) e.name = 'Enter at least 2 characters';
  if (d.category.length < 2) e.category = 'Enter at least 2 characters';
  if (!d.uom) e.uom = 'Select a unit of measure';
  if (!/^(\d+(\.\d{1,3})?)?$/.test(String(d.openingStock))) e.openingStock = 'Enter 0 or more, with at most 3 decimals';
  if (d.description.length > 250) e.description = 'Use at most 250 characters';
  return e;
};

// Label, input and error with the same spacing on every field
const Field = ({ label, error, wide, children }) => (
  <label className={`block text-sm font-medium text-gray-700 ${wide ? 'sm:col-span-2' : ''}`}>
    <span className="block mb-1.5">{label}</span>
    {children}
    {error && <span className="block mt-1 text-xs font-normal text-red-600">{error}</span>}
  </label>
);

export default function RawMaterialMaster() {
  const [query, setQuery] = useState({ search: '', status: '', page: 1, limit: 5 });
  const [result, setResult] = useState({ data: [], total: 0, totalPages: 1 });
  const [uoms, setUoms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);
  const [view, setView] = useState(null);
  const [selected, setSelected] = useState([]);
  const [search, setSearch] = useState('');
  const [deleteRow, setDeleteRow] = useState(null);
  const [deleteError, setDeleteError] = useState('');
  const [deleting, setDeleting] = useState(false);

  // Search only after typing stops
  useEffect(() => {
    const t = setTimeout(() => {
      setQuery((q) => (q.search === search.trim() ? q : { ...q, search: search.trim(), page: 1 }));
    }, 400);
    return () => clearTimeout(t);
  }, [search]);

  // Server-side pagination, search and status filter
  const load = useCallback(async (signal) => {
    setLoading(true);
    setError('');
    try {
      const res = await axios.get(API, { ...authConfig(), params: query, signal });
      const { total, totalPages } = res.data.pagination;
      if (query.page > totalPages) return setQuery((q) => ({ ...q, page: totalPages }));
      setResult({ data: res.data.data, total, totalPages });
      setSelected([]);
    } catch (err) {
      if (axios.isCancel(err)) return;
      setError(err.response?.data?.message || 'Error loading raw materials');
    }
    setLoading(false);
  }, [query]);

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load]);

  const openForm = async (row) => {
    setErrors({});
    setSaveError('');
    setForm({ ...EMPTY, ...row });
    try {
      const res = await axios.get(`${ROOT}/uom`, { ...authConfig(), params: { limit: 500, status: 'Active' } });
      setUoms([...new Set(res.data.data.map((u) => u.name).filter(Boolean))]);
    } catch (err) {
      setSaveError(err.response?.data?.message || 'Could not load units');
    }
  };

  const change = (key, value) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const save = async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(Object.keys(EMPTY).map((k) => [k, typeof form[k] === 'string' ? form[k].trim() : form[k]]));
    const found = validate(data);
    setErrors(found);
    setSaveError('');
    if (Object.keys(found).length) return;
    data.openingStock = Number(data.openingStock || 0);
    setSaving(true);
    try {
      if (form._id) await axios.put(`${API}/${form._id}`, data, authConfig());
      else await axios.post(API, data, authConfig());
      setForm(null);
      load();
    } catch (err) {
      setSaveError(err.response?.data?.message?.replace(/^.*?[Vv]alidation failed: /, '') || 'Error saving record');
    }
    setSaving(false);
  };

  const askDelete = (row) => {
    setDeleteError('');
    setDeleteRow(row);
  };

  const remove = async () => {
    setDeleting(true);
    try {
      await axios.delete(`${API}/${deleteRow._id}`, authConfig());
      setDeleteRow(null);
      load();
    } catch (err) {
      setDeleteError(err.response?.data?.message || 'Error deleting record');
    }
    setDeleting(false);
  };

  const { page, limit } = query;
  const filter = (key, value) => setQuery((q) => ({ ...q, [key]: value, page: 1 }));
  const allSelected = result.data.length > 0 && selected.length === result.data.length;
  const options = form?.uom && !uoms.includes(form.uom) ? [...uoms, form.uom] : uoms;
  const input = (key, props) => (
    <input {...props} value={form[key]} onChange={(e) => change(key, e.target.value)}
      className={`${control} ${errors[key] ? 'border-red-500' : 'border-gray-300'}`} />
  );

  return (
    <div className="p-6 bg-[#F8FFFC] min-h-screen" style={FONT}>
      <h1 className="text-2xl font-bold text-[#151C26]">Raw Material Master</h1>
      <p className="text-sm text-gray-600 mt-1 mb-6">Manage raw material code, name, unit, category, stock tracking and status.</p>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6 flex flex-wrap items-center gap-4">
        <div className="relative flex-1 min-w-[240px] max-w-xl">
          <input aria-label="Search" placeholder="Search by code, name, category..." value={search}
            onChange={(e) => setSearch(e.target.value)} className={`${control} border-gray-300 !pl-11`} />
          <svg className="w-5 h-5 text-gray-400 absolute left-4 top-[11px]" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>
        <select aria-label="Filter by status" value={query.status} onChange={(e) => filter('status', e.target.value)} className={`${control} border-gray-300 !w-40`}>
          <option value="">All Status</option>
          <option>Active</option>
          <option>Inactive</option>
        </select>
        <button type="button" onClick={() => openForm()} className={`${primaryBtn} ml-auto px-6 h-[42px]`}>+ Add Raw Material</button>
      </div>

      {error && <p role="alert" className="mb-4 p-3 rounded-lg bg-red-50 text-red-800 text-sm">{error}</p>}

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-x-auto">
        <table className="w-full text-sm text-left" style={{ minWidth: 800 }}>
          <thead>
            <tr className="bg-[#063C3F] text-white">
              <th className="px-6 py-5 w-16">
                <input type="checkbox" aria-label="Select all" className={check} checked={allSelected}
                  ref={(el) => { if (el) el.indeterminate = selected.length > 0 && !allSelected; }}
                  onChange={() => setSelected(allSelected ? [] : result.data.map((r) => r._id))} />
              </th>
              {['Code', 'Name', 'Category', 'UOM', 'Opening Stock', 'Stock Tracking', 'Status'].map((h) => <th key={h} className="px-3 py-5">{h}</th>)}
              <th className="px-6 py-5 text-center">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading || !result.data.length ? (
              <tr><td colSpan={9} className="p-10 text-center text-gray-400">{loading ? 'Loading...' : 'No records found'}</td></tr>
            ) : result.data.map((row) => (
              <tr key={row._id} className="border-b border-gray-200 hover:bg-gray-50">
                <td className="px-6 py-5">
                  <input type="checkbox" aria-label={`Select ${row.name}`} className={check} checked={selected.includes(row._id)}
                    onChange={() => setSelected((s) => (s.includes(row._id) ? s.filter((x) => x !== row._id) : [...s, row._id]))} />
                </td>
                <td className="px-3 py-5 font-bold text-[#151C26]">{row.code}</td>
                <td className="px-3 py-5 break-words">{row.name}</td>
                <td className="px-3 py-5">{row.category || '-'}</td>
                <td className="px-3 py-5">{row.uom || '-'}</td>
                <td className="px-3 py-5">{row.openingStock ?? 0}</td>
                <td className="px-3 py-5">{row.stockTracking ? 'Yes' : 'No'}</td>
                <td className="px-3 py-5">{badge(row.status)}</td>
                <td className="px-6 py-5 text-center">
                  <ActionMenu onView={() => setView(row)} onEdit={() => openForm(row)} onDelete={() => askDelete(row)} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-3 text-xs text-gray-500">
          <span>Total: {result.total} record(s){selected.length > 0 && ` | ${selected.length} selected`}</span>
          <div className="flex items-center gap-3">
            <label>Rows per page:{' '}
              <select value={limit} onChange={(e) => filter('limit', Number(e.target.value))} className="border border-gray-200 rounded px-2 py-1">
                {[5, 10, 25, 50].map((n) => <option key={n}>{n}</option>)}
              </select>
            </label>
            <span>{result.total ? (page - 1) * limit + 1 : 0}–{Math.min(page * limit, result.total)} of {result.total}</span>
            <button aria-label="Previous page" disabled={loading || page <= 1} onClick={() => setQuery((q) => ({ ...q, page: page - 1 }))} className="px-2 text-lg disabled:opacity-40">‹</button>
            <button aria-label="Next page" disabled={loading || page >= result.totalPages} onClick={() => setQuery((q) => ({ ...q, page: page + 1 }))} className="px-2 text-lg disabled:opacity-40">›</button>
          </div>
        </div>
      </div>

      {view && (
        <ViewDetails title="Raw Material Details" heading="Basic Information" fields={FIELDS}
          row={{ ...view, openingStock: view.openingStock ?? 0, stockTracking: view.stockTracking ? 'Yes' : 'No' }} onClose={() => setView(null)} />
      )}

      {form && (
        <Modal title={form._id ? 'Edit Raw Material' : 'Add New Raw Material'} onClose={() => setForm(null)}>
          <form onSubmit={save} noValidate>
            {saveError && <p role="alert" className="mb-4 p-3 rounded-lg bg-red-50 text-red-800 text-sm">{saveError}</p>}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Code *" error={errors.code}>{input('code', { placeholder: 'e.g., RM-001', maxLength: 12, autoFocus: true })}</Field>
              <Field label="Name *" error={errors.name}>{input('name', { placeholder: 'e.g., MS Rod', maxLength: 100 })}</Field>
              <Field label="Category *" error={errors.category}>{input('category', { placeholder: 'e.g., Steel', maxLength: 50 })}</Field>
              <Field label="Unit of Measure *" error={errors.uom}>
                <select value={form.uom} onChange={(e) => change('uom', e.target.value)} className={`${control} ${errors.uom ? 'border-red-500' : 'border-gray-300'}`}>
                  <option value="">Select UOM</option>
                  {options.map((u) => <option key={u}>{u}</option>)}
                </select>
              </Field>
              <Field label="Opening Stock" error={errors.openingStock}>{input('openingStock', { type: 'number', min: 0, step: 'any', placeholder: '0' })}</Field>
              <Field label="Description" error={errors.description} wide>
                <textarea rows="3" maxLength={250} value={form.description} onChange={(e) => change('description', e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#0A5C60]" />
              </Field>
              <Field label="Status *">
                <select value={form.status} onChange={(e) => change('status', e.target.value)} className={`${control} border-gray-300`}>
                  <option>Active</option>
                  <option>Inactive</option>
                </select>
              </Field>
              <label className="flex items-center gap-3 h-[42px] self-end text-sm font-medium text-gray-700">
                <input type="checkbox" className={check} checked={form.stockTracking} onChange={(e) => change('stockTracking', e.target.checked)} />
                Track stock for this material
              </label>
            </div>
            <div className="flex justify-end gap-3 pt-5">
              <button type="button" onClick={() => setForm(null)} className={plainBtn}>Cancel</button>
              <button type="submit" disabled={saving} className={`${primaryBtn} px-5 py-2.5`}>{saving ? 'Saving...' : form._id ? 'Update' : 'Save'}</button>
            </div>
          </form>
        </Modal>
      )}

      {deleteRow && (
        <Modal title="Delete Raw Material" onClose={() => setDeleteRow(null)}>
          {deleteError && <p role="alert" className="mb-4 p-3 rounded-lg bg-red-50 text-red-800 text-sm">{deleteError}</p>}
          <p className="text-sm text-gray-700">
            Are you sure you want to delete <b>{deleteRow.name}</b> ({deleteRow.code})? This cannot be undone.
          </p>
          <div className="flex justify-end gap-3 pt-6">
            <button type="button" onClick={() => setDeleteRow(null)} className={plainBtn}>Cancel</button>
            <button type="button" onClick={remove} disabled={deleting} className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-red-600 text-white hover:bg-red-700 disabled:opacity-50">
              {deleting ? 'Deleting...' : 'Delete'}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}





// // Frontend/src/pages/orderflowmaster/rawmaterialmaster/RawMaterialMaster.jsx
// import React, { useState, useEffect, useCallback } from 'react';
// import { createPortal } from 'react-dom';
// import axios from 'axios';
// import BASE_URL from '../../../config/Config';

// const FONT = { fontFamily: 'Roboto, Helvetica, Arial, sans-serif' };
// const primaryBtn = 'bg-[#063C3F] text-white rounded-lg text-sm font-semibold hover:bg-[#0A5C60] disabled:opacity-50';
// const plainBtn = 'px-5 py-2.5 text-sm bg-white border border-gray-300 rounded-lg text-gray-600 hover:bg-gray-50';
// const badge = (s) => <span className={`px-3 py-1 rounded-full text-xs font-medium ${s === 'Active' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>{s}</span>;
// const authConfig = () => ({ headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } });

// const Modal = ({ title, onClose, children }) =>
//   createPortal(
//     <div className="fixed inset-0 bg-black/50 flex items-center justify-center" style={{ ...FONT, zIndex: 9999, padding: '88px 16px 16px' }}>
//       <div role="dialog" aria-modal="true" aria-label={title} className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-full flex flex-col overflow-hidden">
//         <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
//           <h2 className="text-xl font-bold text-[#151C26]">{title}</h2>
//           <button type="button" onClick={onClose} aria-label="Close" className="text-2xl text-gray-400 hover:text-gray-600">×</button>
//         </div>
//         <div className="p-6 overflow-y-auto min-h-0">{children}</div>
//       </div>
//     </div>,
//     document.body
//   );

// // ⋮ menu. It is drawn in body so that the table does not cut it off
// function ActionMenu({ onView, onEdit, onDelete }) {
//   const [pos, setPos] = useState(null);
//   const open = (e) => {
//     const box = e.currentTarget.getBoundingClientRect();
//     const top = box.bottom + 130 > window.innerHeight ? box.top - 130 : box.bottom + 4;
//     setPos({ top, left: box.right - 160 });
//   };
//   const item = (label, action, color = 'text-gray-700') => (
//     <button type="button" onClick={() => { setPos(null); action(); }} className={`w-full text-left px-4 py-2.5 text-sm hover:bg-gray-50 ${color}`}>{label}</button>
//   );
//   return (
//     <>
//       <button type="button" onClick={open} aria-label="Actions" className="px-3 text-xl font-bold text-gray-600 rounded-md hover:bg-gray-100">⋮</button>
//       {pos && createPortal(
//         <div style={FONT}>
//           <div className="fixed inset-0" style={{ zIndex: 9000 }} onClick={() => setPos(null)} onWheel={() => setPos(null)} />
//           <div className="fixed w-40 bg-white rounded-lg shadow-lg border border-gray-200 py-1" style={{ ...pos, zIndex: 9001 }}>
//             {item('View Details', onView)}
//             {item('Edit', onEdit)}
//             {item('Delete', onDelete, 'text-red-600')}
//           </div>
//         </div>,
//         document.body
//       )}
//     </>
//   );
// }

// // fields: [{ key, label, wide }]
// function ViewDetails({ title, heading, fields, row, onClose }) {
//   return (
//     <Modal title={title} onClose={onClose}>
//       <div className="-m-6 p-6 bg-[#F8FFFC] space-y-4">
//         <section className="bg-white border border-gray-200 rounded-xl shadow-sm p-5">
//           <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
//             <h3 className="text-base font-bold text-[#063C3F]">{heading}</h3>
//             {row.status && badge(row.status)}
//           </div>
//           <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
//             {fields.filter((f) => f.key !== 'status').map((f) => (
//               <div key={f.key} className={`min-w-0 ${f.wide ? 'sm:col-span-2' : ''}`}>
//                 <dt className="text-xs font-bold text-gray-500">{f.label}</dt>
//                 <dd className="mt-1.5 break-words text-[#151C26]">{row[f.key] || row[f.key] === 0 ? row[f.key] : '-'}</dd>
//               </div>
//             ))}
//           </dl>
//         </section>
//         <div className="flex justify-end">
//           <button type="button" onClick={onClose} className={plainBtn}>Close</button>
//         </div>
//       </div>
//     </Modal>
//   );
// }

// const ROOT = `${BASE_URL}/api/order-flow`;
// const API = `${ROOT}/raw-material`;
// const EMPTY = { code: '', name: '', category: '', uom: '', description: '', status: 'Active', stockTracking: true };
// const FIELDS = [
//   { key: 'code', label: 'Code' },
//   { key: 'name', label: 'Name' },
//   { key: 'category', label: 'Category' },
//   { key: 'uom', label: 'Unit of Measure' },
//   { key: 'stockTracking', label: 'Stock Tracking' },
//   { key: 'description', label: 'Description', wide: true }
// ];
// const control = 'w-full h-[42px] border rounded-lg px-3 text-sm bg-white focus:outline-none focus:border-[#0A5C60]';
// const check = 'w-[18px] h-[18px] align-middle cursor-pointer accent-[#0A5C60]';

// const validate = (d) => {
//   const e = {};
//   if (!d.code) e.code = 'Code is required';
//   if (d.name.length < 2) e.name = 'Enter at least 2 characters';
//   if (d.category.length < 2) e.category = 'Enter at least 2 characters';
//   if (!d.uom) e.uom = 'Select a unit of measure';
//   if (d.description.length > 250) e.description = 'Use at most 250 characters';
//   return e;
// };

// // Label, input and error with the same spacing on every field
// const Field = ({ label, error, wide, children }) => (
//   <label className={`block text-sm font-medium text-gray-700 ${wide ? 'sm:col-span-2' : ''}`}>
//     <span className="block mb-1.5">{label}</span>
//     {children}
//     {error && <span className="block mt-1 text-xs font-normal text-red-600">{error}</span>}
//   </label>
// );

// export default function RawMaterialMaster() {
//   const [query, setQuery] = useState({ search: '', status: '', page: 1, limit: 5 });
//   const [result, setResult] = useState({ data: [], total: 0, totalPages: 1 });
//   const [uoms, setUoms] = useState([]);
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState('');
//   const [form, setForm] = useState(null);
//   const [errors, setErrors] = useState({});
//   const [saveError, setSaveError] = useState('');
//   const [saving, setSaving] = useState(false);
//   const [view, setView] = useState(null);
//   const [selected, setSelected] = useState([]);
//   const [search, setSearch] = useState('');
//   const [deleteRow, setDeleteRow] = useState(null);
//   const [deleteError, setDeleteError] = useState('');
//   const [deleting, setDeleting] = useState(false);

//   // Search only after typing stops
//   useEffect(() => {
//     const t = setTimeout(() => {
//       setQuery((q) => (q.search === search.trim() ? q : { ...q, search: search.trim(), page: 1 }));
//     }, 400);
//     return () => clearTimeout(t);
//   }, [search]);

//   // Server-side pagination, search and status filter
//   const load = useCallback(async (signal) => {
//     setLoading(true);
//     setError('');
//     try {
//       const res = await axios.get(API, { ...authConfig(), params: query, signal });
//       const { total, totalPages } = res.data.pagination;
//       if (query.page > totalPages) return setQuery((q) => ({ ...q, page: totalPages }));
//       setResult({ data: res.data.data, total, totalPages });
//       setSelected([]);
//     } catch (err) {
//       if (axios.isCancel(err)) return;
//       setError(err.response?.data?.message || 'Error loading raw materials');
//     }
//     setLoading(false);
//   }, [query]);

//   useEffect(() => {
//     const controller = new AbortController();
//     load(controller.signal);
//     return () => controller.abort();
//   }, [load]);

//   const openForm = async (row) => {
//     setErrors({});
//     setSaveError('');
//     setForm({ ...EMPTY, ...row });
//     try {
//       const res = await axios.get(`${ROOT}/uom`, { ...authConfig(), params: { limit: 500, status: 'Active' } });
//       setUoms([...new Set(res.data.data.map((u) => u.name).filter(Boolean))]);
//     } catch (err) {
//       setSaveError(err.response?.data?.message || 'Could not load units');
//     }
//   };

//   const change = (key, value) => {
//     setForm((f) => ({ ...f, [key]: value }));
//     setErrors((e) => ({ ...e, [key]: undefined }));
//   };

//   const save = async (e) => {
//     e.preventDefault();
//     const data = Object.fromEntries(Object.keys(EMPTY).map((k) => [k, typeof form[k] === 'string' ? form[k].trim() : form[k]]));
//     const found = validate(data);
//     setErrors(found);
//     setSaveError('');
//     if (Object.keys(found).length) return;
//     setSaving(true);
//     try {
//       if (form._id) await axios.put(`${API}/${form._id}`, data, authConfig());
//       else await axios.post(API, data, authConfig());
//       setForm(null);
//       load();
//     } catch (err) {
//       setSaveError(err.response?.data?.message?.replace(/^.*?[Vv]alidation failed: /, '') || 'Error saving record');
//     }
//     setSaving(false);
//   };

//   const askDelete = (row) => {
//     setDeleteError('');
//     setDeleteRow(row);
//   };

//   const remove = async () => {
//     setDeleting(true);
//     try {
//       await axios.delete(`${API}/${deleteRow._id}`, authConfig());
//       setDeleteRow(null);
//       load();
//     } catch (err) {
//       setDeleteError(err.response?.data?.message || 'Error deleting record');
//     }
//     setDeleting(false);
//   };

//   const { page, limit } = query;
//   const filter = (key, value) => setQuery((q) => ({ ...q, [key]: value, page: 1 }));
//   const allSelected = result.data.length > 0 && selected.length === result.data.length;
//   const options = form?.uom && !uoms.includes(form.uom) ? [...uoms, form.uom] : uoms;
//   const input = (key, props) => (
//     <input {...props} value={form[key]} onChange={(e) => change(key, e.target.value)}
//       className={`${control} ${errors[key] ? 'border-red-500' : 'border-gray-300'}`} />
//   );

//   return (
//     <div className="p-6 bg-[#F8FFFC] min-h-screen" style={FONT}>
//       <h1 className="text-2xl font-bold text-[#151C26]">Raw Material Master</h1>
//       <p className="text-sm text-gray-600 mt-1 mb-6">Manage raw material code, name, unit, category, stock tracking and status.</p>

//       <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6 flex flex-wrap items-center gap-4">
//         <div className="relative flex-1 min-w-[240px] max-w-xl">
//           <input aria-label="Search" placeholder="Search by code, name, category..." value={search}
//             onChange={(e) => setSearch(e.target.value)} className={`${control} border-gray-300 !pl-11`} />
//           <svg className="w-5 h-5 text-gray-400 absolute left-4 top-[11px]" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
//             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
//           </svg>
//         </div>
//         <select aria-label="Filter by status" value={query.status} onChange={(e) => filter('status', e.target.value)} className={`${control} border-gray-300 !w-40`}>
//           <option value="">All Status</option>
//           <option>Active</option>
//           <option>Inactive</option>
//         </select>
//         <button type="button" onClick={() => openForm()} className={`${primaryBtn} ml-auto px-6 h-[42px]`}>+ Add Raw Material</button>
//       </div>

//       {error && <p role="alert" className="mb-4 p-3 rounded-lg bg-red-50 text-red-800 text-sm">{error}</p>}

//       <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-x-auto">
//         <table className="w-full text-sm text-left" style={{ minWidth: 800 }}>
//           <thead>
//             <tr className="bg-[#063C3F] text-white">
//               <th className="px-6 py-5 w-16">
//                 <input type="checkbox" aria-label="Select all" className={check} checked={allSelected}
//                   ref={(el) => { if (el) el.indeterminate = selected.length > 0 && !allSelected; }}
//                   onChange={() => setSelected(allSelected ? [] : result.data.map((r) => r._id))} />
//               </th>
//               {['Code', 'Name', 'Category', 'UOM', 'Stock Tracking', 'Status'].map((h) => <th key={h} className="px-3 py-5">{h}</th>)}
//               <th className="px-6 py-5 text-center">Actions</th>
//             </tr>
//           </thead>
//           <tbody>
//             {loading || !result.data.length ? (
//               <tr><td colSpan={8} className="p-10 text-center text-gray-400">{loading ? 'Loading...' : 'No records found'}</td></tr>
//             ) : result.data.map((row) => (
//               <tr key={row._id} className="border-b border-gray-200 hover:bg-gray-50">
//                 <td className="px-6 py-5">
//                   <input type="checkbox" aria-label={`Select ${row.name}`} className={check} checked={selected.includes(row._id)}
//                     onChange={() => setSelected((s) => (s.includes(row._id) ? s.filter((x) => x !== row._id) : [...s, row._id]))} />
//                 </td>
//                 <td className="px-3 py-5 font-bold text-[#151C26]">{row.code}</td>
//                 <td className="px-3 py-5 break-words">{row.name}</td>
//                 <td className="px-3 py-5">{row.category || '-'}</td>
//                 <td className="px-3 py-5">{row.uom || '-'}</td>
//                 <td className="px-3 py-5">{row.stockTracking ? 'Yes' : 'No'}</td>
//                 <td className="px-3 py-5">{badge(row.status)}</td>
//                 <td className="px-6 py-5 text-center">
//                   <ActionMenu onView={() => setView(row)} onEdit={() => openForm(row)} onDelete={() => askDelete(row)} />
//                 </td>
//               </tr>
//             ))}
//           </tbody>
//         </table>
//         <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-3 text-xs text-gray-500">
//           <span>Total: {result.total} record(s){selected.length > 0 && ` | ${selected.length} selected`}</span>
//           <div className="flex items-center gap-3">
//             <label>Rows per page:{' '}
//               <select value={limit} onChange={(e) => filter('limit', Number(e.target.value))} className="border border-gray-200 rounded px-2 py-1">
//                 {[5, 10, 25, 50].map((n) => <option key={n}>{n}</option>)}
//               </select>
//             </label>
//             <span>{result.total ? (page - 1) * limit + 1 : 0}–{Math.min(page * limit, result.total)} of {result.total}</span>
//             <button aria-label="Previous page" disabled={loading || page <= 1} onClick={() => setQuery((q) => ({ ...q, page: page - 1 }))} className="px-2 text-lg disabled:opacity-40">‹</button>
//             <button aria-label="Next page" disabled={loading || page >= result.totalPages} onClick={() => setQuery((q) => ({ ...q, page: page + 1 }))} className="px-2 text-lg disabled:opacity-40">›</button>
//           </div>
//         </div>
//       </div>

//       {view && (
//         <ViewDetails title="Raw Material Details" heading="Basic Information" fields={FIELDS}
//           row={{ ...view, stockTracking: view.stockTracking ? 'Yes' : 'No' }} onClose={() => setView(null)} />
//       )}

//       {form && (
//         <Modal title={form._id ? 'Edit Raw Material' : 'Add New Raw Material'} onClose={() => setForm(null)}>
//           <form onSubmit={save} noValidate>
//             {saveError && <p role="alert" className="mb-4 p-3 rounded-lg bg-red-50 text-red-800 text-sm">{saveError}</p>}
//             <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
//               <Field label="Code *" error={errors.code}>{input('code', { placeholder: 'e.g., RM-001', maxLength: 12, autoFocus: true })}</Field>
//               <Field label="Name *" error={errors.name}>{input('name', { placeholder: 'e.g., MS Rod', maxLength: 100 })}</Field>
//               <Field label="Category *" error={errors.category}>{input('category', { placeholder: 'e.g., Steel', maxLength: 50 })}</Field>
//               <Field label="Unit of Measure *" error={errors.uom}>
//                 <select value={form.uom} onChange={(e) => change('uom', e.target.value)} className={`${control} ${errors.uom ? 'border-red-500' : 'border-gray-300'}`}>
//                   <option value="">Select UOM</option>
//                   {options.map((u) => <option key={u}>{u}</option>)}
//                 </select>
//               </Field>
//               <Field label="Description" error={errors.description} wide>
//                 <textarea rows="3" maxLength={250} value={form.description} onChange={(e) => change('description', e.target.value)}
//                   className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#0A5C60]" />
//               </Field>
//               <Field label="Status *">
//                 <select value={form.status} onChange={(e) => change('status', e.target.value)} className={`${control} border-gray-300`}>
//                   <option>Active</option>
//                   <option>Inactive</option>
//                 </select>
//               </Field>
//               <label className="flex items-center gap-3 h-[42px] self-end text-sm font-medium text-gray-700">
//                 <input type="checkbox" className={check} checked={form.stockTracking} onChange={(e) => change('stockTracking', e.target.checked)} />
//                 Track stock for this material
//               </label>
//             </div>
//             <div className="flex justify-end gap-3 pt-5">
//               <button type="button" onClick={() => setForm(null)} className={plainBtn}>Cancel</button>
//               <button type="submit" disabled={saving} className={`${primaryBtn} px-5 py-2.5`}>{saving ? 'Saving...' : form._id ? 'Update' : 'Save'}</button>
//             </div>
//           </form>
//         </Modal>
//       )}

//       {deleteRow && (
//         <Modal title="Delete Raw Material" onClose={() => setDeleteRow(null)}>
//           {deleteError && <p role="alert" className="mb-4 p-3 rounded-lg bg-red-50 text-red-800 text-sm">{deleteError}</p>}
//           <p className="text-sm text-gray-700">
//             Are you sure you want to delete <b>{deleteRow.name}</b> ({deleteRow.code})? This cannot be undone.
//           </p>
//           <div className="flex justify-end gap-3 pt-6">
//             <button type="button" onClick={() => setDeleteRow(null)} className={plainBtn}>Cancel</button>
//             <button type="button" onClick={remove} disabled={deleting} className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-red-600 text-white hover:bg-red-700 disabled:opacity-50">
//               {deleting ? 'Deleting...' : 'Delete'}
//             </button>
//           </div>
//         </Modal>
//       )}
//     </div>
//   );
// }




