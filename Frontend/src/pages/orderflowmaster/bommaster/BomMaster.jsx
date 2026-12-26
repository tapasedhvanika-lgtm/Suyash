// import React, { useState, useEffect, useCallback } from 'react';
// import { createPortal } from 'react-dom';
// import axios from 'axios';
// import BASE_URL from '../../../config/Config';

// const FONT = { fontFamily: 'Roboto, Helvetica, Arial, sans-serif' };

// const ROOT = `${BASE_URL}/api/order-flow`;
// const API = `${ROOT}/bom`;
// const authConfig = () => ({ headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } });

// const EMPTY_LINE = { rawMaterial: '', quantity: '', uom: '' };
// const EMPTY_FORM = { product: '', version: 'V1', effectiveDate: '', baseQuantity: '1', remarks: '', status: 'Active' };
// const PAGE_SIZES = [5, 10, 25, 50];

// const inputClass = 'w-full border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-[#0A5C60]';
// const checkboxClass = 'w-[18px] h-[18px] align-middle cursor-pointer accent-[#0A5C60]';
// const primaryBtn = 'bg-[#063C3F] text-white rounded-lg text-sm font-semibold hover:bg-[#0A5C60] transition disabled:opacity-50';
// const sectionClass = 'text-sm font-bold text-[#0A5C60]';
// const menuItem = 'w-full text-left px-4 py-2.5 text-sm hover:bg-gray-50';
// const fieldClass = (error, extra = 'bg-white') => `${inputClass} ${error ? 'border-red-500' : 'border-gray-300'} ${extra}`;
// const statusClass = (status) =>
//   `px-3 py-1 rounded-full text-xs font-medium ${status === 'Active' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`;

// const label = (item) => (item ? [item.code, item.name].filter(Boolean).join(' - ') : '-');
// const showDate = (d) => (d ? new Date(d).toLocaleDateString('en-GB', { timeZone: 'UTC' }) : '-');

// // Show the message sent by the server, not "Request failed with status code 409"
// const errorText = (err, fallback) =>
//   (err.response?.data?.message || err.message || fallback).replace(/^.*?[Vv]alidation failed: /, '');

// async function fetchAll(path) {
//   const all = [];
//   let page = 1;
//   let total = 0;
//   let rows = [];
//   do {
//     const { data: res } = await axios.get(`${ROOT}/${path}`, { ...authConfig(), params: { page, limit: 100 } });
//     rows = res.data || res.rows;
//     if (!Array.isArray(rows)) throw new Error('unexpected response format');
//     all.push(...rows);
//     total = res.pagination?.total ?? res.total ?? all.length;
//     page += 1;
//   } while (rows.length && all.length < total);
//   return all;
// }

// const validate = (form, materials) => {
//   const errors = {};
//   if (!form.product) errors.product = 'Select a product';

//   if (!form.version.trim()) errors.version = 'This field is required';
//   else if (!/^[A-Z0-9][A-Z0-9._-]{0,9}$/.test(form.version.trim())) errors.version = 'Use up to 10 characters, e.g. V1 or V2.1';

//   const year = Number(form.effectiveDate.slice(0, 4));
//   if (!form.effectiveDate) errors.effectiveDate = 'This field is required';
//   else if (!(year >= 2000 && year <= 2100)) errors.effectiveDate = 'Enter a valid date';

//   const makes = String(form.baseQuantity).trim();
//   if (!/^[1-9]\d*$/.test(makes) || Number(makes) > 1000000) errors.baseQuantity = 'Enter a whole number, 1 or more';

//   form.components.forEach((line, i) => {
//     const quantity = String(line.quantity).trim();
//     const unit = materials.find((m) => m._id === line.rawMaterial)?.uom;

//     if (!line.rawMaterial) errors[`rawMaterial-${i}`] = 'Select a raw material';
//     else if (form.components.findIndex((c) => c.rawMaterial === line.rawMaterial) !== i) {
//       errors[`rawMaterial-${i}`] = 'Already added above';
//     }

//     if (!quantity) errors[`quantity-${i}`] = 'Enter a quantity';
//     else if (!/^(\d+(\.\d{0,3})?|\.\d{1,3})$/.test(quantity)) errors[`quantity-${i}`] = 'Numbers only, up to 3 decimals';
//     else if (!(Number(quantity) > 0 && Number(quantity) <= 1000000)) errors[`quantity-${i}`] = 'Must be above 0, max 1000000';

//     if (!line.uom) errors[`uom-${i}`] = 'Unit is required';
//     else if (unit && line.uom !== unit) errors[`uom-${i}`] = `Must be ${unit}. Check the quantity too.`;
//   });
//   return errors;
// };

// const ErrorText = ({ text }) => (text ? <span className="block mt-1 text-xs font-normal text-red-600">{text}</span> : null);

// // Popup is rendered in body so that the navbar does not cover it
// const Modal = ({ title, onClose, children }) =>
//   createPortal(
//     <div className="fixed inset-0 bg-black/50 flex items-center justify-center" style={{ ...FONT, zIndex: 9999, padding: '88px 16px 16px' }}>
//       <div role="dialog" aria-modal="true" aria-label={title} className="bg-white rounded-2xl shadow-xl w-full max-w-3xl max-h-full flex flex-col overflow-hidden">
//         <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
//           <h2 className="text-xl font-bold text-[#151C26]">{title}</h2>
//           <button type="button" onClick={onClose} aria-label="Close" className="text-2xl leading-none text-gray-400 hover:text-gray-600">×</button>
//         </div>
//         <div className="p-6 overflow-y-auto min-h-0">{children}</div>
//       </div>
//     </div>,
//     document.body
//   );

// const Card = ({ title, badge, children }) => (
//   <section className="bg-white border border-gray-200 rounded-xl shadow-sm p-5">
//     <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
//       <h3 className="text-base font-bold text-[#063C3F]">{title}</h3>
//       {badge}
//     </div>
//     {children}
//   </section>
// );

// const Details = ({ items }) => (
//   <dl className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-4">
//     {items.map(([name, value, wide]) => (
//       <div key={name} className={`min-w-0 ${wide ? 'col-span-2 sm:col-span-3' : ''}`}>
//         <dt className="text-xs font-bold uppercase tracking-wide text-gray-500">{name}</dt>
//         <dd className="mt-1.5 break-words text-[#151C26]">{value || '-'}</dd>
//       </div>
//     ))}
//   </dl>
// );

