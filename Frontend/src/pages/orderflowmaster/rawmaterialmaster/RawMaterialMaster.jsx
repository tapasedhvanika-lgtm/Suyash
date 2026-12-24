// // Frontend/src/pages/orderflowmaster/rawmaterialmaster/RawMaterialMaster.jsx
// import React, { useState, useEffect, useRef, useCallback } from 'react';
// import { createPortal } from 'react-dom';
// import axios from 'axios';
// import BASE_URL from '../../../config/Config';

// const FONT = { fontFamily: 'Roboto, Helvetica, Arial, sans-serif' };

// const ROOT = `${BASE_URL}/api/order-flow`;
// const API = `${ROOT}/raw-material`;
// const getToken = () => localStorage.getItem('token');

// const EMPTY = {
//   code: '',
//   name: '',
//   description: '',
//   category: '',
//   uom: '',
//   stockTracking: true,
//   status: 'Active',
// };
// const PAGE_SIZES = [5, 10, 25, 50];

// async function request(url, options = {}) {
//   const token = getToken();
//   const res = await axios({
//     url,
//     method: options.method || 'GET',
//     data: options.body ? JSON.parse(options.body) : undefined,
//     params: options.params,
//     headers: { Authorization: `Bearer ${token}` },
//     signal: options.signal,
//   });
//   return res.data;
// }

// // Global CSS (used both on page and inside portals)
// const CSS = `
// .rm-page { padding: 24px 32px; color: #334155; }
// .rm-page h1 { margin: 0 0 4px; font-size: 24px; font-weight: 700; color: #151C26; }
// .rm-sub { margin: 0 0 20px; color: #64748b; font-size: 14px; }
// .rm-card { background: #fff; border-radius: 12px; border: 1px solid #e5e7eb; box-shadow: 0 1px 3px rgba(0,0,0,0.04); margin-bottom: 20px; overflow: visible; }
// .rm-toolbar { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px; padding: 16px; }
// .rm-filters { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; flex: 1; }
// .rm-search { position: relative; width: 100%; max-width: 448px; }
// .rm-search svg { position: absolute; left: 14px; top: 50%; transform: translateY(-50%); color: #94a3b8; }
// .rm-page input, .rm-page select { box-sizing: border-box; width: 100%; height: 42px; padding: 0 14px; border: 1px solid #e2e8f0; border-radius: 8px; background: #fff; font: inherit; font-size: 14px; color: #334155; }
// .rm-page .rm-search input { padding-left: 42px; }
// .rm-page input:focus, .rm-page select:focus { outline: none; border-color: #0b5c60; box-shadow: 0 0 0 3px rgba(11,92,96,.14); }
// .rm-page button { padding: 9px 18px; border: 1px solid #e2e8f0; border-radius: 8px; background: #fff; font: inherit; font-size: 14px; font-weight: 600; color: #334155; cursor: pointer; }
// .rm-page button:disabled { opacity: .35; cursor: default; }
// .rm-page button:focus-visible { outline: 2px solid #14918f; outline-offset: 2px; }
// .rm-page .rm-btn { min-height: 40px; background: #063C3F; border-color: #063C3F; color: #fff; }
// .rm-scroll { overflow-x: auto; }
// .rm-page table { width: 100%; border-collapse: collapse; font-size: 14px; }
// .rm-page th { background: #063C3F; color: #fff; text-align: left; padding: 14px 12px; font-size: 12px; text-transform: uppercase; white-space: nowrap; letter-spacing: 0.02em; }
// .rm-page td { padding: 14px 12px; border-bottom: 1px solid #f1f5f9; }
// .rm-page th:last-child, .rm-page td:last-child { text-align: right; }
// .rm-page tbody tr:hover { background: #f8fcfc; }
// .rm-page td.rm-name { color: #151C26; font-weight: 700; }
// .rm-page td.rm-empty { text-align: center; color: #64748b; padding: 44px; }
// .rm-badge { display: inline-block; padding: 3px 12px; border-radius: 20px; font-size: 12px; background: #dcfce7; color: #15803d; font-weight: 500; }
// .rm-badge.off { background: #fee2e2; color: #991b1b; }
// .rm-page button.rm-dots { border: none; background: transparent; font-size: 20px; line-height: 1; padding: 0 10px; color: #475569; }
// .rm-backdrop { position: fixed; inset: 0; z-index: 1500; }
// .rm-menu { position: fixed; z-index: 1501; width: 140px; padding: 6px; background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; box-shadow: 0 8px 24px rgba(15,23,42,.16); }
// .rm-menu button { display: block; width: 100%; border: none; text-align: left; padding: 8px 12px; font-size: 13px; cursor: pointer; background: transparent; color: #374151; }
// .rm-menu button:hover { background: #f3f4f6; }
// .rm-menu button.danger { color: #b91c1c; }
// .rm-footer { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px; padding: 12px 16px; color: #64748b; font-size: 12px; }
// .rm-pager, .rm-pager label { display: flex; align-items: center; gap: 10px; }
// .rm-pager { gap: 16px; }
// .rm-page .rm-pager select { width: 56px; height: 28px; padding: 0 6px; font-size: 12px; }
// .rm-page .rm-pager button { border: none; background: transparent; font-size: 20px; line-height: 1; padding: 2px 10px; }
// .rm-error { margin: 0 0 14px; padding: 10px 14px; border-radius: 8px; background: #fef2f2; color: #991b1b; font-size: 14px; }
// .rm-check-cell { width: 48px; }
// .rm-page .rm-check-cell input { width: 18px; height: 18px; padding: 0; cursor: pointer; accent-color: #063C3F; }
// `;

