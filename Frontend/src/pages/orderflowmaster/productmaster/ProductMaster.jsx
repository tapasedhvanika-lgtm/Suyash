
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

// const API = `${BASE_URL}/api/order-flow/product`;
// const UOM_API = `${BASE_URL}/api/order-flow/uom`;
// const EMPTY = { code: '', name: '', category: '', uom: '', status: 'Active', description: '' };
// const CATEGORY = { FG: 'Finished Good', SFG: 'Semi Finished Good' };
// const errorText = (err) =>
//   (err.response?.data?.message || err.message).replace(/^.*?[Vv]alidation failed: /, '');

// const validate = (d) => {
//   const e = {};
//   if (!d.code) e.code = 'Product code is required';
//   else if (!/^PRD-\d{3,}$/.test(d.code)) e.code = 'Code must look like PRD-001';
//   if (d.name.length < 2 || d.name.length > 100) e.name = 'Name must be 2 to 100 characters';
//   if (!d.category) e.category = 'Select a category';
//   if (!d.uom) e.uom = 'Select a unit';
//   if (d.description.length > 250) e.description = 'Use at most 250 characters';
//   return e;
// };

// const VIEW_FIELDS = [
//   { key: 'code', label: 'Product Code' },
//   { key: 'name', label: 'Product Name' },
//   { key: 'category', label: 'Category' },
//   { key: 'uom', label: 'Unit of Measure' },
//   { key: 'description', label: 'Description', wide: true }
// ];
// const control = 'w-full h-[42px] border rounded-lg px-3 text-sm bg-white focus:outline-none focus:border-[#0A5C60]';
// const check = 'w-[18px] h-[18px] align-middle cursor-pointer accent-[#0A5C60]';

// // Label, input and error with the same spacing on every field
// const Field = ({ label, error, wide, children }) => (
//   <label className={`block text-sm font-medium text-gray-700 ${wide ? 'sm:col-span-2' : ''}`}>
//     <span className="block mb-1.5">{label}</span>
//     {children}
//     {error && <span className="block mt-1 text-xs font-normal text-red-600">{error}</span>}
//   </label>
// );

// const ProductMaster = () => {
//   const [rows, setRows] = useState([]);
//   const [uoms, setUoms] = useState([]);
//   const [search, setSearch] = useState('');
//   const [page, setPage] = useState(1);
//   const [limit, setLimit] = useState(5);
//   const [total, setTotal] = useState(0);
//   const [totalPages, setTotalPages] = useState(1);
//   const [selected, setSelected] = useState([]);
//   const [modal, setModal] = useState(null); // 'add' | 'edit' | 'view'
//   const [form, setForm] = useState(EMPTY);
//   const [editId, setEditId] = useState(null);
//   const [errors, setErrors] = useState({});
//   const [saveError, setSaveError] = useState('');
//   const [saving, setSaving] = useState(false);

//   const showError = (err) => alert(errorText(err));

//   useEffect(() => {
//     axios
//       .get(UOM_API, { ...authConfig(), params: { limit: 500, status: 'Active' } })
//       .then(({ data }) => {
//         const list = Array.isArray(data) ? data : data.data || data.rows || [];
//         const names = list
//           .filter((u) => u.status !== 'Inactive')
//           .map((u) => u.name || u.code || u.uomName)
//           .filter(Boolean);
//         setUoms([...new Set(names)]);
//       })
//       .catch(showError);
//   }, []);

//   // Server-side pagination and search
//   const fetchData = useCallback(async () => {
//     try {
//       const { data } = await axios.get(API, { ...authConfig(), params: { page, limit, search: search.trim() } });
//       const list = Array.isArray(data) ? data : data.data || data.rows || [];
//       const count = data.pagination?.total ?? data.total ?? list.length;
//       const pages = data.pagination?.totalPages ?? (Math.ceil(count / limit) || 1);

//       setRows(list);
//       setSelected([]);
//       setTotal(count);
//       setTotalPages(pages);
//       if (page > pages) setPage(pages);
//     } catch (err) {
//       showError(err);
//     }
//   }, [page, limit, search]);

//   useEffect(() => {
//     const timer = setTimeout(fetchData, 300);
//     return () => clearTimeout(timer);
//   }, [fetchData]);

//   const open = (mode, row) => {
//     setErrors({});
//     setSaveError('');
//     setForm(row ? Object.fromEntries(Object.keys(EMPTY).map((k) => [k, row[k] || EMPTY[k]])) : EMPTY);
//     setEditId(row?._id || null);
//     setModal(mode);
//   };

//   const handleSubmit = async (e) => {
//     e.preventDefault();
//     const data = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, v.trim()]));
//     const found = validate(data);
//     setErrors(found);
//     setSaveError('');
//     if (Object.keys(found).length) return;
//     setSaving(true);
//     try {
//       if (editId) await axios.put(`${API}/${editId}`, data, authConfig());
//       else await axios.post(API, data, authConfig());
//       setModal(null);
//       fetchData();
//     } catch (err) {
//       setSaveError(errorText(err));
//     }
//     setSaving(false);
//   };

//   const handleDelete = async (row) => {
//     if (!window.confirm(`Permanently delete product "${row.name}"?`)) return;
//     try {
//       await axios.delete(`${API}/${row._id}`, authConfig());
//       fetchData();
//     } catch (err) {
//       showError(err);
//     }
//   };

//   const view = modal === 'view';
//   const allChecked = rows.length > 0 && selected.length === rows.length;
//   const toggleAll = () => setSelected(allChecked ? [] : rows.map((r) => r._id));
//   const toggleOne = (id) =>
//     setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