// const ViewDetails = ({ row, onClose }) => (
//   <Modal title="BOM Details" onClose={onClose}>
//     <div className="-m-6 p-6 bg-[#F8FFFC] space-y-4">
//       <Card title="Basic Information" badge={<span className={statusClass(row.status)}>{row.status}</span>}>
//         <Details
//           items={[
//             ['Product', label(row.product), true],
//             ['Version', row.version],
//             ['Effective Date', showDate(row.effectiveDate)],
//             ['Product Category', row.product?.category],
//             ['BOM Makes (pieces)', row.baseQuantity || 1],
//             ['Remarks', row.remarks, true]
//           ]}
//         />
//       </Card>

//       <Card title={`Raw Materials (${row.components.length})`} badge={<span className="text-xs text-gray-500">Quantity for {row.baseQuantity || 1} piece(s)</span>}>
//         <div className="overflow-x-auto">
//           <table className="w-full text-sm text-left">
//             <thead>
//               <tr className="bg-[#063C3F] text-white">
//                 <th className="px-3 py-3 w-14">#</th>
//                 <th className="px-3 py-3">Raw Material</th>
//                 <th className="px-3 py-3 text-right">Quantity</th>
//                 <th className="px-3 py-3">UOM</th>
//               </tr>
//             </thead>
//             <tbody>
//               {row.components.map((c, i) => (
//                 <tr key={i} className="border-b border-gray-200">
//                   <td className="px-3 py-3 text-gray-500">{i + 1}</td>
//                   <td className="px-3 py-3 text-[#151C26]">{label(c.rawMaterial)}</td>
//                   <td className="px-3 py-3 text-right font-bold text-[#151C26]">{c.quantity}</td>
//                   <td className="px-3 py-3 text-[#151C26]">{c.uom}</td>
//                 </tr>
//               ))}
//             </tbody>
//           </table>
//         </div>
//       </Card>

//       <div className="flex justify-end">
//         <button type="button" onClick={onClose} className="px-6 py-2.5 text-sm bg-white border border-gray-300 rounded-lg text-gray-600 hover:bg-gray-100">Close</button>
//       </div>
//     </div>
//   </Modal>
// );

// export default function BomMaster() {
//   const [search, setSearch] = useState('');
//   const [query, setQuery] = useState({ search: '', status: '', page: 1, limit: 5 });
//   const [result, setResult] = useState({ data: [], total: 0, totalPages: 1 });
//   const [lists, setLists] = useState({ products: [], materials: [], uoms: [] });
//   const [listsLoading, setListsLoading] = useState(false);
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState('');
//   const [form, setForm] = useState(null);
//   const [errors, setErrors] = useState({});
//   const [saveError, setSaveError] = useState('');
//   const [saving, setSaving] = useState(false);
//   const [openActionId, setOpenActionId] = useState(null);
//   const [viewRow, setViewRow] = useState(null);
//   const [selected, setSelected] = useState([]);

//   useEffect(() => { setSelected([]); }, [result]);

//   // Close action menu on outside click
//   useEffect(() => {
//     const handleClickOutside = (e) => {
//       if (!e.target.closest('[data-action-menu]')) setOpenActionId(null);
//     };
//     document.addEventListener('mousedown', handleClickOutside);
//     return () => document.removeEventListener('mousedown', handleClickOutside);
//   }, []);

//   // Search after the user stops typing
//   useEffect(() => {
//     const t = setTimeout(() => {
//       setQuery((q) => (q.search === search.trim() ? q : { ...q, search: search.trim(), page: 1 }));
//     }, 400);
//     return () => clearTimeout(t);
//   }, [search]);

//   // Server-side search, filter and pagination
//   const load = useCallback(async (signal) => {
//     setLoading(true);
//     setError('');
//     try {
//       const { data: res } = await axios.get(API, { ...authConfig(), params: query, signal });
//       const { total, totalPages } = res.pagination;
//       // After deleting the last record of a page, go back one page
//       if (query.page > totalPages) setQuery((q) => ({ ...q, page: totalPages }));
//       else setResult({ data: res.data, total, totalPages });
//     } catch (err) {
//       if (signal?.aborted) return;
//       setError(errorText(err, 'Error loading BOMs'));
//     }
//     if (!signal?.aborted) setLoading(false);
//   }, [query]);

//   useEffect(() => {
//     const controller = new AbortController();
//     load(controller.signal);
//     return () => controller.abort();
//   }, [load]);

//   const loadLists = async () => {
//     const sources = [['products', 'product'], ['materials', 'raw-material'], ['uoms', 'uom']];
//     setListsLoading(true);
//     const results = await Promise.allSettled(sources.map(([, path]) => fetchAll(path)));
//     const next = {};
//     const failed = [];
//     results.forEach((r, i) => {
//       const [key, path] = sources[i];
//       if (r.status === 'fulfilled') next[key] = r.value;
//       else failed.push(`${path}: ${errorText(r.reason, 'error')}`);
//     });
//     setLists((prev) => ({ ...prev, ...next }));
//     setListsLoading(false);
//     if (failed.length) setSaveError(`Could not load ${failed.join(', ')}`);
//   };

//   const openForm = (row) => {
//     setErrors({});
//     setSaveError('');
//     setOpenActionId(null);
//     setForm(
//       row
//         ? {
//             _id: row._id,
//             product: row.product?._id || '',
//             version: row.version,
//             effectiveDate: row.effectiveDate?.slice(0, 10) || '',
//             baseQuantity: String(row.baseQuantity || 1),
//             remarks: row.remarks || '',
//             status: row.status,
//             components: row.components.map((c) => ({
//               rawMaterial: c.rawMaterial?._id || '',
//               quantity: String(c.quantity),
//               uom: c.uom
//             }))
//           }
//         : { ...EMPTY_FORM, components: [{ ...EMPTY_LINE }] }
//     );
//     loadLists();
//   };

//   const change = (key, value) => {
//     setForm((f) => ({ ...f, [key]: value }));
//     setErrors((prev) => ({ ...prev, [key]: undefined }));
//   };