// // Modal rendered into body with its own style so navbar ke neeche na chhupe
// const Modal = ({ title, onClose, children }) =>
//   createPortal(
//     <>
//       <style>{CSS}</style>
//       <div
//         style={{
//           ...FONT,
//           position: 'fixed',
//           inset: 0,
//           zIndex: 9999,
//           background: 'rgba(15,23,42,0.55)',
//           display: 'flex',
//           alignItems: 'center',
//           justifyContent: 'center',
//           padding: '88px 16px 16px',
//         }}
//       >
//         <div
//           style={{
//             background: '#fff',
//             borderRadius: 16,
//             boxShadow: '0 20px 50px rgba(0,0,0,.25)',
//             width: '100%',
//             maxWidth: 640,
//             maxHeight: '100%',
//             display: 'flex',
//             flexDirection: 'column',
//             overflow: 'hidden',
//           }}
//         >
//           <div
//             style={{
//               display: 'flex',
//               alignItems: 'center',
//               justifyContent: 'space-between',
//               padding: '16px 24px',
//               borderBottom: '1px solid #e5e7eb',
//             }}
//           >
//             <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: '#151C26' }}>{title}</h2>
//             <button
//               type="button"
//               onClick={onClose}
//               aria-label="Close"
//               style={{
//                 border: 'none',
//                 background: 'transparent',
//                 fontSize: 24,
//                 lineHeight: 1,
//                 color: '#9ca3af',
//                 cursor: 'pointer',
//               }}
//             >
//               ×
//             </button>
//           </div>
//           <div style={{ padding: 24, overflowY: 'auto' }}>{children}</div>
//         </div>
//       </div>
//     </>,
//     document.body
//   );

// export default function RawMaterialMaster() {
//   const [search, setSearch] = useState('');
//   const [query, setQuery] = useState({ search: '', status: '', page: 1, limit: 5 });
//   const [result, setResult] = useState({ data: [], total: 0, totalPages: 1 });
//   const [uoms, setUoms] = useState([]);
//   const [uomError, setUomError] = useState('');
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState('');
//   const [form, setForm] = useState(null);
//   const [formError, setFormError] = useState('');
//   const [saving, setSaving] = useState(false);
//   const [menu, setMenu] = useState(null);
//   const [view, setView] = useState(null);
//   const [selected, setSelected] = useState([]);
//   const actionMenuRef = useRef(null);

//   useEffect(() => { setSelected([]); }, [result]);

//   useEffect(() => {
//     const handleClickOutside = (e) => {
//       if (actionMenuRef.current && !actionMenuRef.current.contains(e.target)) {
//         setMenu(null);
//       }
//     };
//     document.addEventListener('mousedown', handleClickOutside);
//     return () => document.removeEventListener('mousedown', handleClickOutside);
//   }, []);