//   const deleteSelected = async () => {
//     if (!window.confirm(`Permanently delete ${selected.length} product(s)?`)) return;
//     const results = await Promise.allSettled(selected.map((id) => axios.delete(`${API}/${id}`, authConfig())));
//     const failed = results.filter((r) => r.status === 'rejected');
//     if (failed.length) showError(failed[0].reason);
//     fetchData();
//   };

//   const set = (key) => (e) => {
//     const value = key === 'code' ? e.target.value.toUpperCase() : e.target.value;
//     setForm((f) => ({ ...f, [key]: value }));
//     setErrors((prev) => ({ ...prev, [key]: undefined }));
//   };

//   // Active units, plus the one already saved on this product
//   const unitList = form.uom && !uoms.includes(form.uom) ? [...uoms, form.uom] : uoms;

//   const fieldClass = (key) => `${control} ${errors[key] ? 'border-red-500' : 'border-gray-300'}`;
//   const input = (key, props) => <input {...props} value={form[key]} onChange={set(key)} className={fieldClass(key)} />;
//   const select = (key, options) => (
//     <select value={form[key]} onChange={set(key)} className={fieldClass(key)}>
//       <option value="" disabled>Select</option>
//       {options.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
//     </select>
//   );

//   return (
//     <div className="p-6 bg-[#F8FFFC] min-h-screen" style={FONT}>
//       <h1 className="text-2xl font-bold text-[#151C26]">Product</h1>
//       <p className="text-sm text-gray-600 mt-1 mb-6">Manage semi finished and finished product records</p>

//       <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6 flex flex-wrap items-center gap-4">
//         <div className="relative flex-1 min-w-[240px] max-w-xl">
//           <input aria-label="Search" placeholder="Search by code, name, category..." value={search}
//             onChange={(e) => { setSearch(e.target.value); setPage(1); }} className={`${control} border-gray-300 !pl-11`} />
//           <svg className="w-5 h-5 text-gray-400 absolute left-4 top-[11px]" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
//             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
//           </svg>
//         </div>
//         <div className="ml-auto flex gap-3">
//           {selected.length > 0 && <button type="button" onClick={deleteSelected} className={plainBtn}>Delete ({selected.length})</button>}
//           <button type="button" onClick={() => open('add')} className={`${primaryBtn} px-6 h-[42px]`}>+ Add Product</button>
//         </div>
//       </div>

//       <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-x-auto">
//         <table className="w-full text-sm text-left" style={{ minWidth: 800 }}>
//           <thead>
//             <tr className="bg-[#063C3F] text-white">
//               <th className="px-6 py-5 w-16">
//                 <input type="checkbox" aria-label="Select all" className={check} checked={allChecked} onChange={toggleAll}
//                   ref={(el) => { if (el) el.indeterminate = selected.length > 0 && !allChecked; }} />
//               </th>
//               {[['Code', 'w-[15%]'], ['Name', 'w-[23%]'], ['Category', 'w-[19%]'], ['UOM', 'w-[13%]'], ['Status', 'w-[13%]']].map(([h, width]) => <th key={h} className={`px-3 py-5 ${width}`}>{h}</th>)}
//               <th className="px-6 py-5 w-[11%] text-center">Actions</th>
//             </tr>
//           </thead>
//           <tbody>
//             {!rows.length ? (
//               <tr><td colSpan={7} className="p-10 text-center text-gray-400">No products found</td></tr>
//             ) : rows.map((row) => (
//               <tr key={row._id} className="border-b border-gray-200 hover:bg-gray-50">
//                 <td className="px-6 py-5">
//                   <input type="checkbox" aria-label={`Select ${row.name}`} className={check}
//                     checked={selected.includes(row._id)} onChange={() => toggleOne(row._id)} />
//                 </td>
//                 <td className="px-3 py-5 font-bold text-[#151C26]">{row.code}</td>
//                 <td className="px-3 py-5 break-words">
//                   {row.name}
//                   {row.description && <span className="block text-xs text-gray-400">{row.description}</span>}
//                 </td>
//                 <td className="px-3 py-5">
//                   <span className={`px-3 py-1 rounded-full text-xs font-medium ${row.category === 'SFG' ? 'bg-amber-100 text-amber-800' : 'bg-blue-50 text-blue-700'}`}>
//                     {CATEGORY[row.category]}
//                   </span>
//                 </td>
//                 <td className="px-3 py-5">{row.uom || '-'}</td>
//                 <td className="px-3 py-5">{badge(row.status)}</td>
//                 <td className="px-6 py-5 text-center">
//                   <ActionMenu onView={() => open('view', row)} onEdit={() => open('edit', row)} onDelete={() => handleDelete(row)} />
//                 </td>
//               </tr>
//             ))}
//           </tbody>
//         </table>
//         <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-3 text-xs text-gray-500">
//           <span>Total: {total} record(s){selected.length > 0 && ` | ${selected.length} selected`}</span>
//           <div className="flex items-center gap-3">
//             <label>Rows per page:{' '}
//               <select value={limit} onChange={(e) => { setLimit(Number(e.target.value)); setPage(1); }} className="border border-gray-200 rounded px-2 py-1">
//                 {[5, 10, 25, 50].map((n) => <option key={n}>{n}</option>)}
//               </select>
//             </label>
//             <span>{total ? (page - 1) * limit + 1 : 0}–{Math.min(page * limit, total)} of {total}</span>
//             <button aria-label="Previous page" disabled={page <= 1} onClick={() => setPage(page - 1)} className="px-2 text-lg disabled:opacity-40">‹</button>
//             <button aria-label="Next page" disabled={page >= totalPages} onClick={() => setPage(page + 1)} className="px-2 text-lg disabled:opacity-40">›</button>
//           </div>
//         </div>
//       </div>