//   const changeLine = (index, patch) => {
//     setForm((f) => ({ ...f, components: f.components.map((line, i) => (i === index ? { ...line, ...patch } : line)) }));
//     setErrors((prev) => {
//       const next = { ...prev };
//       Object.keys(patch).forEach((key) => delete next[`${key}-${index}`]);
//       return next;
//     });
//   };

//   const removeLine = (index) => {
//     change('components', form.components.filter((_, i) => i !== index));
//     setErrors({});
//   };

//   const save = async (e) => {
//     e.preventDefault();
//     const found = validate(form, lists.materials);
//     setErrors(found);
//     setSaveError('');
//     if (Object.values(found).some(Boolean)) return;

//     setSaving(true);
//     try {
//       const { _id, ...payload } = form;
//       payload.version = payload.version.trim();
//       payload.remarks = payload.remarks.trim();
//       payload.baseQuantity = Number(payload.baseQuantity);
//       payload.components = payload.components.map((c) => ({ ...c, quantity: Number(c.quantity) }));
//       if (_id) await axios.put(`${API}/${_id}`, payload, authConfig());
//       else await axios.post(API, payload, authConfig());
//       setForm(null);
//       await load();
//     } catch (err) {
//       setSaveError(errorText(err, 'Error saving BOM'));
//     } finally {
//       setSaving(false);
//     }
//   };

//   const remove = async (row) => {
//     setOpenActionId(null);
//     if (!window.confirm(`Delete BOM ${row.version} of "${label(row.product)}"?`)) return;
//     try {
//       await axios.delete(`${API}/${row._id}`, authConfig());
//       await load();
//     } catch (err) {
//       setError(errorText(err, 'Error deleting BOM'));
//     }
//   };

//   // Active records, plus the one already saved on this BOM
//   const options = (items, selectedId) => items.filter((x) => x.status !== 'Inactive' || x._id === selectedId);
//   const unitNames = () => [...new Set(lists.uoms.filter((u) => u.status !== 'Inactive').map((u) => u.name).filter(Boolean))];

//   const goTo = (page) => setQuery((q) => ({ ...q, page }));
//   const allSelected = result.data.length > 0 && selected.length === result.data.length;
//   const toggleAll = () => setSelected(allSelected ? [] : result.data.map((r) => r._id));
//   const toggleRow = (id) =>
//     setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

//   return (
//     <div className="p-6 bg-[#F8FFFC] min-h-screen" style={FONT}>
//       <div className="mb-6">
//         <h1 className="text-2xl font-bold text-[#151C26]">Bill of Materials</h1>
//         <p className="text-sm text-gray-600 mt-1">
//           Map products to raw materials with quantities, units, version and effective date
//         </p>
//       </div>

//       <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6 flex flex-wrap items-center justify-between gap-4">
//         <div className="flex flex-wrap items-center gap-4 flex-1">
//           <div className="relative flex-1 min-w-[240px] max-w-xl">
//             <input
//               type="text"
//               placeholder="Search by product, raw material, version..."
//               value={search}
//               onChange={(e) => setSearch(e.target.value)}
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
//           <span className="text-xl leading-none">+</span> Add BOM
//         </button>
//       </div>

//       {error && <p role="alert" className="mb-4 p-3 rounded-lg bg-red-50 text-red-800 text-sm">{error}</p>}

//       <div className="bg-white rounded-xl shadow-sm border border-gray-200">
//         <table className="w-full text-sm text-left">
//           <thead>
//             <tr className="bg-[#063C3F] text-white">
//               <th className="px-6 py-5 w-20 rounded-tl-xl">
//                 <input
//                   type="checkbox" aria-label="Select all" checked={allSelected}
//                   ref={(el) => { if (el) el.indeterminate = selected.length > 0 && !allSelected; }}
//                   onChange={toggleAll} className={checkboxClass}
//                 />
//               </th>
//               {[['Product', 'w-[20%]'], ['Version', 'w-[17%]'], ['Effective Date', 'w-[17%]'], ['Components', 'w-[15%]'], ['Status', 'w-[13%]']].map(([h, width]) => (
//                 <th key={h} className={`px-3 py-5 font-bold ${width}`}>{h}</th>
//               ))}
//               <th className="px-6 py-5 font-bold text-center rounded-tr-xl">Actions</th>
//             </tr>
//           </thead>
//           <tbody>
//             {loading || result.data.length === 0 ? (
//               <tr>
//                 <td colSpan={7} className="p-10 text-center text-gray-400">
//                   {loading ? 'Loading...' : 'No records found'}
//                 </td>
//               </tr>
//             ) : (
//               result.data.map((row) => (
//                 <tr key={row._id} className="border-b border-gray-200 hover:bg-gray-50 transition">
//                   <td className="px-6 py-5">
//                     <input
//                       type="checkbox" aria-label={`Select ${label(row.product)} ${row.version}`}
//                       checked={selected.includes(row._id)}
//                       onChange={() => toggleRow(row._id)} className={checkboxClass}
//                     />
//                   </td>
//                   <td className="px-3 py-5 font-bold text-[#151C26]">{label(row.product)}</td>
//                   <td className="px-3 py-5 text-[#151C26]">{row.version}</td>
//                   <td className="px-3 py-5 text-[#151C26]">{showDate(row.effectiveDate)}</td>
//                   <td className="px-3 py-5 text-[#151C26]">{row.components.length}</td>
//                   <td className="px-3 py-5"><span className={statusClass(row.status)}>{row.status}</span></td>
//                   <td className="px-6 py-5 text-center relative">
//                     <button
//                       data-action-menu
//                       onClick={() => setOpenActionId(openActionId === row._id ? null : row._id)}
//                       aria-label="Actions" className="px-2 text-xl font-bold text-gray-600 rounded-md hover:bg-gray-100"
//                     >⋮</button>
//                     {openActionId === row._id && (
//                       <div data-action-menu className="absolute right-6 top-14 text-left w-40 bg-white rounded-lg shadow-lg border border-gray-200 z-50 py-1">
//                         <button onClick={() => { setViewRow(row); setOpenActionId(null); }} className={`${menuItem} text-gray-700`}>View Details</button>
//                         <button onClick={() => openForm(row)} className={`${menuItem} text-gray-700`}>Edit</button>
//                         <button onClick={() => remove(row)} className={`${menuItem} text-red-600`}>Delete</button>
//                       </div>
//                     )}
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