//   useEffect(() => {
//     const t = setTimeout(() => {
//       setQuery((q) => (q.search === search.trim() ? q : { ...q, search: search.trim(), page: 1 }));
//     }, 400);
//     return () => clearTimeout(t);
//   }, [search]);

//   const load = useCallback(async (signal) => {
//     setLoading(true);
//     setError('');
//     try {
//       const params = new URLSearchParams(query);
//       const res = await request(`${API}?${params}`, { signal });
//       const data = { data: res.data, ...res.pagination };
//       if (query.page > data.totalPages) setQuery((q) => ({ ...q, page: data.totalPages }));
//       else setResult(data);
//     } catch (e) {
//       if (e.name !== 'AbortError' && e.name !== 'CanceledError') setError(e.message);
//     }
//     if (!signal?.aborted) setLoading(false);
//   }, [query]);

//   useEffect(() => {
//     const controller = new AbortController();
//     load(controller.signal);
//     return () => controller.abort();
//   }, [load]);

//   const loadUoms = useCallback(async () => {
//     setUomError('');
//     try {
//       const res = await request(`${ROOT}/uom?page=1&limit=100`);
//       setUoms((res.data || []).filter((u) => u.status !== 'Inactive'));
//     } catch (e) {
//       setUomError(e.message);
//     }
//   }, []);

//   useEffect(() => { loadUoms(); }, [loadUoms]);

//   const openForm = (row) => {
//     setFormError('');
//     setForm({ ...EMPTY, ...row });
//     loadUoms();
//   };

//   const change = (key, value) => setForm((f) => ({ ...f, [key]: value }));

//   const save = async (e) => {
//     e.preventDefault();
//     setSaving(true);
//     setFormError('');
//     try {
//       await request(form._id ? `${API}/${form._id}` : API, {
//         method: form._id ? 'PUT' : 'POST',
//         body: JSON.stringify({
//           code: form.code.trim(),
//           name: form.name.trim(),
//           description: (form.description || '').trim(),
//           category: form.category.trim(),
//           uom: form.uom,
//           stockTracking: form.stockTracking,
//           status: form.status,
//         }),
//       });
//       setForm(null);
//       await load();
//     } catch (err) {
//       setFormError(err.message);
//     }
//     setSaving(false);
//   };

//   const remove = async (row) => {
//     if (!window.confirm(`Delete raw material "${row.name}"?`)) return;
//     try {
//       await request(`${API}/${row._id}`, { method: 'DELETE' });
//       await load();
//     } catch (e) {
//       setError(e.message);
//     }
//   };

//   const goTo = (page) => setQuery((q) => ({ ...q, page }));
//   const from = result.total ? (query.page - 1) * query.limit + 1 : 0;
//   const to = Math.min(query.page * query.limit, result.total);

//   const uomOptions = [...new Set(uoms.map((u) => u.name).filter(Boolean))];
//   if (form?.uom && !uomOptions.includes(form.uom)) uomOptions.push(form.uom);

//   const allSelected = result.data.length > 0 && selected.length === result.data.length;
//   const someSelected = selected.length > 0 && !allSelected;
//   const toggleAll = () => setSelected(allSelected ? [] : result.data.map((r) => r._id));
//   const toggleRow = (id) =>
//     setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

//   const inputClass =
//     'w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm bg-white focus:outline-none focus:border-[#0A5C60]';
//   const primaryBtn =
//     'bg-[#063C3F] text-white rounded-lg text-sm font-semibold hover:bg-[#0A5C60] transition';

//   return (
//     <div className="p-6 bg-[#F8FFFC] min-h-screen" style={FONT}>
//       <style>{CSS}</style>
//       <div className="mb-6">
//         <h1 className="text-2xl font-bold text-[#151C26]">Raw Material Master</h1>
//         <p className="text-sm text-gray-600 mt-1">
//           Manage raw material code, name, unit, category, stock tracking and status.
//         </p>
//       </div>