//       {view && (
//         <ViewDetails title="Product Details" heading="Basic Information" fields={VIEW_FIELDS}
//           row={{ ...form, category: CATEGORY[form.category] }} onClose={() => setModal(null)} />
//       )}

//       {modal && !view && (
//         <Modal title={editId ? 'Edit Product' : 'Add New Product'} onClose={() => setModal(null)}>
//           <form onSubmit={handleSubmit} noValidate>
//             {saveError && <p role="alert" className="mb-4 p-3 rounded-lg bg-red-50 text-red-800 text-sm">{saveError}</p>}
//             <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
//               <Field label="Product Code *" error={errors.code}>{input('code', { placeholder: 'e.g., PRD-001', maxLength: 20, autoFocus: true })}</Field>
//               <Field label="Product Name *" error={errors.name}>{input('name', { placeholder: 'e.g., Valve A', maxLength: 100 })}</Field>
//               <Field label="Category *" error={errors.category}>{select('category', Object.entries(CATEGORY))}</Field>
//               <Field label="Unit of Measure *" error={errors.uom}>{select('uom', unitList.map((u) => [u, u]))}</Field>
//               <Field label="Description" error={errors.description} wide>
//                 <textarea rows="3" maxLength={250} placeholder="Enter description" value={form.description} onChange={set('description')}
//                   className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#0A5C60]" />
//               </Field>
//               <Field label="Status *">{select('status', [['Active', 'Active'], ['Inactive', 'Inactive']])}</Field>
//             </div>
//             <div className="flex justify-end gap-3 pt-5">
//               <button type="button" onClick={() => setModal(null)} className={plainBtn}>Cancel</button>
//               <button type="submit" disabled={saving} className={`${primaryBtn} px-5 py-2.5`}>
//                 {saving ? 'Saving...' : editId ? 'Update' : 'Save'}
//               </button>
//             </div>
//           </form>
//         </Modal>
//       )}
//     </div>
//   );
// };

// export default ProductMaster;
// // // VERSION 11
// // import React, { useState, useEffect, useCallback } from 'react';
// // import { createPortal } from 'react-dom';
// // import axios from 'axios';
// // import BASE_URL from '../../../config/Config';

// // const FONT = { fontFamily: 'Roboto, Helvetica, Arial, sans-serif' };
// // const primaryBtn = 'bg-[#063C3F] text-white rounded-lg text-sm font-semibold hover:bg-[#0A5C60] disabled:opacity-50';
// // const plainBtn = 'px-5 py-2.5 text-sm bg-white border border-gray-300 rounded-lg text-gray-600 hover:bg-gray-50';
// // const badge = (s) => <span className={`px-3 py-1 rounded-full text-xs font-medium ${s === 'Active' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>{s}</span>;
// // const authConfig = () => ({ headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } });

// // const Modal = ({ title, onClose, children }) =>
// //   createPortal(
// //     <div className="fixed inset-0 bg-black/50 flex items-center justify-center" style={{ ...FONT, zIndex: 9999, padding: '88px 16px 16px' }}>
// //       <div role="dialog" aria-modal="true" aria-label={title} className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-full flex flex-col overflow-hidden">
// //         <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
// //           <h2 className="text-xl font-bold text-[#151C26]">{title}</h2>
// //           <button type="button" onClick={onClose} aria-label="Close" className="text-2xl text-gray-400 hover:text-gray-600">×</button>
// //         </div>
// //         <div className="p-6 overflow-y-auto min-h-0">{children}</div>
// //       </div>
// //     </div>,
// //     document.body
// //   );

// // // ⋮ menu. It is drawn in body so that the table does not cut it off
// // function ActionMenu({ onView, onEdit, onDelete }) {
// //   const [pos, setPos] = useState(null);
// //   const open = (e) => {
// //     const box = e.currentTarget.getBoundingClientRect();
// //     const top = box.bottom + 130 > window.innerHeight ? box.top - 130 : box.bottom + 4;
// //     setPos({ top, left: box.right - 160 });
// //   };
// //   const item = (label, action, color = 'text-gray-700') => (
// //     <button type="button" onClick={() => { setPos(null); action(); }} className={`w-full text-left px-4 py-2.5 text-sm hover:bg-gray-50 ${color}`}>{label}</button>
// //   );
// //   return (
// //     <>
// //       <button type="button" onClick={open} aria-label="Actions" className="px-3 text-xl font-bold text-gray-600 rounded-md hover:bg-gray-100">⋮</button>
// //       {pos && createPortal(
// //         <div style={FONT}>
// //           <div className="fixed inset-0" style={{ zIndex: 9000 }} onClick={() => setPos(null)} onWheel={() => setPos(null)} />
// //           <div className="fixed w-40 bg-white rounded-lg shadow-lg border border-gray-200 py-1" style={{ ...pos, zIndex: 9001 }}>
// //             {item('View Details', onView)}
// //             {item('Edit', onEdit)}
// //             {item('Delete', onDelete, 'text-red-600')}
// //           </div>
// //         </div>,
// //         document.body
// //       )}
// //     </>
// //   );
// // }

