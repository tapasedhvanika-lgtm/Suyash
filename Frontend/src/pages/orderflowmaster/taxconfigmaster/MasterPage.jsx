import React, { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import axios from 'axios';
import BASE_URL from '../../../config/Config';

export const FONT = { fontFamily: 'Roboto, Helvetica, Arial, sans-serif' };
const inputClass = 'w-full border rounded-lg px-3 py-2.5 text-sm bg-white focus:outline-none focus:border-[#0A5C60]';
export const primaryBtn = 'bg-[#063C3F] text-white rounded-lg text-sm font-semibold hover:bg-[#0A5C60] disabled:opacity-50';
export const plainBtn = 'px-5 py-2.5 text-sm bg-white border border-gray-300 rounded-lg text-gray-600 hover:bg-gray-50';
export const badge = (s) => <span className={`px-3 py-1 rounded-full text-xs font-medium ${s === 'Active' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>{s}</span>;
export const authConfig = () => ({ headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } });

export const Modal = ({ title, onClose, children }) =>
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
export function ActionMenu({ onView, onEdit, onDelete }) {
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
export function ViewDetails({ title, heading, fields, row, onClose }) {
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

// fields: [{ key, label, type, options, placeholder }]; status is added here
// pass url (full address) or path (e.g. 'tax-config')
export default function MasterPage({ title, subtitle, name, url: fullUrl, path, fields, validate, searchHint }) {
  const url = fullUrl || `${BASE_URL}/api/order-flow/${path}`;
  const all = [...fields, { key: 'status', label: 'Status', options: ['Active', 'Inactive'] }];
  const empty = Object.fromEntries(all.map((f) => [f.key, f.key === 'status' ? 'Active' : '']));
  const [query, setQuery] = useState({ search: '', page: 1, limit: 5 });
  const [result, setResult] = useState({ data: [], total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState('');
  const [form, setForm] = useState(null);
  const [view, setView] = useState(null);
  const [errors, setErrors] = useState({});
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleteRow, setDeleteRow] = useState(null);
  const [deleteError, setDeleteError] = useState('');
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async (signal) => {
    setLoading(true);
    setListError('');
    try {
      const res = await axios.get(url, { ...authConfig(), params: query, signal });
      const { total, totalPages } = res.data.pagination;
      if (query.page > totalPages) return setQuery((q) => ({ ...q, page: totalPages }));
      setResult({ data: res.data.data, total, totalPages });
    } catch (err) {
      if (axios.isCancel(err)) return;
      setListError(err.response?.data?.message || 'Error loading records');
    }
    setLoading(false);
  }, [url, query]);

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load]);

  const openForm = (row) => {
    setErrors({});
    setSaveError('');
    setForm(row ? { _id: row._id, ...Object.fromEntries(all.map((f) => [f.key, String(row[f.key] ?? '')])) } : empty);
  };

  const submit = async (e) => {
    e.preventDefault();
    const { _id, ...values } = form;
    const data = Object.fromEntries(Object.entries(values).map(([k, v]) => [k, v.trim()]));
    const found = validate(data);
    setErrors(found);
    setSaveError('');
    if (Object.keys(found).length) return;
    setSaving(true);
    try {
      if (_id) await axios.put(`${url}/${_id}`, data, authConfig());
      else await axios.post(url, data, authConfig());
      setForm(null);
      load();
    } catch (err) {
      setSaveError(err.response?.data?.message || 'Error saving record');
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
      await axios.delete(`${url}/${deleteRow._id}`, authConfig());
      setDeleteRow(null);
      load();
    } catch (err) {
      setDeleteError(err.response?.data?.message || 'Error deleting record');
    }
    setDeleting(false);
  };

  const { page, limit } = query;

  return (
    <div className="p-6 bg-[#F8FFFC] min-h-screen" style={FONT}>
      <h1 className="text-2xl font-bold text-[#151C26]">{title}</h1>
      <p className="text-sm text-gray-600 mt-1 mb-6">{subtitle}</p>
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6 flex flex-wrap justify-between gap-4">
        <input aria-label="Search" placeholder={searchHint} value={query.search}
          onChange={(e) => setQuery((q) => ({ ...q, search: e.target.value, page: 1 }))}
          className={`${inputClass} border-gray-300 flex-1 max-w-xl`} />
        <button onClick={() => openForm()} className={`${primaryBtn} px-6 h-[45px]`}>+ Add {name}</button>
      </div>
      {listError && <p role="alert" className="mb-4 p-3 rounded-lg bg-red-50 text-red-800 text-sm">{listError}</p>}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-x-auto">
        <table className="w-full table-fixed text-sm text-left" style={{ minWidth: 720 }}>
          <thead>
            <tr className="bg-[#063C3F] text-white">
              {all.map((f) => <th key={f.key} className="px-6 py-5">{f.label}</th>)}
              <th className="px-6 py-5 text-center">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading || !result.data.length ? (
              <tr><td colSpan={all.length + 1} className="p-10 text-center text-gray-400">{loading ? 'Loading...' : 'No records found'}</td></tr>
            ) : result.data.map((row) => (
              <tr key={row._id} className="border-b border-gray-200 hover:bg-gray-50">
                {all.map((f) => <td key={f.key} className="px-6 py-5 break-words">{f.key === 'status' ? badge(row.status) : row[f.key]}</td>)}
                <td className="px-6 py-5 text-center">
                  <ActionMenu onView={() => setView(row)} onEdit={() => openForm(row)} onDelete={() => askDelete(row)} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-3 text-xs text-gray-500">
          <span>Total: {result.total} record(s)</span>
          <div className="flex items-center gap-3">
            <label>Rows per page:{' '}
              <select value={limit} onChange={(e) => setQuery((q) => ({ ...q, page: 1, limit: Number(e.target.value) }))} className="border border-gray-200 rounded px-2 py-1">
                {[5, 10, 25, 50].map((n) => <option key={n}>{n}</option>)}
              </select>
            </label>
            <span>{result.total ? (page - 1) * limit + 1 : 0}–{Math.min(page * limit, result.total)} of {result.total}</span>
            <button aria-label="Previous page" disabled={loading || page <= 1} onClick={() => setQuery((q) => ({ ...q, page: page - 1 }))} className="px-2 text-lg disabled:opacity-40">‹</button>
            <button aria-label="Next page" disabled={loading || page >= result.totalPages} onClick={() => setQuery((q) => ({ ...q, page: page + 1 }))} className="px-2 text-lg disabled:opacity-40">›</button>
          </div>
        </div>
      </div>

      {view && <ViewDetails title={`${name} Details`} heading="Basic Information" fields={all} row={view} onClose={() => setView(null)} />}

      {form && (
        <Modal title={`${form._id ? 'Edit' : 'Add'} ${name}`} onClose={() => setForm(null)}>
          <form onSubmit={submit} noValidate>
            {saveError && <p role="alert" className="mb-4 p-3 rounded-lg bg-red-50 text-red-800 text-sm">{saveError}</p>}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {all.map((f) => {
                const props = {
                  value: form[f.key],
                  onChange: (e) => setForm({ ...form, [f.key]: e.target.value }),
                  className: `${inputClass} ${errors[f.key] ? 'border-red-500' : 'border-gray-300'}`
                };
                return (
                  <label key={f.key} className="block text-sm font-medium text-gray-700">
                    <span className="block mb-1">{f.label}</span>
                    {f.options
                      ? <select {...props}>{f.options.map((o) => <option key={o}>{o}</option>)}</select>
                      : <input {...props} type={f.type || 'text'} placeholder={f.placeholder} />}
                    {errors[f.key] && <span className="block mt-1 text-xs text-red-600">{errors[f.key]}</span>}
                  </label>
                );
              })}
            </div>
            <div className="flex justify-end gap-3 pt-5">
              <button type="button" onClick={() => setForm(null)} className={plainBtn}>Cancel</button>
              <button disabled={saving} className={`${primaryBtn} px-5 py-2.5`}>{form._id ? 'Update' : 'Save'}</button>
            </div>
          </form>
        </Modal>
      )}

      {deleteRow && (
        <Modal title={`Delete ${name}`} onClose={() => setDeleteRow(null)}>
          {deleteError && <p role="alert" className="mb-4 p-3 rounded-lg bg-red-50 text-red-800 text-sm">{deleteError}</p>}
          <p className="text-sm text-gray-700">
            Are you sure you want to delete <b>{deleteRow[fields[0].key]}</b>? This cannot be undone.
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








// import React, { useState, useEffect, useCallback } from 'react';
// import { createPortal } from 'react-dom';
// import axios from 'axios';

// export const FONT = { fontFamily: 'Roboto, Helvetica, Arial, sans-serif' };
// const inputClass = 'w-full border rounded-lg px-3 py-2.5 text-sm bg-white focus:outline-none focus:border-[#0A5C60]';
// export const primaryBtn = 'bg-[#063C3F] text-white rounded-lg text-sm font-semibold hover:bg-[#0A5C60] disabled:opacity-50';
// export const plainBtn = 'px-5 py-2.5 text-sm bg-white border border-gray-300 rounded-lg text-gray-600 hover:bg-gray-50';
// export const badge = (s) => <span className={`px-3 py-1 rounded-full text-xs font-medium ${s === 'Active' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>{s}</span>;
// export const authConfig = () => ({ headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } });

// export const Modal = ({ title, onClose, children }) =>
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
// export function ActionMenu({ onView, onEdit, onDelete }) {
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
// export function ViewDetails({ title, heading, fields, row, onClose }) {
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

// // fields: [{ key, label, type, options, placeholder }]; status is added here
// export default function MasterPage({ title, subtitle, name, url, fields, validate, searchHint }) {
//   const all = [...fields, { key: 'status', label: 'Status', options: ['Active', 'Inactive'] }];
//   const empty = Object.fromEntries(all.map((f) => [f.key, f.key === 'status' ? 'Active' : '']));
//   const [query, setQuery] = useState({ search: '', page: 1, limit: 5 });
//   const [result, setResult] = useState({ data: [], total: 0, totalPages: 1 });
//   const [loading, setLoading] = useState(true);
//   const [listError, setListError] = useState('');
//   const [form, setForm] = useState(null);
//   const [view, setView] = useState(null);
//   const [errors, setErrors] = useState({});
//   const [saveError, setSaveError] = useState('');
//   const [saving, setSaving] = useState(false);
//   const [deleteRow, setDeleteRow] = useState(null);
//   const [deleteError, setDeleteError] = useState('');
//   const [deleting, setDeleting] = useState(false);

//   const load = useCallback(async (signal) => {
//     setLoading(true);
//     setListError('');
//     try {
//       const res = await axios.get(url, { ...authConfig(), params: query, signal });
//       const { total, totalPages } = res.data.pagination;
//       if (query.page > totalPages) return setQuery((q) => ({ ...q, page: totalPages }));
//       setResult({ data: res.data.data, total, totalPages });
//     } catch (err) {
//       if (axios.isCancel(err)) return;
//       setListError(err.response?.data?.message || 'Error loading records');
//     }
//     setLoading(false);
//   }, [url, query]);

//   useEffect(() => {
//     const controller = new AbortController();
//     load(controller.signal);
//     return () => controller.abort();
//   }, [load]);

//   const openForm = (row) => {
//     setErrors({});
//     setSaveError('');
//     setForm(row ? { _id: row._id, ...Object.fromEntries(all.map((f) => [f.key, String(row[f.key] ?? '')])) } : empty);
//   };

//   const submit = async (e) => {
//     e.preventDefault();
//     const { _id, ...values } = form;
//     const data = Object.fromEntries(Object.entries(values).map(([k, v]) => [k, v.trim()]));
//     const found = validate(data);
//     setErrors(found);
//     setSaveError('');
//     if (Object.keys(found).length) return;
//     setSaving(true);
//     try {
//       if (_id) await axios.put(`${url}/${_id}`, data, authConfig());
//       else await axios.post(url, data, authConfig());
//       setForm(null);
//       load();
//     } catch (err) {
//       setSaveError(err.response?.data?.message || 'Error saving record');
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
//       await axios.delete(`${url}/${deleteRow._id}`, authConfig());
//       setDeleteRow(null);
//       load();
//     } catch (err) {
//       setDeleteError(err.response?.data?.message || 'Error deleting record');
//     }
//     setDeleting(false);
//   };

//   const { page, limit } = query;

//   return (
//     <div className="p-6 bg-[#F8FFFC] min-h-screen" style={FONT}>
//       <h1 className="text-2xl font-bold text-[#151C26]">{title}</h1>
//       <p className="text-sm text-gray-600 mt-1 mb-6">{subtitle}</p>
//       <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6 flex flex-wrap justify-between gap-4">
//         <input aria-label="Search" placeholder={searchHint} value={query.search}
//           onChange={(e) => setQuery((q) => ({ ...q, search: e.target.value, page: 1 }))}
//           className={`${inputClass} border-gray-300 flex-1 max-w-xl`} />
//         <button onClick={() => openForm()} className={`${primaryBtn} px-6 h-[45px]`}>+ Add {name}</button>
//       </div>
//       {listError && <p role="alert" className="mb-4 p-3 rounded-lg bg-red-50 text-red-800 text-sm">{listError}</p>}
//       <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-x-auto">
//         <table className="w-full table-fixed text-sm text-left" style={{ minWidth: 720 }}>
//           <thead>
//             <tr className="bg-[#063C3F] text-white">
//               {all.map((f) => <th key={f.key} className="px-6 py-5">{f.label}</th>)}
//               <th className="px-6 py-5 text-center">Actions</th>
//             </tr>
//           </thead>
//           <tbody>
//             {loading || !result.data.length ? (
//               <tr><td colSpan={all.length + 1} className="p-10 text-center text-gray-400">{loading ? 'Loading...' : 'No records found'}</td></tr>
//             ) : result.data.map((row) => (
//               <tr key={row._id} className="border-b border-gray-200 hover:bg-gray-50">
//                 {all.map((f) => <td key={f.key} className="px-6 py-5 break-words">{f.key === 'status' ? badge(row.status) : row[f.key]}</td>)}
//                 <td className="px-6 py-5 text-center">
//                   <ActionMenu onView={() => setView(row)} onEdit={() => openForm(row)} onDelete={() => askDelete(row)} />
//                 </td>
//               </tr>
//             ))}
//           </tbody>
//         </table>
//         <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-3 text-xs text-gray-500">
//           <span>Total: {result.total} record(s)</span>
//           <div className="flex items-center gap-3">
//             <label>Rows per page:{' '}
//               <select value={limit} onChange={(e) => setQuery((q) => ({ ...q, page: 1, limit: Number(e.target.value) }))} className="border border-gray-200 rounded px-2 py-1">
//                 {[5, 10, 25, 50].map((n) => <option key={n}>{n}</option>)}
//               </select>
//             </label>
//             <span>{result.total ? (page - 1) * limit + 1 : 0}–{Math.min(page * limit, result.total)} of {result.total}</span>
//             <button aria-label="Previous page" disabled={loading || page <= 1} onClick={() => setQuery((q) => ({ ...q, page: page - 1 }))} className="px-2 text-lg disabled:opacity-40">‹</button>
//             <button aria-label="Next page" disabled={loading || page >= result.totalPages} onClick={() => setQuery((q) => ({ ...q, page: page + 1 }))} className="px-2 text-lg disabled:opacity-40">›</button>
//           </div>
//         </div>
//       </div>

//       {view && <ViewDetails title={`${name} Details`} heading="Basic Information" fields={all} row={view} onClose={() => setView(null)} />}

//       {form && (
//         <Modal title={`${form._id ? 'Edit' : 'Add'} ${name}`} onClose={() => setForm(null)}>
//           <form onSubmit={submit} noValidate>
//             {saveError && <p role="alert" className="mb-4 p-3 rounded-lg bg-red-50 text-red-800 text-sm">{saveError}</p>}
//             <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
//               {all.map((f) => {
//                 const props = {
//                   value: form[f.key],
//                   onChange: (e) => setForm({ ...form, [f.key]: e.target.value }),
//                   className: `${inputClass} ${errors[f.key] ? 'border-red-500' : 'border-gray-300'}`
//                 };
//                 return (
//                   <label key={f.key} className="block text-sm font-medium text-gray-700">
//                     <span className="block mb-1">{f.label}</span>
//                     {f.options
//                       ? <select {...props}>{f.options.map((o) => <option key={o}>{o}</option>)}</select>
//                       : <input {...props} type={f.type || 'text'} placeholder={f.placeholder} />}
//                     {errors[f.key] && <span className="block mt-1 text-xs text-red-600">{errors[f.key]}</span>}
//                   </label>
//                 );
//               })}
//             </div>
//             <div className="flex justify-end gap-3 pt-5">
//               <button type="button" onClick={() => setForm(null)} className={plainBtn}>Cancel</button>
//               <button disabled={saving} className={`${primaryBtn} px-5 py-2.5`}>{form._id ? 'Update' : 'Save'}</button>
//             </div>
//           </form>
//         </Modal>
//       )}

//       {deleteRow && (
//         <Modal title={`Delete ${name}`} onClose={() => setDeleteRow(null)}>
//           {deleteError && <p role="alert" className="mb-4 p-3 rounded-lg bg-red-50 text-red-800 text-sm">{deleteError}</p>}
//           <p className="text-sm text-gray-700">
//             Are you sure you want to delete <b>{deleteRow[fields[0].key]}</b>? This cannot be undone.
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