//       {/* Toolbar */}
//       <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6 flex flex-wrap items-center justify-between gap-4">
//         <div className="flex flex-wrap items-center gap-4 flex-1">
//           <div className="relative flex-1 min-w-[240px] max-w-xl">
//             <input
//               type="text"
//               placeholder="Search by code, name, category..."
//               value={search}
//               onChange={(e) => { setSearch(e.target.value); setQuery((q) => ({ ...q, page: 1 })); }}
//               className="w-full h-[45px] pl-12 pr-4 text-sm border border-gray-300 rounded-lg focus:outline-none focus:border-[#0A5C60]"
//             />
//             <svg className="w-5 h-5 text-gray-400 absolute left-4 top-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//               <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
//             </svg>
//           </div>
//           <select
//             value={query.status}
//             aria-label="Filter by status"
//             onChange={(e) => setQuery((q) => ({ ...q, status: e.target.value, page: 1 }))}
//             className="h-[45px] px-4 text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:border-[#0A5C60]"
//           >
//             <option value="">All Status</option>
//             <option value="Active">Active</option>
//             <option value="Inactive">Inactive</option>
//           </select>
//         </div>
//         <button onClick={() => openForm()} className={`${primaryBtn} flex items-center gap-3 px-6 h-[45px]`}>
//           <span className="text-xl leading-none">+</span> Add Raw Material
//         </button>
//       </div>

//       {error && <p className="rm-error" role="alert">{error}</p>}

//       {/* Table */}
//       <div className="bg-white rounded-xl shadow-sm border border-gray-200">
//         <table className="w-full text-sm text-left">
//           <thead>
//             <tr className="bg-[#063C3F] text-white">
//               <th className="px-6 py-5 w-20 rounded-tl-xl">
//                 <input
//                   type="checkbox"
//                   aria-label="Select all"
//                   checked={allSelected}
//                   ref={(el) => { if (el) el.indeterminate = someSelected; }}
//                   onChange={toggleAll}
//                   className="w-[18px] h-[18px] align-middle cursor-pointer accent-[#0A5C60]"
//                 />
//               </th>
//               {['Code', 'Name', 'Category', 'UOM', 'Stock Tracking', 'Status'].map((h) => (
//                 <th key={h} className="px-3 py-5 font-bold">{h}</th>
//               ))}
//               <th className="px-6 py-5 font-bold text-right rounded-tr-xl">Actions</th>
//             </tr>
//           </thead>
//           <tbody>
//             {loading || result.data.length === 0 ? (
//               <tr>
//                 <td colSpan={8} className="p-10 text-center text-gray-400">
//                   {loading ? 'Loading...' : 'No records found'}
//                 </td>
//               </tr>
//             ) : (
//               result.data.map((row) => (
//                 <tr key={row._id} className="border-b border-gray-200 hover:bg-gray-50 transition">
//                   <td className="px-6 py-5">
//                     <input
//                       type="checkbox"
//                       aria-label={`Select ${row.name}`}
//                       checked={selected.includes(row._id)}
//                       onChange={() => toggleRow(row._id)}
//                       className="w-[18px] h-[18px] align-middle cursor-pointer accent-[#0A5C60]"
//                     />
//                   </td>
//                   <td className="px-3 py-5 font-bold text-[#151C26]">{row.code}</td>
//                   <td className="px-3 py-5 text-[#151C26]">{row.name}</td>
//                   <td className="px-3 py-5 text-[#151C26]">{row.category || '-'}</td>
//                   <td className="px-3 py-5 text-[#151C26]">{row.uom || '-'}</td>
//                   <td className="px-3 py-5 text-[#151C26]">{row.stockTracking ? 'Yes' : 'No'}</td>
//                   <td className="px-3 py-5">
//                     <span className={`px-3 py-1 rounded-full text-xs font-medium ${row.status === 'Active' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
//                       {row.status}
//                     </span>
//                   </td>
//                   <td className="px-6 py-5 text-right relative">
//                     <button
//                       onClick={(e) => {
//                         e.stopPropagation();
//                         const box = e.currentTarget.getBoundingClientRect();
//                         setMenu(menu?.row?._id === row._id ? null : { row, top: box.bottom + 4, left: box.right - 140 });
//                       }}
//                       aria-label="Actions"
//                       className="px-2 text-xl font-bold text-gray-600 rounded-md hover:bg-gray-100"
//                     >
//                       ⋮
//                     </button>
//                   </td>
//                 </tr>
//               ))
//             )}
//           </tbody>
//         </table>