// // // fields: [{ key, label, wide }]
// // function ViewDetails({ title, heading, fields, row, onClose }) {
// //   return (
// //     <Modal title={title} onClose={onClose}>
// //       <div className="-m-6 p-6 bg-[#F8FFFC] space-y-4">
// //         <section className="bg-white border border-gray-200 rounded-xl shadow-sm p-5">
// //           <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
// //             <h3 className="text-base font-bold text-[#063C3F]">{heading}</h3>
// //             {row.status && badge(row.status)}
// //           </div>
// //           <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
// //             {fields.filter((f) => f.key !== 'status').map((f) => (
// //               <div key={f.key} className={`min-w-0 ${f.wide ? 'sm:col-span-2' : ''}`}>
// //                 <dt className="text-xs font-bold text-gray-500">{f.label}</dt>
// //                 <dd className="mt-1.5 break-words text-[#151C26]">{row[f.key] || row[f.key] === 0 ? row[f.key] : '-'}</dd>
// //               </div>
// //             ))}
// //           </dl>
// //         </section>
// //         <div className="flex justify-end">
// //           <button type="button" onClick={onClose} className={plainBtn}>Close</button>
// //         </div>
// //       </div>
// //     </Modal>
// //   );
// // }

// // const API = `${BASE_URL}/api/order-flow/product`;
// // const UOM_API = `${BASE_URL}/api/order-flow/uom`;
// // const EMPTY = { code: '', name: '', category: '', uom: '', status: 'Active', description: '' };
// // const CATEGORY = { FG: 'Finished Good', SFG: 'Semi Finished Good' };
// // const errorText = (err) =>
// //   (err.response?.data?.message || err.message).replace(/^.*?[Vv]alidation failed: /, '');

// // const validate = (d) => {
// //   const e = {};
// //   if (!/^[A-Z]{2,5}-\d{2,}$/.test(d.code)) e.code = 'Code must look like VLV-01';
// //   if (d.name.length < 2 || d.name.length > 100) e.name = 'Name must be 2 to 100 characters';
// //   if (!d.category) e.category = 'Select a category';
// //   if (!d.uom) e.uom = 'Select a unit';
// //   if (d.description.length > 250) e.description = 'Use at most 250 characters';
// //   return e;
// // };

// // const VIEW_FIELDS = [
// //   { key: 'code', label: 'Product Code' },
// //   { key: 'name', label: 'Product Name' },
// //   { key: 'category', label: 'Category' },
// //   { key: 'uom', label: 'Unit of Measure' },
// //   { key: 'description', label: 'Description', wide: true }
// // ];
// // const control = 'w-full h-[42px] border rounded-lg px-3 text-sm bg-white focus:outline-none focus:border-[#0A5C60]';
// // const check = 'w-[18px] h-[18px] align-middle cursor-pointer accent-[#0A5C60]';

// // // Label, input and error with the same spacing on every field
// // const Field = ({ label, error, wide, children }) => (
// //   <label className={`block text-sm font-medium text-gray-700 ${wide ? 'sm:col-span-2' : ''}`}>
// //     <span className="block mb-1.5">{label}</span>
// //     {children}
// //     {error && <span className="block mt-1 text-xs font-normal text-red-600">{error}</span>}
// //   </label>
// // );

// // const ProductMaster = () => {
// //   const [rows, setRows] = useState([]);
// //   const [uoms, setUoms] = useState([]);
// //   const [search, setSearch] = useState('');
// //   const [page, setPage] = useState(1);
// //   const [limit, setLimit] = useState(5);
// //   const [total, setTotal] = useState(0);
// //   const [totalPages, setTotalPages] = useState(1);
// //   const [selected, setSelected] = useState([]);
// //   const [modal, setModal] = useState(null); // 'add' | 'edit' | 'view'
// //   const [form, setForm] = useState(EMPTY);
// //   const [editId, setEditId] = useState(null);
// //   const [errors, setErrors] = useState({});
// //   const [saveError, setSaveError] = useState('');
// //   const [saving, setSaving] = useState(false);

// //   const showError = (err) => alert(errorText(err));

// //   useEffect(() => {
// //     axios
// //       .get(UOM_API, { ...authConfig(), params: { limit: 500, status: 'Active' } })
// //       .then(({ data }) => {
// //         const list = Array.isArray(data) ? data : data.data || data.rows || [];
// //         const names = list
// //           .filter((u) => u.status !== 'Inactive')
// //           .map((u) => u.name || u.code || u.uomName)
// //           .filter(Boolean);
// //         setUoms([...new Set(names)]);
// //       })
// //       .catch(showError);
// //   }, []);

// //   // Server-side pagination and search
// //   const fetchData = useCallback(async () => {
// //     try {
// //       const { data } = await axios.get(API, { ...authConfig(), params: { page, limit, search: search.trim() } });
// //       const list = Array.isArray(data) ? data : data.data || data.rows || [];
// //       const count = data.pagination?.total ?? data.total ?? list.length;
// //       const pages = data.pagination?.totalPages ?? (Math.ceil(count / limit) || 1);

// //       setRows(list);
// //       setSelected([]);
// //       setTotal(count);
// //       setTotalPages(pages);
// //       if (page > pages) setPage(pages);
// //     } catch (err) {
// //       showError(err);
// //     }
// //   }, [page, limit, search]);

// //   useEffect(() => {
// //     const timer = setTimeout(fetchData, 300);
// //     return () => clearTimeout(timer);
// //   }, [fetchData]);