//       {viewRow && <ViewDetails row={viewRow} onClose={() => setViewRow(null)} />}

//       {form && (
//         <Modal title={form._id ? 'Edit Bill of Materials' : 'Add New Bill of Materials'} onClose={() => setForm(null)}>
//           <form onSubmit={save} noValidate>
//             {saveError && <p role="alert" className="mb-4 p-3 rounded-lg bg-red-50 text-red-800 text-sm">{saveError}</p>}
//             {listsLoading && <p role="status" className="mb-3 text-xs text-gray-500">Loading products and raw materials...</p>}

//             <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
//               <h3 className={`${sectionClass} sm:col-span-2`}>Basic details</h3>

//               <label className="block text-sm font-medium text-gray-700 sm:col-span-2">
//                 <span className="block mb-1">Product *</span>
//                 <select value={form.product} onChange={(e) => change('product', e.target.value)} className={fieldClass(errors.product)}>
//                   <option value="">Select Product</option>
//                   {options(lists.products, form.product).map((p) => <option key={p._id} value={p._id}>{label(p)}</option>)}
//                 </select>
//                 <ErrorText text={errors.product} />
//               </label>

//               <label className="block text-sm font-medium text-gray-700">
//                 <span className="block mb-1">Version *</span>
//                 <input value={form.version} maxLength={10} placeholder="e.g., V1" onChange={(e) => change('version', e.target.value.toUpperCase())} className={fieldClass(errors.version)} />
//                 <ErrorText text={errors.version} />
//               </label>

//               <label className="block text-sm font-medium text-gray-700">
//                 <span className="block mb-1">Effective Date *</span>
//                 <input type="date" min="2000-01-01" max="2100-12-31" value={form.effectiveDate} onChange={(e) => change('effectiveDate', e.target.value)} className={fieldClass(errors.effectiveDate)} />
//                 <ErrorText text={errors.effectiveDate} />
//               </label>

//               <label className="block text-sm font-medium text-gray-700">
//                 <span className="block mb-1">BOM makes (pieces) *</span>
//                 <input inputMode="numeric" maxLength={7} value={form.baseQuantity} onChange={(e) => change('baseQuantity', e.target.value.replace(/\D/g, ''))} className={fieldClass(errors.baseQuantity)} />
//                 <ErrorText text={errors.baseQuantity} />
//               </label>

//               <label className="block text-sm font-medium text-gray-700">
//                 <span className="block mb-1">Status</span>
//                 <select value={form.status} onChange={(e) => change('status', e.target.value)} className={fieldClass()}>
//                   <option value="Active">Active</option>
//                   <option value="Inactive">Inactive</option>
//                 </select>
//               </label>

//               <label className="block text-sm font-medium text-gray-700 sm:col-span-2">
//                 <span className="block mb-1">Remarks</span>
//                 <textarea rows="2" maxLength={250} placeholder="Optional" value={form.remarks} onChange={(e) => change('remarks', e.target.value)} className={fieldClass()} />
//               </label>
//             </div>

//             <h3 className={`${sectionClass} mt-6 mb-3`}>Raw materials (quantity needed for {form.baseQuantity || 1} piece(s))</h3>
//             <div className="hidden sm:grid grid-cols-[2fr_1fr_1fr_40px] gap-3 mb-1 text-xs font-bold uppercase text-gray-500">
//               <span>Raw Material *</span><span>Quantity *</span><span>UOM *</span><span />
//             </div>

//             {form.components.map((line, i) => {
//               const unit = lists.materials.find((m) => m._id === line.rawMaterial)?.uom;
//               const used = form.components.filter((_, n) => n !== i).map((c) => c.rawMaterial);
//               return (
//                 <div key={i} className="grid grid-cols-1 sm:grid-cols-[2fr_1fr_1fr_40px] gap-3 items-start mb-3">
//                   <div>
//                     <select
//                       aria-label="Raw material" value={line.rawMaterial}
//                       onChange={(e) => changeLine(i, { rawMaterial: e.target.value, uom: lists.materials.find((m) => m._id === e.target.value)?.uom || '' })}
//                       className={fieldClass(errors[`rawMaterial-${i}`])}
//                     >
//                       <option value="">Select Raw Material</option>
//                       {options(lists.materials, line.rawMaterial).map((m) => (
//                         <option key={m._id} value={m._id} disabled={used.includes(m._id)}>{label(m)}</option>
//                       ))}
//                     </select>
//                     <ErrorText text={errors[`rawMaterial-${i}`]} />
//                   </div>

//                   <div>
//                     <input
//                       type="text" inputMode="decimal" aria-label="Quantity" placeholder="Quantity" maxLength={11}
//                       value={line.quantity}
//                       onChange={(e) => changeLine(i, { quantity: e.target.value.replace(/[^\d.]/g, '') })}
//                       className={fieldClass(errors[`quantity-${i}`])}
//                     />
//                     <ErrorText text={errors[`quantity-${i}`]} />
//                   </div>

//                   <div>
//                     {/* Unit comes from the raw material. A list is shown only if the material has none */}
//                     {line.rawMaterial && !unit ? (
//                       <select aria-label="Unit of measure" value={line.uom} onChange={(e) => changeLine(i, { uom: e.target.value })} className={fieldClass(errors[`uom-${i}`])}>
//                         <option value="">Select UOM</option>
//                         {[...new Set([...unitNames(), line.uom].filter(Boolean))].map((u) => <option key={u} value={u}>{u}</option>)}
//                       </select>
//                     ) : (
//                       <input readOnly aria-label="Unit of measure" placeholder="Auto" value={line.uom} className={fieldClass(errors[`uom-${i}`], 'bg-gray-100')} />
//                     )}
//                     <ErrorText text={errors[`uom-${i}`]} />
//                     {unit && line.uom !== unit && (
//                       <button type="button" onClick={() => changeLine(i, { uom: unit })} className="mt-1 text-xs font-semibold text-[#0A5C60] underline">Use {unit}</button>
//                     )}
//                   </div>