//         <div className="flex items-center justify-between px-6 py-3 text-xs text-gray-500">
//           <div>
//             Total: {result.total} record(s)
//             {selected.length > 0 && ` | ${selected.length} selected`}
//           </div>
//           <div className="flex items-center gap-3">
//             <label className="flex items-center gap-1">
//               Rows per page:
//               <select
//                 value={query.limit}
//                 onChange={(e) => setQuery((q) => ({ ...q, page: 1, limit: Number(e.target.value) }))}
//                 className="border border-gray-200 rounded px-2 py-1"
//               >
//                 {PAGE_SIZES.map((n) => <option key={n} value={n}>{n}</option>)}
//               </select>
//             </label>
//             <div>{result.total === 0 ? 0 : (query.page - 1) * query.limit + 1}–{Math.min(query.page * query.limit, result.total)} of {result.total}</div>
//             <button onClick={() => goTo(query.page - 1)} disabled={loading || query.page <= 1} aria-label="Previous page" className="px-2 text-lg disabled:opacity-40">‹</button>
//             <button onClick={() => goTo(query.page + 1)} disabled={loading || query.page >= result.totalPages} aria-label="Next page" className="px-2 text-lg disabled:opacity-40">›</button>
//           </div>
//         </div>
//       </div>

//       {/* 3-dot Action Menu (portal + proper stacked buttons) */}
//       {menu &&
//         createPortal(
//           <>
//             <style>{CSS}</style>
//             <div className="rm-backdrop" onClick={() => setMenu(null)} onWheel={() => setMenu(null)} />
//             <div ref={actionMenuRef} className="rm-menu" style={{ top: menu.top, left: menu.left }}>
//               <button onClick={() => { setView(menu.row); setMenu(null); }}>View Details</button>
//               <button onClick={() => { openForm(menu.row); setMenu(null); }}>Edit</button>
//               <button className="danger" onClick={() => { remove(menu.row); setMenu(null); }}>Delete</button>
//             </div>
//           </>,
//           document.body
//         )}

//       {/* View Modal */}
//       {view && (
//         <Modal title="Raw Material Details" onClose={() => setView(null)}>
//           <div className="space-y-3 text-sm">
//             {[
//               ['Code', view.code],
//               ['Name', view.name],
//               ['Category', view.category],
//               ['Unit of Measure', view.uom],
//               ['Stock Tracking', view.stockTracking ? 'Yes' : 'No'],
//               ['Status', view.status],
//               ['Description', view.description],
//             ].map(([label, val]) => (
//               <div key={label} className="flex justify-between gap-6 border-b pb-2">
//                 <span className="text-gray-500">{label}:</span>
//                 <span className="font-medium text-right break-all">{val || '-'}</span>
//               </div>
//             ))}
//           </div>
//           <div className="flex justify-end mt-6">
//             <button onClick={() => setView(null)} className={`${primaryBtn} px-5 py-2.5`}>Close</button>
//           </div>
//         </Modal>
//       )}

//       {/* Add / Edit Modal */}
//       {form && (
//         <Modal title={form._id ? 'Edit Raw Material' : 'Add New Raw Material'} onClose={() => setForm(null)}>
//           <form onSubmit={save}>
//             <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
//               <label className="block text-sm font-medium text-gray-700">
//                 <span className="block mb-1">Code *</span>
//                 <input type="text" required autoFocus value={form.code} onChange={(e) => change('code', e.target.value)} placeholder="e.g., RM-001" className={inputClass} />
//               </label>

//               <label className="block text-sm font-medium text-gray-700">
//                 <span className="block mb-1">Name *</span>
//                 <input type="text" required value={form.name} onChange={(e) => change('name', e.target.value)} placeholder="e.g., MS Rod" className={inputClass} />
//               </label>

//               <label className="block text-sm font-medium text-gray-700">
//                 <span className="block mb-1">Category *</span>
//                 <input type="text" required value={form.category} onChange={(e) => change('category', e.target.value)} placeholder="e.g., Steel" className={inputClass} />
//               </label>

//               <label className="block text-sm font-medium text-gray-700">
//                 <span className="block mb-1">Unit of Measure *</span>
//                 <select required value={form.uom} onChange={(e) => change('uom', e.target.value)} className={inputClass}>
//                   <option value="">Select UOM</option>
//                   {uomOptions.map((u) => <option key={u} value={u}>{u}</option>)}
//                 </select>
//                 {uomError && <span className="text-xs text-amber-700 font-normal">Could not load units: {uomError}</span>}
//               </label>