// //   const open = (mode, row) => {
// //     setErrors({});
// //     setSaveError('');
// //     setForm(row ? Object.fromEntries(Object.keys(EMPTY).map((k) => [k, row[k] || EMPTY[k]])) : EMPTY);
// //     setEditId(row?._id || null);
// //     setModal(mode);
// //   };

// //   const handleSubmit = async (e) => {
// //     e.preventDefault();
// //     const data = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, v.trim()]));
// //     const found = validate(data);
// //     setErrors(found);
// //     setSaveError('');
// //     if (Object.keys(found).length) return;
// //     setSaving(true);
// //     try {
// //       if (editId) await axios.put(`${API}/${editId}`, data, authConfig());
// //       else await axios.post(API, data, authConfig());
// //       setModal(null);
// //       fetchData();
// //     } catch (err) {
// //       setSaveError(errorText(err));
// //     }
// //     setSaving(false);
// //   };

// //   const handleDelete = async (row) => {
// //     if (!window.confirm(`Permanently delete product "${row.name}"?`)) return;
// //     try {
// //       await axios.delete(`${API}/${row._id}`, authConfig());
// //       fetchData();
// //     } catch (err) {
// //       showError(err);
// //     }
// //   };

// //   const view = modal === 'view';
// //   const allChecked = rows.length > 0 && selected.length === rows.length;
// //   const toggleAll = () => setSelected(allChecked ? [] : rows.map((r) => r._id));
// //   const toggleOne = (id) =>
// //     setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

// //   const deleteSelected = async () => {
// //     if (!window.confirm(`Permanently delete ${selected.length} product(s)?`)) return;
// //     const results = await Promise.allSettled(selected.map((id) => axios.delete(`${API}/${id}`, authConfig())));
// //     const failed = results.filter((r) => r.status === 'rejected');
// //     if (failed.length) showError(failed[0].reason);
// //     fetchData();
// //   };

// //   const set = (key) => (e) => {
// //     const value = key === 'code' ? e.target.value.toUpperCase() : e.target.value;
// //     setForm((f) => ({ ...f, [key]: value }));
// //     setErrors((prev) => ({ ...prev, [key]: undefined }));
// //   };

// //   // Active units, plus the one already saved on this product
// //   const unitList = form.uom && !uoms.includes(form.uom) ? [...uoms, form.uom] : uoms;

// //   const fieldClass = (key) => `${control} ${errors[key] ? 'border-red-500' : 'border-gray-300'}`;
// //   const input = (key, props) => <input {...props} value={form[key]} onChange={set(key)} className={fieldClass(key)} />;
// //   const select = (key, options) => (
// //     <select value={form[key]} onChange={set(key)} className={fieldClass(key)}>
// //       <option value="" disabled>Select</option>
// //       {options.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
// //     </select>
// //   );

// //   return (
// //     <div className="p-6 bg-[#F8FFFC] min-h-screen" style={FONT}>
// //       <h1 className="text-2xl font-bold text-[#151C26]">Product</h1>
// //       <p className="text-sm text-gray-600 mt-1 mb-6">Manage semi finished and finished product records</p>

// //       <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6 flex flex-wrap items-center gap-4">
// //         <div className="relative flex-1 min-w-[240px] max-w-xl">
// //           <input aria-label="Search" placeholder="Search by code, name, category..." value={search}
// //             onChange={(e) => { setSearch(e.target.value); setPage(1); }} className={`${control} border-gray-300 !pl-11`} />
// //           <svg className="w-5 h-5 text-gray-400 absolute left-4 top-[11px]" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
// //             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
// //           </svg>
// //         </div>
// //         <div className="ml-auto flex gap-3">
// //           {selected.length > 0 && <button type="button" onClick={deleteSelected} className={plainBtn}>Delete ({selected.length})</button>}
// //           <button type="button" onClick={() => open('add')} className={`${primaryBtn} px-6 h-[42px]`}>+ Add Product</button>
// //         </div>
// //       </div>