//                   <button
//                     type="button" aria-label="Remove line" disabled={form.components.length === 1}
//                     onClick={() => removeLine(i)}
//                     className="h-[42px] text-xl text-red-600 border border-gray-300 rounded-lg hover:bg-red-50 disabled:opacity-30"
//                   >×</button>
//                 </div>
//               );
//             })}

//             <button type="button" onClick={() => change('components', [...form.components, { ...EMPTY_LINE }])} className="px-4 py-2 text-sm font-semibold text-[#0A5C60] border border-dashed border-[#0A5C60] rounded-lg hover:bg-[#F8FFFC]">
//               + Add Raw Material
//             </button>

//             <div className="flex justify-end gap-3 pt-5">
//               <button type="button" onClick={() => setForm(null)} className="px-5 py-2.5 text-sm border border-gray-300 rounded-lg text-gray-600 hover:bg-gray-50">
//                 Cancel
//               </button>
//               <button type="submit" disabled={saving || listsLoading} className={`${primaryBtn} px-5 py-2.5`}>
//                 {saving ? 'Saving...' : form._id ? 'Update' : 'Save'}
//               </button>
//             </div>
//           </form>
//         </Modal>
//       )}
//     </div>
//   );
// }

import React, { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import axios from 'axios';
import BASE_URL from '../../../config/Config';

const FONT = { fontFamily: 'Roboto, Helvetica, Arial, sans-serif' };

const ROOT = `${BASE_URL}/api/order-flow`;
const API = `${ROOT}/bom`;
const authConfig = () => ({ headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } });

const EMPTY_LINE = { rawMaterial: '', quantity: '', uom: '' };
const EMPTY_FORM = { product: '', version: 'V1', effectiveDate: '', baseQuantity: '1', remarks: '', status: 'Active' };
const PAGE_SIZES = [5, 10, 25, 50];

const inputClass = 'w-full border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-[#0A5C60]';
const checkboxClass = 'w-[18px] h-[18px] align-middle cursor-pointer accent-[#0A5C60]';
const primaryBtn = 'bg-[#063C3F] text-white rounded-lg text-sm font-semibold hover:bg-[#0A5C60] transition disabled:opacity-50';
const sectionClass = 'text-sm font-bold text-[#0A5C60]';
const menuItem = 'w-full text-left px-4 py-2.5 text-sm hover:bg-gray-50';
const fieldClass = (error, extra = 'bg-white') => `${inputClass} ${error ? 'border-red-500' : 'border-gray-300'} ${extra}`;
const statusClass = (status) =>
  `px-3 py-1 rounded-full text-xs font-medium ${status === 'Active' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`;

const label = (item) => (item ? [item.code, item.name].filter(Boolean).join(' - ') : '-');
const showDate = (d) => (d ? new Date(d).toLocaleDateString('en-GB', { timeZone: 'UTC' }) : '-');

// Show the message sent by the server, not "Request failed with status code 409"
const errorText = (err, fallback) =>
  (err.response?.data?.message || err.message || fallback).replace(/^.*?[Vv]alidation failed: /, '');

async function fetchAll(path) {
  const all = [];
  let page = 1;
  let total = 0;
  let rows = [];
  do {
    const { data: res } = await axios.get(`${ROOT}/${path}`, { ...authConfig(), params: { page, limit: 100 } });
    rows = res.data || res.rows;
    if (!Array.isArray(rows)) throw new Error('unexpected response format');
    all.push(...rows);
    total = res.pagination?.total ?? res.total ?? all.length;
    page += 1;
  } while (rows.length && all.length < total);
  return all;
}

const validate = (form, materials) => {
  const errors = {};
  if (!form.product) errors.product = 'Select a product';

  if (!form.version.trim()) errors.version = 'This field is required';
  else if (!/^[A-Z0-9][A-Z0-9._-]{0,9}$/.test(form.version.trim())) errors.version = 'Use up to 10 characters, e.g. V1 or V2.1';

  const year = Number(form.effectiveDate.slice(0, 4));
  if (!form.effectiveDate) errors.effectiveDate = 'This field is required';
  else if (!(year >= 2000 && year <= 2100)) errors.effectiveDate = 'Enter a valid date';

  const makes = String(form.baseQuantity).trim();
  if (!/^[1-9]\d*$/.test(makes) || Number(makes) > 1000000) errors.baseQuantity = 'Enter a whole number, 1 or more';

  form.components.forEach((line, i) => {
    const quantity = String(line.quantity).trim();
    const unit = materials.find((m) => m._id === line.rawMaterial)?.uom;

    if (!line.rawMaterial) errors[`rawMaterial-${i}`] = 'Select a raw material';
    else if (form.components.findIndex((c) => c.rawMaterial === line.rawMaterial) !== i) {
      errors[`rawMaterial-${i}`] = 'Already added above';
    }

    if (!quantity) errors[`quantity-${i}`] = 'Enter a quantity';
    else if (!/^(\d+(\.\d{0,3})?|\.\d{1,3})$/.test(quantity)) errors[`quantity-${i}`] = 'Numbers only, up to 3 decimals';
    else if (!(Number(quantity) > 0 && Number(quantity) <= 1000000)) errors[`quantity-${i}`] = 'Must be above 0, max 1000000';

    if (!line.uom) errors[`uom-${i}`] = 'Unit is required';
    else if (unit && line.uom !== unit) errors[`uom-${i}`] = `Must be ${unit}. Check the quantity too.`;
  });
  return errors;
};

const ErrorText = ({ text }) => (text ? <span className="block mt-1 text-xs font-normal text-red-600">{text}</span> : null);