//               <label className="block text-sm font-medium text-gray-700 sm:col-span-2">
//                 <span className="block mb-1">Description</span>
//                 <textarea rows="3" value={form.description} onChange={(e) => change('description', e.target.value)} className={inputClass} />
//               </label>

//               <label className="block text-sm font-medium text-gray-700">
//                 <span className="block mb-1">Status *</span>
//                 <select value={form.status} onChange={(e) => change('status', e.target.value)} className={inputClass}>
//                   <option value="Active">Active</option>
//                   <option value="Inactive">Inactive</option>
//                 </select>
//               </label>

//               <label className="flex items-center gap-3 text-sm font-medium text-gray-700 pt-6">
//                 <input type="checkbox" checked={form.stockTracking} onChange={(e) => change('stockTracking', e.target.checked)} className="w-[18px] h-[18px] accent-[#0A5C60]" />
//                 Track stock for this material
//               </label>
//             </div>

//             {formError && <p className="text-sm text-red-600 mt-4">{formError}</p>}

//             <div className="flex justify-end gap-3 pt-5">
//               <button type="button" onClick={() => setForm(null)} className="px-5 py-2.5 text-sm border border-gray-300 rounded-lg text-gray-600 hover:bg-gray-50">
//                 Cancel
//               </button>
//               <button type="submit" disabled={saving} className={`${primaryBtn} px-5 py-2.5`}>
//                 {saving ? 'Saving...' : form._id ? 'Update' : 'Save'}
//               </button>
//             </div>
//           </form>
//         </Modal>
//       )}
//     </div>
//   );
// }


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
const EMPTY = { code: '', name: '', category: '', uom: '', description: '', status: 'Active', stockTracking: true };
const FIELDS = [
  { key: 'code', label: 'Code' },
  { key: 'name', label: 'Name' },
  { key: 'category', label: 'Category' },
  { key: 'uom', label: 'Unit of Measure' },
  { key: 'stockTracking', label: 'Stock Tracking' },
  { key: 'description', label: 'Description', wide: true }
];
const control = 'w-full h-[42px] border rounded-lg px-3 text-sm bg-white focus:outline-none focus:border-[#0A5C60]';
const check = 'w-[18px] h-[18px] align-middle cursor-pointer accent-[#0A5C60]';

const validate = (d) => {
  const e = {};
  if (!/^[A-Z]{2,5}-\d{3,}$/.test(d.code)) e.code = 'Code must look like RM-001';
  if (d.name.length < 2) e.name = 'Enter at least 2 characters';
  if (d.category.length < 2) e.category = 'Enter at least 2 characters';
  if (!d.uom) e.uom = 'Select a unit of measure';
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

  const remove = async (row) => {
    if (!window.confirm(`Are you sure you want to delete "${row.name}"?`)) return;
    try {
      await axios.delete(`${API}/${row._id}`, authConfig());
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Error deleting record');
    }
  };

  const { page, limit } = query;
  const filter = (key, value) => setQuery((q) => ({ ...q, [key]: value, page: 1 }));
  const allSelected = result.data.length > 0 && selected.length === result.data.length;
  const options = form?.uom && !uoms.includes(form.uom) ? [...uoms, form.uom] : uoms;
  const input = (key, props) => (
    <input {...props} value={form[key]} onChange={(e) => change(key, key === 'code' ? e.target.value.toUpperCase() : e.target.value)}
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
              {['Code', 'Name', 'Category', 'UOM', 'Stock Tracking', 'Status'].map((h) => <th key={h} className="px-3 py-5">{h}</th>)}
              <th className="px-6 py-5 text-center">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading || !result.data.length ? (
              <tr><td colSpan={8} className="p-10 text-center text-gray-400">{loading ? 'Loading...' : 'No records found'}</td></tr>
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
                <td className="px-3 py-5">{row.stockTracking ? 'Yes' : 'No'}</td>
                <td className="px-3 py-5">{badge(row.status)}</td>
                <td className="px-6 py-5 text-center">
                  <ActionMenu onView={() => setView(row)} onEdit={() => openForm(row)} onDelete={() => remove(row)} />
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
          row={{ ...view, stockTracking: view.stockTracking ? 'Yes' : 'No' }} onClose={() => setView(null)} />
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
    </div>
  );
}