// //       <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-x-auto">
// //         <table className="w-full text-sm text-left" style={{ minWidth: 800 }}>
// //           <thead>
// //             <tr className="bg-[#063C3F] text-white">
// //               <th className="px-6 py-5 w-16">
// //                 <input type="checkbox" aria-label="Select all" className={check} checked={allChecked} onChange={toggleAll}
// //                   ref={(el) => { if (el) el.indeterminate = selected.length > 0 && !allChecked; }} />
// //               </th>
// //               {[['Code', 'w-[15%]'], ['Name', 'w-[23%]'], ['Category', 'w-[19%]'], ['UOM', 'w-[13%]'], ['Status', 'w-[13%]']].map(([h, width]) => <th key={h} className={`px-3 py-5 ${width}`}>{h}</th>)}
// //               <th className="px-6 py-5 w-[11%] text-center">Actions</th>
// //             </tr>
// //           </thead>
// //           <tbody>
// //             {!rows.length ? (
// //               <tr><td colSpan={7} className="p-10 text-center text-gray-400">No products found</td></tr>
// //             ) : rows.map((row) => (
// //               <tr key={row._id} className="border-b border-gray-200 hover:bg-gray-50">
// //                 <td className="px-6 py-5">
// //                   <input type="checkbox" aria-label={`Select ${row.name}`} className={check}
// //                     checked={selected.includes(row._id)} onChange={() => toggleOne(row._id)} />
// //                 </td>
// //                 <td className="px-3 py-5 font-bold text-[#151C26]">{row.code}</td>
// //                 <td className="px-3 py-5 break-words">
// //                   {row.name}
// //                   {row.description && <span className="block text-xs text-gray-400">{row.description}</span>}
// //                 </td>
// //                 <td className="px-3 py-5">
// //                   <span className={`px-3 py-1 rounded-full text-xs font-medium ${row.category === 'SFG' ? 'bg-amber-100 text-amber-800' : 'bg-blue-50 text-blue-700'}`}>
// //                     {CATEGORY[row.category]}
// //                   </span>
// //                 </td>
// //                 <td className="px-3 py-5">{row.uom || '-'}</td>
// //                 <td className="px-3 py-5">{badge(row.status)}</td>
// //                 <td className="px-6 py-5 text-center">
// //                   <ActionMenu onView={() => open('view', row)} onEdit={() => open('edit', row)} onDelete={() => handleDelete(row)} />
// //                 </td>
// //               </tr>
// //             ))}
// //           </tbody>
// //         </table>
// //         <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-3 text-xs text-gray-500">
// //           <span>Total: {total} record(s){selected.length > 0 && ` | ${selected.length} selected`}</span>
// //           <div className="flex items-center gap-3">
// //             <label>Rows per page:{' '}
// //               <select value={limit} onChange={(e) => { setLimit(Number(e.target.value)); setPage(1); }} className="border border-gray-200 rounded px-2 py-1">
// //                 {[5, 10, 25, 50].map((n) => <option key={n}>{n}</option>)}
// //               </select>
// //             </label>
// //             <span>{total ? (page - 1) * limit + 1 : 0}–{Math.min(page * limit, total)} of {total}</span>
// //             <button aria-label="Previous page" disabled={page <= 1} onClick={() => setPage(page - 1)} className="px-2 text-lg disabled:opacity-40">‹</button>
// //             <button aria-label="Next page" disabled={page >= totalPages} onClick={() => setPage(page + 1)} className="px-2 text-lg disabled:opacity-40">›</button>
// //           </div>
// //         </div>
// //       </div>

// //       {view && (
// //         <ViewDetails title="Product Details" heading="Basic Information" fields={VIEW_FIELDS}
// //           row={{ ...form, category: CATEGORY[form.category] }} onClose={() => setModal(null)} />
// //       )}

// //       {modal && !view && (
// //         <Modal title={editId ? 'Edit Product' : 'Add New Product'} onClose={() => setModal(null)}>
// //           <form onSubmit={handleSubmit} noValidate>
// //             {saveError && <p role="alert" className="mb-4 p-3 rounded-lg bg-red-50 text-red-800 text-sm">{saveError}</p>}
// //             <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
// //               <Field label="Product Code *" error={errors.code}>{input('code', { placeholder: 'e.g., VLV-01', maxLength: 12, autoFocus: true })}</Field>
// //               <Field label="Product Name *" error={errors.name}>{input('name', { placeholder: 'e.g., Valve A', maxLength: 100 })}</Field>
// //               <Field label="Category *" error={errors.category}>{select('category', Object.entries(CATEGORY))}</Field>
// //               <Field label="Unit of Measure *" error={errors.uom}>{select('uom', unitList.map((u) => [u, u]))}</Field>
// //               <Field label="Description" error={errors.description} wide>
// //                 <textarea rows="3" maxLength={250} placeholder="Enter description" value={form.description} onChange={set('description')}
// //                   className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#0A5C60]" />
// //               </Field>
// //               <Field label="Status *">{select('status', [['Active', 'Active'], ['Inactive', 'Inactive']])}</Field>
// //             </div>
// //             <div className="flex justify-end gap-3 pt-5">
// //               <button type="button" onClick={() => setModal(null)} className={plainBtn}>Cancel</button>
// //               <button type="submit" disabled={saving} className={`${primaryBtn} px-5 py-2.5`}>
// //                 {saving ? 'Saving...' : editId ? 'Update' : 'Save'}
// //               </button>
// //             </div>
// //           </form>
// //         </Modal>
// //       )}
// //     </div>
// //   );
// // };

// // export default ProductMaster;


// VERSION 15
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

const API = `${BASE_URL}/api/order-flow/product`;
const UOM_API = `${BASE_URL}/api/order-flow/uom`;
const EMPTY = { code: '', name: '', category: '', uom: '', status: 'Active', description: '' };
const CATEGORY = { FG: 'Finished Good', SFG: 'Semi Finished Good' };
const errorText = (err) =>
  (err.response?.data?.message || err.message).replace(/^.*?[Vv]alidation failed: /, '');

const validate = (d) => {
  const e = {};
  if (!d.code) e.code = 'Product code is required';
  else if (!/^PRD-\d{3,}$/.test(d.code)) e.code = 'Code must look like PRD-001';
  if (d.name.length < 2 || d.name.length > 100) e.name = 'Name must be 2 to 100 characters';
  if (!d.category) e.category = 'Select a category';
  if (!d.uom) e.uom = 'Select a unit';
  if (d.description.length > 250) e.description = 'Use at most 250 characters';
  return e;
};

const VIEW_FIELDS = [
  { key: 'code', label: 'Product Code' },
  { key: 'name', label: 'Product Name' },
  { key: 'category', label: 'Category' },
  { key: 'uom', label: 'Unit of Measure' },
  { key: 'description', label: 'Description', wide: true }
];
const control = 'w-full h-[42px] border rounded-lg px-3 text-sm bg-white focus:outline-none focus:border-[#0A5C60]';
const check = 'w-[18px] h-[18px] align-middle cursor-pointer accent-[#0A5C60]';