// Popup is rendered in body so that the navbar does not cover it
const Modal = ({ title, onClose, children }) =>
  createPortal(
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center" style={{ ...FONT, zIndex: 9999, padding: '88px 16px 16px' }}>
      <div role="dialog" aria-modal="true" aria-label={title} className="bg-white rounded-2xl shadow-xl w-full max-w-3xl max-h-full flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <h2 className="text-xl font-bold text-[#151C26]">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="text-2xl leading-none text-gray-400 hover:text-gray-600">×</button>
        </div>
        <div className="p-6 overflow-y-auto min-h-0">{children}</div>
      </div>
    </div>,
    document.body
  );

const Card = ({ title, badge, children }) => (
  <section className="bg-white border border-gray-200 rounded-xl shadow-sm p-5">
    <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
      <h3 className="text-base font-bold text-[#063C3F]">{title}</h3>
      {badge}
    </div>
    {children}
  </section>
);

const Details = ({ items }) => (
  <dl className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-4">
    {items.map(([name, value, wide]) => (
      <div key={name} className={`min-w-0 ${wide ? 'col-span-2 sm:col-span-3' : ''}`}>
        <dt className="text-xs font-bold uppercase tracking-wide text-gray-500">{name}</dt>
        <dd className="mt-1.5 break-words text-[#151C26]">{value || '-'}</dd>
      </div>
    ))}
  </dl>
);

const ViewDetails = ({ row, onClose }) => (
  <Modal title="BOM Details" onClose={onClose}>
    <div className="-m-6 p-6 bg-[#F8FFFC] space-y-4">
      <Card title="Basic Information" badge={<span className={statusClass(row.status)}>{row.status}</span>}>
        <Details
          items={[
            ['Product', label(row.product), true],
            ['Version', row.version],
            ['Effective Date', showDate(row.effectiveDate)],
            ['Product Category', row.product?.category],
            ['BOM makes (How many products?)', row.baseQuantity || 1],
            ['Remarks', row.remarks, true]
          ]}
        />
      </Card>

      <Card title={`Raw Materials (${row.components.length})`} badge={<span className="text-xs text-gray-500">Quantity to make {row.baseQuantity || 1} product(s)</span>}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="bg-[#063C3F] text-white">
                <th className="px-3 py-3 w-14">#</th>
                <th className="px-3 py-3">Raw Material</th>
                <th className="px-3 py-3 text-right">Quantity</th>
                <th className="px-3 py-3">UOM</th>
              </tr>
            </thead>
            <tbody>
              {row.components.map((c, i) => (
                <tr key={i} className="border-b border-gray-200">
                  <td className="px-3 py-3 text-gray-500">{i + 1}</td>
                  <td className="px-3 py-3 text-[#151C26]">{label(c.rawMaterial)}</td>
                  <td className="px-3 py-3 text-right font-bold text-[#151C26]">{c.quantity}</td>
                  <td className="px-3 py-3 text-[#151C26]">{c.uom}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="flex justify-end">
        <button type="button" onClick={onClose} className="px-6 py-2.5 text-sm bg-white border border-gray-300 rounded-lg text-gray-600 hover:bg-gray-100">Close</button>
      </div>
    </div>
  </Modal>
);

export default function BomMaster() {
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState({ search: '', status: '', page: 1, limit: 5 });
  const [result, setResult] = useState({ data: [], total: 0, totalPages: 1 });
  const [lists, setLists] = useState({ products: [], materials: [], uoms: [] });
  const [listsLoading, setListsLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);
  const [openActionId, setOpenActionId] = useState(null);
  const [viewRow, setViewRow] = useState(null);
  const [selected, setSelected] = useState([]);
  const [deleteRow, setDeleteRow] = useState(null);
  const [deleteError, setDeleteError] = useState('');
  const [deleting, setDeleting] = useState(false);

  useEffect(() => { setSelected([]); }, [result]);

  // Close action menu on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (!e.target.closest('[data-action-menu]')) setOpenActionId(null);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Search after the user stops typing
  useEffect(() => {
    const t = setTimeout(() => {
      setQuery((q) => (q.search === search.trim() ? q : { ...q, search: search.trim(), page: 1 }));
    }, 400);
    return () => clearTimeout(t);
  }, [search]);

  // Server-side search, filter and pagination
  const load = useCallback(async (signal) => {
    setLoading(true);
    setError('');
    try {
      const { data: res } = await axios.get(API, { ...authConfig(), params: query, signal });
      const { total, totalPages } = res.pagination;
      // After deleting the last record of a page, go back one page
      if (query.page > totalPages) setQuery((q) => ({ ...q, page: totalPages }));
      else setResult({ data: res.data, total, totalPages });
    } catch (err) {
      if (signal?.aborted) return;
      setError(errorText(err, 'Error loading BOMs'));
    }
    if (!signal?.aborted) setLoading(false);
  }, [query]);

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load]);

  const loadLists = async () => {
    const sources = [['products', 'product'], ['materials', 'raw-material'], ['uoms', 'uom']];
    setListsLoading(true);
    const results = await Promise.allSettled(sources.map(([, path]) => fetchAll(path)));
    const next = {};
    const failed = [];
    results.forEach((r, i) => {
      const [key, path] = sources[i];
      if (r.status === 'fulfilled') next[key] = r.value;
      else failed.push(`${path}: ${errorText(r.reason, 'error')}`);
    });
    setLists((prev) => ({ ...prev, ...next }));
    setListsLoading(false);
    if (failed.length) setSaveError(`Could not load ${failed.join(', ')}`);
  };

  const openForm = (row) => {
    setErrors({});
    setSaveError('');
    setOpenActionId(null);
    setForm(
      row
        ? {
            _id: row._id,
            product: row.product?._id || '',
            version: row.version,
            effectiveDate: row.effectiveDate?.slice(0, 10) || '',
            baseQuantity: String(row.baseQuantity || 1),
            remarks: row.remarks || '',
            status: row.status,
            components: row.components.map((c) => ({
              rawMaterial: c.rawMaterial?._id || '',
              quantity: String(c.quantity),
              uom: c.uom
            }))
          }
        : { ...EMPTY_FORM, components: [{ ...EMPTY_LINE }] }
    );
    loadLists();
  };

  const change = (key, value) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const changeLine = (index, patch) => {
    setForm((f) => ({ ...f, components: f.components.map((line, i) => (i === index ? { ...line, ...patch } : line)) }));
    setErrors((prev) => {
      const next = { ...prev };
      Object.keys(patch).forEach((key) => delete next[`${key}-${index}`]);
      return next;
    });
  };

  const removeLine = (index) => {
    change('components', form.components.filter((_, i) => i !== index));
    setErrors({});
  };

  const save = async (e) => {
    e.preventDefault();
    const found = validate(form, lists.materials);
    setErrors(found);
    setSaveError('');
    if (Object.values(found).some(Boolean)) return;

    setSaving(true);
    try {
      const { _id, ...payload } = form;
      payload.version = payload.version.trim();
      payload.remarks = payload.remarks.trim();
      payload.baseQuantity = Number(payload.baseQuantity);
      payload.components = payload.components.map((c) => ({ ...c, quantity: Number(c.quantity) }));
      if (_id) await axios.put(`${API}/${_id}`, payload, authConfig());
      else await axios.post(API, payload, authConfig());
      setForm(null);
      await load();
    } catch (err) {
      setSaveError(errorText(err, 'Error saving BOM'));
    } finally {
      setSaving(false);
    }
  };

  const askDelete = (row) => {
    setOpenActionId(null);
    setDeleteError('');
    setDeleteRow(row);
  };

  const remove = async () => {
    setDeleting(true);
    try {
      await axios.delete(`${API}/${deleteRow._id}`, authConfig());
      setDeleteRow(null);
      await load();
    } catch (err) {
      setDeleteError(errorText(err, 'Error deleting BOM'));
    } finally {
      setDeleting(false);
    }
  };

  // Active records, plus the one already saved on this BOM
  const options = (items, selectedId) => items.filter((x) => x.status !== 'Inactive' || x._id === selectedId);
  const unitNames = () => [...new Set(lists.uoms.filter((u) => u.status !== 'Inactive').map((u) => u.name).filter(Boolean))];

  const goTo = (page) => setQuery((q) => ({ ...q, page }));
  const allSelected = result.data.length > 0 && selected.length === result.data.length;
  const toggleAll = () => setSelected(allSelected ? [] : result.data.map((r) => r._id));
  const toggleRow = (id) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  return (
    <div className="p-6 bg-[#F8FFFC] min-h-screen" style={FONT}>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-[#151C26]">Bill of Materials</h1>
        <p className="text-sm text-gray-600 mt-1">
          Map products to raw materials with quantities, units, version and effective date
        </p>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4 flex-1">
          <div className="relative flex-1 min-w-[240px] max-w-xl">
            <input
              type="text"
              placeholder="Search by product, raw material, version..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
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

      {error && <p role="alert" className="mb-4 p-3 rounded-lg bg-red-50 text-red-800 text-sm">{error}</p>}

      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        <table className="w-full text-sm text-left">
          <thead>
            <tr className="bg-[#063C3F] text-white">
              <th className="px-6 py-5 w-20 rounded-tl-xl">
                <input
                  type="checkbox" aria-label="Select all" checked={allSelected}
                  ref={(el) => { if (el) el.indeterminate = selected.length > 0 && !allSelected; }}
                  onChange={toggleAll} className={checkboxClass}
                />
              </th>
              {[['Product', 'w-[20%]'], ['Version', 'w-[17%]'], ['Effective Date', 'w-[17%]'], ['Components', 'w-[15%]'], ['Status', 'w-[13%]']].map(([h, width]) => (
                <th key={h} className={`px-3 py-5 font-bold ${width}`}>{h}</th>
              ))}
              <th className="px-6 py-5 font-bold text-center rounded-tr-xl">Actions</th>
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
                      type="checkbox" aria-label={`Select ${label(row.product)} ${row.version}`}
                      checked={selected.includes(row._id)}
                      onChange={() => toggleRow(row._id)} className={checkboxClass}
                    />
                  </td>
                  <td className="px-3 py-5 font-bold text-[#151C26]">{label(row.product)}</td>
                  <td className="px-3 py-5 text-[#151C26]">{row.version}</td>
                  <td className="px-3 py-5 text-[#151C26]">{showDate(row.effectiveDate)}</td>
                  <td className="px-3 py-5 text-[#151C26]">{row.components.length}</td>
                  <td className="px-3 py-5"><span className={statusClass(row.status)}>{row.status}</span></td>
                  <td className="px-6 py-5 text-center relative">
                    <button
                      data-action-menu
                      onClick={() => setOpenActionId(openActionId === row._id ? null : row._id)}
                      aria-label="Actions" className="px-2 text-xl font-bold text-gray-600 rounded-md hover:bg-gray-100"
                    >⋮</button>
                    {openActionId === row._id && (
                      <div data-action-menu className="absolute right-6 top-14 text-left w-40 bg-white rounded-lg shadow-lg border border-gray-200 z-50 py-1">
                        <button onClick={() => { setViewRow(row); setOpenActionId(null); }} className={`${menuItem} text-gray-700`}>View Details</button>
                        <button onClick={() => openForm(row)} className={`${menuItem} text-gray-700`}>Edit</button>
                        <button onClick={() => askDelete(row)} className={`${menuItem} text-red-600`}>Delete</button>
                      </div>
                    )}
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

      {viewRow && <ViewDetails row={viewRow} onClose={() => setViewRow(null)} />}

      {form && (
        <Modal title={form._id ? 'Edit Bill of Materials' : 'Add New Bill of Materials'} onClose={() => setForm(null)}>
          <form onSubmit={save} noValidate>
            {saveError && <p role="alert" className="mb-4 p-3 rounded-lg bg-red-50 text-red-800 text-sm">{saveError}</p>}
            {listsLoading && <p role="status" className="mb-3 text-xs text-gray-500">Loading products and raw materials...</p>}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <h3 className={`${sectionClass} sm:col-span-2`}>Basic details</h3>

              <label className="block text-sm font-medium text-gray-700 sm:col-span-2">
                <span className="block mb-1">Product *</span>
                <select value={form.product} onChange={(e) => change('product', e.target.value)} className={fieldClass(errors.product)}>
                  <option value="">Select Product</option>
                  {options(lists.products, form.product).map((p) => <option key={p._id} value={p._id}>{label(p)}</option>)}
                </select>
                <ErrorText text={errors.product} />
              </label>

              <label className="block text-sm font-medium text-gray-700">
                <span className="block mb-1">Version *</span>
                <input value={form.version} maxLength={10} placeholder="e.g., V1" onChange={(e) => change('version', e.target.value.toUpperCase())} className={fieldClass(errors.version)} />
                <ErrorText text={errors.version} />
              </label>

              <label className="block text-sm font-medium text-gray-700">
                <span className="block mb-1">Effective Date *</span>
                <input type="date" min="2000-01-01" max="2100-12-31" value={form.effectiveDate} onChange={(e) => change('effectiveDate', e.target.value)} className={fieldClass(errors.effectiveDate)} />
                <ErrorText text={errors.effectiveDate} />
              </label>

              <label className="block text-sm font-medium text-gray-700">
                <span className="block mb-1">BOM makes (How many products?) *</span>
                <input inputMode="numeric" maxLength={7} value={form.baseQuantity} onChange={(e) => change('baseQuantity', e.target.value.replace(/\D/g, ''))} className={fieldClass(errors.baseQuantity)} />
                <ErrorText text={errors.baseQuantity} />
              </label>

              <label className="block text-sm font-medium text-gray-700">
                <span className="block mb-1">Status</span>
                <select value={form.status} onChange={(e) => change('status', e.target.value)} className={fieldClass()}>
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </label>

              <label className="block text-sm font-medium text-gray-700 sm:col-span-2">
                <span className="block mb-1">Remarks</span>
                <textarea rows="2" maxLength={250} placeholder="Optional" value={form.remarks} onChange={(e) => change('remarks', e.target.value)} className={fieldClass()} />
              </label>
            </div>

            <h3 className={`${sectionClass} mt-6 mb-3`}>Raw materials needed to make {form.baseQuantity || 1} product(s)</h3>
            <div className="hidden sm:grid grid-cols-[2fr_1fr_1fr_40px] gap-3 mb-1 text-xs font-bold uppercase text-gray-500">
              <span>Raw Material *</span><span>Quantity *</span><span>UOM *</span><span />
            </div>

            {form.components.map((line, i) => {
              const unit = lists.materials.find((m) => m._id === line.rawMaterial)?.uom;
              const used = form.components.filter((_, n) => n !== i).map((c) => c.rawMaterial);
              return (
                <div key={i} className="grid grid-cols-1 sm:grid-cols-[2fr_1fr_1fr_40px] gap-3 items-start mb-3">
                  <div>
                    <select
                      aria-label="Raw material" value={line.rawMaterial}
                      onChange={(e) => changeLine(i, { rawMaterial: e.target.value, uom: lists.materials.find((m) => m._id === e.target.value)?.uom || '' })}
                      className={fieldClass(errors[`rawMaterial-${i}`])}
                    >
                      <option value="">Select Raw Material</option>
                      {options(lists.materials, line.rawMaterial).map((m) => (
                        <option key={m._id} value={m._id} disabled={used.includes(m._id)}>{label(m)}</option>
                      ))}
                    </select>
                    <ErrorText text={errors[`rawMaterial-${i}`]} />
                  </div>

                  <div>
                    <input
                      type="text" inputMode="decimal" aria-label="Quantity" placeholder="Quantity" maxLength={11}
                      value={line.quantity}
                      onChange={(e) => changeLine(i, { quantity: e.target.value.replace(/[^\d.]/g, '') })}
                      className={fieldClass(errors[`quantity-${i}`])}
                    />
                    <ErrorText text={errors[`quantity-${i}`]} />
                  </div>

                  <div>
                    {/* Unit comes from the raw material. A list is shown only if the material has none */}
                    {line.rawMaterial && !unit ? (
                      <select aria-label="Unit of measure" value={line.uom} onChange={(e) => changeLine(i, { uom: e.target.value })} className={fieldClass(errors[`uom-${i}`])}>
                        <option value="">Select UOM</option>
                        {[...new Set([...unitNames(), line.uom].filter(Boolean))].map((u) => <option key={u} value={u}>{u}</option>)}
                      </select>
                    ) : (
                      <input readOnly aria-label="Unit of measure" placeholder="Auto" value={line.uom} className={fieldClass(errors[`uom-${i}`], 'bg-gray-100')} />
                    )}
                    <ErrorText text={errors[`uom-${i}`]} />
                    {unit && line.uom !== unit && (
                      <button type="button" onClick={() => changeLine(i, { uom: unit })} className="mt-1 text-xs font-semibold text-[#0A5C60] underline">Use {unit}</button>
                    )}
                  </div>

                  <button
                    type="button" aria-label="Remove line" disabled={form.components.length === 1}
                    onClick={() => removeLine(i)}
                    className="h-[42px] text-xl text-red-600 border border-gray-300 rounded-lg hover:bg-red-50 disabled:opacity-30"
                  >×</button>
                </div>
              );
            })}

            <button type="button" onClick={() => change('components', [...form.components, { ...EMPTY_LINE }])} className="px-4 py-2 text-sm font-semibold text-[#0A5C60] border border-dashed border-[#0A5C60] rounded-lg hover:bg-[#F8FFFC]">
              + Add Raw Material
            </button>

            <div className="flex justify-end gap-3 pt-5">
              <button type="button" onClick={() => setForm(null)} className="px-5 py-2.5 text-sm border border-gray-300 rounded-lg text-gray-600 hover:bg-gray-50">
                Cancel
              </button>
              <button type="submit" disabled={saving || listsLoading} className={`${primaryBtn} px-5 py-2.5`}>
                {saving ? 'Saving...' : form._id ? 'Update' : 'Save'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {deleteRow && (
        <Modal title="Delete BOM" onClose={() => setDeleteRow(null)}>
          {deleteError && <p role="alert" className="mb-4 p-3 rounded-lg bg-red-50 text-red-800 text-sm">{deleteError}</p>}
          <p className="text-sm text-gray-700">
            Are you sure you want to delete BOM <b>{deleteRow.version}</b> of <b>{label(deleteRow.product)}</b>? This cannot be undone.
          </p>
          <div className="flex justify-end gap-3 pt-6">
            <button type="button" onClick={() => setDeleteRow(null)} className="px-5 py-2.5 text-sm border border-gray-300 rounded-lg text-gray-600 hover:bg-gray-50">
              Cancel
            </button>
            <button type="button" onClick={remove} disabled={deleting} className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-red-600 text-white hover:bg-red-700 disabled:opacity-50">
              {deleting ? 'Deleting...' : 'Delete'}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}