// Label, input and error with the same spacing on every field
const Field = ({ label, error, wide, children }) => (
  <label className={`block text-sm font-medium text-gray-700 ${wide ? 'sm:col-span-2' : ''}`}>
    <span className="block mb-1.5">{label}</span>
    {children}
    {error && <span className="block mt-1 text-xs font-normal text-red-600">{error}</span>}
  </label>
);

const ProductMaster = () => {
  const [rows, setRows] = useState([]);
  const [uoms, setUoms] = useState([]);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(5);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [selected, setSelected] = useState([]);
  const [modal, setModal] = useState(null); // 'add' | 'edit' | 'view'
  const [form, setForm] = useState(EMPTY);
  const [editId, setEditId] = useState(null);
  const [errors, setErrors] = useState({});
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState(null); // products waiting for confirmation
  const [deleteError, setDeleteError] = useState('');
  const [deleting, setDeleting] = useState(false);

  const showError = (err) => alert(errorText(err));

  useEffect(() => {
    axios
      .get(UOM_API, { ...authConfig(), params: { limit: 500, status: 'Active' } })
      .then(({ data }) => {
        const list = Array.isArray(data) ? data : data.data || data.rows || [];
        const names = list
          .filter((u) => u.status !== 'Inactive')
          .map((u) => u.name || u.code || u.uomName)
          .filter(Boolean);
        setUoms([...new Set(names)]);
      })
      .catch(showError);
  }, []);

  // Server-side pagination and search
  const fetchData = useCallback(async () => {
    try {
      const { data } = await axios.get(API, { ...authConfig(), params: { page, limit, search: search.trim() } });
      const list = Array.isArray(data) ? data : data.data || data.rows || [];
      const count = data.pagination?.total ?? data.total ?? list.length;
      const pages = data.pagination?.totalPages ?? (Math.ceil(count / limit) || 1);

      setRows(list);
      setSelected([]);
      setTotal(count);
      setTotalPages(pages);
      if (page > pages) setPage(pages);
    } catch (err) {
      showError(err);
    }
  }, [page, limit, search]);

  useEffect(() => {
    const timer = setTimeout(fetchData, 300);
    return () => clearTimeout(timer);
  }, [fetchData]);

  const open = (mode, row) => {
    setErrors({});
    setSaveError('');
    setForm(row ? Object.fromEntries(Object.keys(EMPTY).map((k) => [k, row[k] || EMPTY[k]])) : EMPTY);
    setEditId(row?._id || null);
    setModal(mode);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, v.trim()]));
    const found = validate(data);
    setErrors(found);
    setSaveError('');
    if (Object.keys(found).length) return;
    setSaving(true);
    try {
      if (editId) await axios.put(`${API}/${editId}`, data, authConfig());
      else await axios.post(API, data, authConfig());
      setModal(null);
      fetchData();
    } catch (err) {
      setSaveError(errorText(err));
    }
    setSaving(false);
  };

  const askDelete = (list) => {
    setDeleteError('');
    setToDelete(list);
  };

  // Deletes one or many; the ones that fail stay in the popup with the reason
  const handleDelete = async () => {
    setDeleting(true);
    setDeleteError('');
    const results = await Promise.allSettled(toDelete.map((r) => axios.delete(`${API}/${r._id}`, authConfig())));
    const failed = toDelete.filter((_, i) => results[i].status === 'rejected');
    if (failed.length) {
      setDeleteError(errorText(results.find((r) => r.status === 'rejected').reason));
      setToDelete(failed);
    } else setToDelete(null);
    await fetchData();
    setDeleting(false);
  };

  const view = modal === 'view';
  const allChecked = rows.length > 0 && selected.length === rows.length;
  const toggleAll = () => setSelected(allChecked ? [] : rows.map((r) => r._id));
  const toggleOne = (id) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const set = (key) => (e) => {
    const value = key === 'code' ? e.target.value.toUpperCase() : e.target.value;
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  // Active units, plus the one already saved on this product
  const unitList = form.uom && !uoms.includes(form.uom) ? [...uoms, form.uom] : uoms;

  const fieldClass = (key) => `${control} ${errors[key] ? 'border-red-500' : 'border-gray-300'}`;
  const input = (key, props) => <input {...props} value={form[key]} onChange={set(key)} className={fieldClass(key)} />;
  const select = (key, options) => (
    <select value={form[key]} onChange={set(key)} className={fieldClass(key)}>
      <option value="" disabled>Select</option>
      {options.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
    </select>
  );

  return (
    <div className="p-6 bg-[#F8FFFC] min-h-screen" style={FONT}>
      <h1 className="text-2xl font-bold text-[#151C26]">Product</h1>
      <p className="text-sm text-gray-600 mt-1 mb-6">Manage semi finished and finished product records</p>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6 flex flex-wrap items-center gap-4">
        <div className="relative flex-1 min-w-[240px] max-w-xl">
          <input aria-label="Search" placeholder="Search by code, name, category..." value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }} className={`${control} border-gray-300 !pl-11`} />
          <svg className="w-5 h-5 text-gray-400 absolute left-4 top-[11px]" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>
        <div className="ml-auto flex gap-3">
          {selected.length > 0 && <button type="button" onClick={() => askDelete(rows.filter((r) => selected.includes(r._id)))} className={plainBtn}>Delete ({selected.length})</button>}
          <button type="button" onClick={() => open('add')} className={`${primaryBtn} px-6 h-[42px]`}>+ Add Product</button>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-x-auto">
        <table className="w-full text-sm text-left" style={{ minWidth: 800 }}>
          <thead>
            <tr className="bg-[#063C3F] text-white">
              <th className="px-6 py-5 w-16">
                <input type="checkbox" aria-label="Select all" className={check} checked={allChecked} onChange={toggleAll}
                  ref={(el) => { if (el) el.indeterminate = selected.length > 0 && !allChecked; }} />
              </th>
              {[['Code', 'w-[15%]'], ['Name', 'w-[23%]'], ['Category', 'w-[19%]'], ['UOM', 'w-[13%]'], ['Status', 'w-[13%]']].map(([h, width]) => <th key={h} className={`px-3 py-5 ${width}`}>{h}</th>)}
              <th className="px-6 py-5 w-[11%] text-center">Actions</th>
            </tr>
          </thead>
          <tbody>
            {!rows.length ? (
              <tr><td colSpan={7} className="p-10 text-center text-gray-400">No products found</td></tr>
            ) : rows.map((row) => (
              <tr key={row._id} className="border-b border-gray-200 hover:bg-gray-50">
                <td className="px-6 py-5">
                  <input type="checkbox" aria-label={`Select ${row.name}`} className={check}
                    checked={selected.includes(row._id)} onChange={() => toggleOne(row._id)} />
                </td>
                <td className="px-3 py-5 font-bold text-[#151C26]">{row.code}</td>
                <td className="px-3 py-5 break-words">
                  {row.name}
                  {row.description && <span className="block text-xs text-gray-400">{row.description}</span>}
                </td>
                <td className="px-3 py-5">
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${row.category === 'SFG' ? 'bg-amber-100 text-amber-800' : 'bg-blue-50 text-blue-700'}`}>
                    {CATEGORY[row.category]}
                  </span>
                </td>
                <td className="px-3 py-5">{row.uom || '-'}</td>
                <td className="px-3 py-5">{badge(row.status)}</td>
                <td className="px-6 py-5 text-center">
                  <ActionMenu onView={() => open('view', row)} onEdit={() => open('edit', row)} onDelete={() => askDelete([row])} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-3 text-xs text-gray-500">
          <span>Total: {total} record(s){selected.length > 0 && ` | ${selected.length} selected`}</span>
          <div className="flex items-center gap-3">
            <label>Rows per page:{' '}
              <select value={limit} onChange={(e) => { setLimit(Number(e.target.value)); setPage(1); }} className="border border-gray-200 rounded px-2 py-1">
                {[5, 10, 25, 50].map((n) => <option key={n}>{n}</option>)}
              </select>
            </label>
            <span>{total ? (page - 1) * limit + 1 : 0}–{Math.min(page * limit, total)} of {total}</span>
            <button aria-label="Previous page" disabled={page <= 1} onClick={() => setPage(page - 1)} className="px-2 text-lg disabled:opacity-40">‹</button>
            <button aria-label="Next page" disabled={page >= totalPages} onClick={() => setPage(page + 1)} className="px-2 text-lg disabled:opacity-40">›</button>
          </div>
        </div>
      </div>

      {view && (
        <ViewDetails title="Product Details" heading="Basic Information" fields={VIEW_FIELDS}
          row={{ ...form, category: CATEGORY[form.category] }} onClose={() => setModal(null)} />
      )}

      {modal && !view && (
        <Modal title={editId ? 'Edit Product' : 'Add New Product'} onClose={() => setModal(null)}>
          <form onSubmit={handleSubmit} noValidate>
            {saveError && <p role="alert" className="mb-4 p-3 rounded-lg bg-red-50 text-red-800 text-sm">{saveError}</p>}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Product Code *" error={errors.code}>{input('code', { placeholder: 'e.g., PRD-001', maxLength: 20, autoFocus: true })}</Field>
              <Field label="Product Name *" error={errors.name}>{input('name', { placeholder: 'e.g., Valve A', maxLength: 100 })}</Field>
              <Field label="Category *" error={errors.category}>{select('category', Object.entries(CATEGORY))}</Field>
              <Field label="Unit of Measure *" error={errors.uom}>{select('uom', unitList.map((u) => [u, u]))}</Field>
              <Field label="Description" error={errors.description} wide>
                <textarea rows="3" maxLength={250} placeholder="Enter description" value={form.description} onChange={set('description')}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#0A5C60]" />
              </Field>
              <Field label="Status *">{select('status', [['Active', 'Active'], ['Inactive', 'Inactive']])}</Field>
            </div>
            <div className="flex justify-end gap-3 pt-5">
              <button type="button" onClick={() => setModal(null)} className={plainBtn}>Cancel</button>
              <button type="submit" disabled={saving} className={`${primaryBtn} px-5 py-2.5`}>
                {saving ? 'Saving...' : editId ? 'Update' : 'Save'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {toDelete && (
        <Modal title="Delete Product" onClose={() => setToDelete(null)}>
          {deleteError && <p role="alert" className="mb-4 p-3 rounded-lg bg-red-50 text-red-800 text-sm">{deleteError}</p>}
          <p className="text-sm text-gray-700">
            Are you sure you want to delete{' '}
            <b>{toDelete.length === 1 ? `${toDelete[0].name} (${toDelete[0].code})` : `${toDelete.length} products`}</b>? This cannot be undone.
          </p>
          <div className="flex justify-end gap-3 pt-6">
            <button type="button" onClick={() => setToDelete(null)} className={plainBtn}>Cancel</button>
            <button type="button" onClick={handleDelete} disabled={deleting} className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-red-600 text-white hover:bg-red-700 disabled:opacity-50">
              {deleting ? 'Deleting...' : 'Delete'}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default ProductMaster;