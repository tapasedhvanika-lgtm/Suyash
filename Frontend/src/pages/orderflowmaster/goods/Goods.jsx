// // import React, { useState, useEffect, useRef } from 'react';
// // import { createPortal } from 'react-dom';
// // import axios from 'axios';
// // import BASE_URL from '../../../config/Config';

// // const FONT = { fontFamily: 'Roboto, Helvetica, Arial, sans-serif' };
// // const today = () => new Date().toLocaleDateString('en-CA');
// // const EMPTY_FORM = {
// //   date: '', materialIssue: '', type: 'SFG',
// //   product: '', quantity: '', uom: '', items: []
// // };

// // const inputClass = 'w-full h-[46px] border border-gray-300 rounded-lg px-3 text-sm text-gray-800 bg-white transition focus:outline-none focus:border-[#0A5C60] focus:ring-2 focus:ring-[#0A5C60]/15 disabled:bg-gray-100 disabled:text-gray-500';
// // const filterClass = 'h-[45px] px-3 text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:border-[#0A5C60]';
// // const checkboxClass = 'w-[18px] h-[18px] align-middle cursor-pointer accent-[#0A5C60]';
// // const primaryBtn = 'bg-[#063C3F] text-white rounded-lg text-sm font-semibold hover:bg-[#0A5C60] transition disabled:opacity-50';
// // const STATUS_CLASS = {
// //   Draft: 'bg-yellow-100 text-yellow-700',
// //   Posted: 'bg-green-100 text-green-700',
// //   Cancelled: 'bg-red-100 text-red-700'
// // };
// // const idOf = (v) => v?._id || v || '';

// // // Render the popup in body so it does not hide under the navbar
// // const Modal = ({ title, onClose, children }) =>
// //   createPortal(
// //     <div className="fixed inset-0 bg-black/50 flex items-center justify-center" style={{ ...FONT, zIndex: 9999, padding: '88px 16px 16px' }}>
// //       <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-full flex flex-col overflow-hidden">
// //         <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
// //           <h2 className="text-xl font-bold text-[#151C26]">{title}</h2>
// //           <button type="button" onClick={onClose} aria-label="Close" className="w-9 h-9 rounded-full text-2xl leading-none text-gray-400 hover:bg-gray-100 hover:text-gray-700">×</button>
// //         </div>
// //         <div className="overflow-y-auto min-h-0">{children}</div>
// //       </div>
// //     </div>,
// //     document.body
// //   );

// // const Field = ({ label, children }) => (
// //   <label className="block text-sm font-medium text-gray-700">
// //     <span className="block mb-1.5">{label}</span>
// //     {children}
// //   </label>
// // );

// // const Select = ({ children, ...props }) => (
// //   <div className="relative">
// //     <select {...props} className={`${inputClass} appearance-none pr-10`}>{children}</select>
// //     <svg className="w-4 h-4 text-gray-500 absolute right-3 top-[15px] pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
// //       <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
// //     </svg>
// //   </div>
// // );

// // const SectionTitle = ({ children }) => (
// //   <h3 className="text-xs font-bold uppercase tracking-wide text-[#0A5C60] mb-3">{children}</h3>
// // );

// // const Goods = () => {
// //   const [rows, setRows] = useState([]);
// //   const [search, setSearch] = useState('');
// //   const [type, setType] = useState('');
// //   const [status, setStatus] = useState('');
// //   const [page, setPage] = useState(1);
// //   const [limit, setLimit] = useState(5);
// //   const [total, setTotal] = useState(0);
// //   const [loading, setLoading] = useState(false);
// //   const [refs, setRefs] = useState({ issues: [], products: [], uoms: [] });
// //   const [showModal, setShowModal] = useState(false);
// //   const [readOnly, setReadOnly] = useState(false);
// //   const [editId, setEditId] = useState(null);
// //   const [form, setForm] = useState(EMPTY_FORM);
// //   const [openActionId, setOpenActionId] = useState(null);
// //   const [selected, setSelected] = useState([]);
// //   const actionMenuRef = useRef(null);
// //   const token = localStorage.getItem('token');
// //   const config = { headers: { Authorization: `Bearer ${token}` } };
// //   const api = `${BASE_URL}/api/order-flow`;
// //   const url = `${api}/goods`;
// //   const totalPages = Math.max(1, Math.ceil(total / limit));

// //   const allSelected = rows.length > 0 && rows.every((r) => selected.includes(r._id));
// //   const someSelected = rows.some((r) => selected.includes(r._id));
// //   const toggleAll = () => setSelected(allSelected ? [] : rows.map((r) => r._id));
// //   const toggleRow = (id) =>
// //     setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

// //   // Close action menu on outside click
// //   useEffect(() => {
// //     const handleClickOutside = (e) => {
// //       if (actionMenuRef.current && !actionMenuRef.current.contains(e.target)) setOpenActionId(null);
// //     };
// //     document.addEventListener('mousedown', handleClickOutside);
// //     return () => document.removeEventListener('mousedown', handleClickOutside);
// //   }, []);

// //   useEffect(() => {
// //     setSelected([]);
// //     fetchData();
// //   }, [page, limit, search, type, status]);

// //   useEffect(() => {
// //     fetchRefs();
// //   }, []);

// //   const fetchData = async () => {
// //     setLoading(true);
// //     try {
// //       const res = await axios.get(url, { ...config, params: { page, limit, search, type, status } });
// //       setRows(res.data.data || []);
// //       setTotal(res.data.total || 0);
// //     } catch (err) {
// //       alert(err.response?.data?.message || 'Error loading goods');
// //     } finally {
// //       setLoading(false);
// //     }
// //   };

// //   const fetchRefs = async () => {
// //     const get = async (path) => {
// //       try {
// //         const res = await axios.get(`${api}/${path}`, { ...config, params: { limit: 500 } });
// //         return res.data.data || [];
// //       } catch (err) {
// //         console.error(path, err.response?.data?.message || err.message);
// //         return [];
// //       }
// //     };
// //     const [issues, products, uoms] = await Promise.all([
// //       get('goods/material-issues'), get('product'), get('uom')
// //     ]);
// //     setRefs({ issues, products, uoms });
// //   };

// //   // Fill raw materials from the selected Material Issue Slip
// //   const itemsFromIssue = (issueId, saved = [], counted = false) => {
// //     const issue = refs.issues.find((i) => i._id === issueId);
// //     return (issue?.items || []).map((it) => {
// //       const material = idOf(it.material);
// //       const old = saved.find((s) => idOf(s.material) === material);
// //       return {
// //         material,
// //         name: it.material?.name || material,
// //         issuedQty: Number(it.issuedQty || 0),
// //         usedBefore: Number(it.usedQty || 0) - (counted ? Number(old?.usedQty || 0) : 0),
// //         usedQty: old?.usedQty ?? ''
// //       };
// //     });
// //   };

// //   const handleOpenAdd = () => {
// //     setForm({ ...EMPTY_FORM, date: today() });
// //     setEditId(null);
// //     setReadOnly(false);
// //     setShowModal(true);
// //   };

// //   const handleOpenRow = (row, view) => {
// //     const materialIssue = idOf(row.materialIssue);
// //     setForm({
// //       date: row.date?.slice(0, 10) || today(),
// //       materialIssue,
// //       type: row.type,
// //       product: idOf(row.product),
// //       quantity: row.quantity,
// //       uom: idOf(row.uom),
// //       items: itemsFromIssue(materialIssue, row.items, row.status !== 'Cancelled')
// //     });
// //     setEditId(row._id);
// //     setReadOnly(view);
// //     setOpenActionId(null);
// //     setShowModal(true);
// //   };

// //   const setValue = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

// //   const handleSubmit = async (e) => {
// //     e.preventDefault();
// //     const used = form.items.filter((i) => Number(i.usedQty) > 0);
// //     if (!used.length) return alert('Enter used quantity for at least one raw material');

// //     const body = {
// //       ...form,
// //       quantity: Number(form.quantity),
// //       items: used.map((i) => ({ material: i.material, usedQty: Number(i.usedQty) }))
// //     };
// //     try {
// //       if (editId) await axios.put(`${url}/${editId}`, body, config);
// //       else await axios.post(url, body, config);
// //       setShowModal(false);
// //       fetchData();
// //       fetchRefs();
// //     } catch (err) {
// //       alert(err.response?.data?.message || 'Error saving record');
// //     }
// //   };

// //   const handleAction = async (id, action) => {
// //     setOpenActionId(null);
// //     if (!window.confirm(`Are you sure you want to ${action} this entry?`)) return;
// //     try {
// //       await axios.patch(`${url}/${id}/${action}`, {}, config);
// //       fetchData();
// //       fetchRefs();
// //     } catch (err) {
// //       alert(err.response?.data?.message || 'Action failed');
// //     }
// //   };

// //   const handleDelete = async (row) => {
// //     setOpenActionId(null);
// //     if (!window.confirm(`Are you sure you want to delete ${row.goodsNo}?`)) return;
// //     try {
// //       await axios.delete(`${url}/${row._id}`, config);
// //       // If this was the only row on the page, go to the previous page
// //       if (rows.length === 1 && page > 1) setPage(page - 1);
// //       else fetchData();
// //       fetchRefs();
// //     } catch (err) {
// //       alert(err.response?.data?.message || 'Error deleting record');
// //     }
// //   };

// //   const menuItem = 'w-full text-left px-4 py-2.5 text-sm hover:bg-gray-50';

// //   return (
// //     <div className="p-6 bg-[#F8FFFC] min-h-screen" style={FONT}>
// //       <div className="mb-6">
// //         <h1 className="text-2xl font-bold text-[#151C26]">Goods (SFG / FG)</h1>
// //         <p className="text-sm text-gray-600 mt-1">
// //           Record production from raw materials issued through Material Issue Slips
// //         </p>
// //       </div>

// //       <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6 flex flex-wrap items-center justify-between gap-4">
// //         <div className="flex flex-wrap flex-1 gap-4">
// //           <input
// //             type="text"
// //             placeholder="Search by goods number..."
// //             value={search}
// //             onChange={(e) => { setSearch(e.target.value); setPage(1); }}
// //             className={`${filterClass} flex-1 max-w-xl`}
// //           />
// //           <select value={type} onChange={(e) => { setType(e.target.value); setPage(1); }} className={filterClass}>
// //             <option value="">All Types</option>
// //             <option value="SFG">SFG</option>
// //             <option value="FG">FG</option>
// //           </select>
// //           <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className={filterClass}>
// //             <option value="">All Status</option>
// //             {Object.keys(STATUS_CLASS).map((s) => <option key={s} value={s}>{s}</option>)}
// //           </select>
// //         </div>
// //         <button onClick={handleOpenAdd} className={`${primaryBtn} flex items-center gap-3 px-6 h-[45px]`}>
// //           <span className="text-xl leading-none">+</span> Add Goods
// //         </button>
// //       </div>

// //       <div className="bg-white rounded-xl shadow-sm border border-gray-200">
// //         <table className="w-full text-sm text-left">
// //           <thead>
// //             <tr className="bg-[#063C3F] text-white">
// //               <th className="px-6 py-5 w-20 rounded-tl-xl">
// //                 <input
// //                   type="checkbox" aria-label="Select all" checked={allSelected}
// //                   ref={(el) => { if (el) el.indeterminate = someSelected && !allSelected; }}
// //                   onChange={toggleAll} className={checkboxClass}
// //                 />
// //               </th>
// //               {['Goods No.', 'Date', 'Issue Slip', 'Type', 'Product', 'Quantity', 'Status'].map((h) => (
// //                 <th key={h} className="px-3 py-5 font-bold">{h}</th>
// //               ))}
// //               <th className="px-6 py-5 font-bold text-right rounded-tr-xl">Actions</th>
// //             </tr>
// //           </thead>
// //           <tbody>
// //             {loading || rows.length === 0 ? (
// //               <tr>
// //                 <td colSpan={9} className="p-10 text-center text-gray-400">
// //                   {loading ? 'Loading...' : 'No records found'}
// //                 </td>
// //               </tr>
// //             ) : (
// //               rows.map((row) => (
// //                 <tr key={row._id} className="border-b border-gray-200 hover:bg-gray-50 transition">
// //                   <td className="px-6 py-5">
// //                     <input
// //                       type="checkbox" aria-label={`Select ${row.goodsNo}`}
// //                       checked={selected.includes(row._id)}
// //                       onChange={() => toggleRow(row._id)} className={checkboxClass}
// //                     />
// //                   </td>
// //                   <td className="px-3 py-5 font-bold text-[#151C26]">{row.goodsNo}</td>
// //                   <td className="px-3 py-5">{new Date(row.date).toLocaleDateString('en-IN')}</td>
// //                   <td className="px-3 py-5">{row.materialIssue?.docNo || '-'}</td>
// //                   <td className="px-3 py-5">{row.type}</td>
// //                   <td className="px-3 py-5">{row.product?.name || refs.products.find((p) => p._id === idOf(row.product))?.name || '-'}</td>
// //                   <td className="px-3 py-5">{row.quantity} {refs.uoms.find((u) => u._id === idOf(row.uom))?.name}</td>
// //                   <td className="px-3 py-5">
// //                     <span className={`px-3 py-1 rounded-full text-xs font-medium ${STATUS_CLASS[row.status]}`}>{row.status}</span>
// //                   </td>
// //                   <td className="px-6 py-5 text-right relative">
// //                     <button
// //                       onClick={() => setOpenActionId(openActionId === row._id ? null : row._id)}
// //                       aria-label="Actions" className="px-2 text-xl font-bold text-gray-600 rounded-md hover:bg-gray-100"
// //                     >⋮</button>
// //                     {openActionId === row._id && (
// //                       <div ref={actionMenuRef} className="absolute right-6 top-14 w-40 bg-white rounded-lg shadow-lg border border-gray-200 z-50 py-1">
// //                         <button onClick={() => handleOpenRow(row, true)} className={`${menuItem} text-gray-700`}>View Details</button>
// //                         {row.status === 'Draft' && (
// //                           <>
// //                             <button onClick={() => handleOpenRow(row, false)} className={`${menuItem} text-gray-700`}>Edit</button>
// //                             <button onClick={() => handleAction(row._id, 'post')} className={`${menuItem} text-gray-700`}>Post</button>
// //                             <button onClick={() => handleAction(row._id, 'cancel')} className={`${menuItem} text-red-600`}>Cancel</button>
// //                           </>
// //                         )}
// //                         {['Draft', 'Cancelled'].includes(row.status) && (
// //                           <button onClick={() => handleDelete(row)} className={`${menuItem} text-red-600`}>Delete</button>
// //                         )}
// //                         {row.status === 'Posted' && !row.linked && (
// //                           <button onClick={() => handleAction(row._id, 'cancel')} className={`${menuItem} text-red-600`}>Cancel</button>
// //                         )}
// //                       </div>
// //                     )}
// //                   </td>
// //                 </tr>
// //               ))
// //             )}
// //           </tbody>
// //         </table>

// //         <div className="flex items-center justify-between px-6 py-3 text-xs text-gray-500">
// //           <div>
// //             Total: {total} record(s)
// //             {selected.length > 0 && ` | ${selected.length} selected`}
// //           </div>
// //           <div className="flex items-center gap-3">
// //             <label className="flex items-center gap-1">
// //               Rows per page:
// //               <select
// //                 value={limit}
// //                 onChange={(e) => { setLimit(Number(e.target.value)); setPage(1); }}
// //                 className="border border-gray-200 rounded px-2 py-1"
// //               >
// //                 {[5, 10, 25, 50].map((n) => <option key={n} value={n}>{n}</option>)}
// //               </select>
// //             </label>
// //             <div>{total === 0 ? 0 : (page - 1) * limit + 1}–{Math.min(page * limit, total)} of {total}</div>
// //             <button onClick={() => setPage(page - 1)} disabled={page <= 1} aria-label="Previous page" className="px-2 text-lg disabled:opacity-40">‹</button>
// //             <button onClick={() => setPage(page + 1)} disabled={page >= totalPages} aria-label="Next page" className="px-2 text-lg disabled:opacity-40">›</button>
// //           </div>
// //         </div>
// //       </div>

// //       {showModal && (
// //         <Modal
// //           title={readOnly ? 'Goods Details' : editId ? 'Edit Goods' : 'Add New Goods'}
// //           onClose={() => setShowModal(false)}
// //         >
// //           <form onSubmit={handleSubmit}>
// //             <fieldset disabled={readOnly} className="p-6 space-y-6">
// //               <div>
// //                 <SectionTitle>Basic Details</SectionTitle>
// //                 <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
// //                   <Field label="Date *">
// //                     <input type="date" required value={form.date} onChange={(e) => setValue('date', e.target.value)} className={inputClass} />
// //                   </Field>
// //                   <Field label="Material Issue Slip *">
// //                     <Select
// //                       required value={form.materialIssue}
// //                       onChange={(e) => {
// //                         const id = e.target.value;
// //                         setForm((prev) => ({ ...prev, materialIssue: id, items: itemsFromIssue(id) }));
// //                       }}
// //                     >
// //                       <option value="">Select slip</option>
// //                       {refs.issues.map((i) => <option key={i._id} value={i._id}>{i.docNo || i.issueNo}</option>)}
// //                     </Select>
// //                   </Field>
// //                   <Field label="Type *">
// //                     <Select value={form.type} onChange={(e) => setValue('type', e.target.value)}>
// //                       <option value="SFG">Semi-Finished Goods</option>
// //                       <option value="FG">Finished Goods</option>
// //                     </Select>
// //                   </Field>
// //                 </div>
// //               </div>

// //               <div>
// //                 <SectionTitle>Raw Materials Used</SectionTitle>
// //                 {form.items.length === 0 ? (
// //                   <div className="border border-dashed border-gray-300 rounded-lg py-6 text-center text-sm text-gray-400">
// //                     {refs.issues.length === 0 ? 'No Material Issue Slips found' : 'Select a Material Issue Slip to see raw materials'}
// //                   </div>
// //                 ) : (
// //                   <div className="border border-gray-200 rounded-lg overflow-hidden">
// //                     <table className="w-full text-sm text-left">
// //                       <thead className="bg-[#063C3F] text-white">
// //                         <tr>
// //                           {['Raw Material', 'Issued', 'Available', 'Used Now'].map((h) => (
// //                             <th key={h} className="px-4 py-3 font-semibold">{h}</th>
// //                           ))}
// //                         </tr>
// //                       </thead>
// //                       <tbody>
// //                         {form.items.map((item, index) => (
// //                           <tr key={item.material} className="border-t border-gray-200">
// //                             <td className="px-4 py-2 font-medium text-[#151C26]">{item.name}</td>
// //                             <td className="px-4 py-2">{item.issuedQty}</td>
// //                             <td className="px-4 py-2">{item.issuedQty - item.usedBefore}</td>
// //                             <td className="px-4 py-2 w-40">
// //                               <input
// //                                 type="number" min="0" step="any" value={item.usedQty} className={inputClass}
// //                                 aria-label={`Used quantity of ${item.name}`}
// //                                 max={readOnly ? undefined : item.issuedQty - item.usedBefore}
// //                                 onChange={(e) => setValue('items', form.items.map((x, n) =>
// //                                   n === index ? { ...x, usedQty: e.target.value } : x))}
// //                               />
// //                             </td>
// //                           </tr>
// //                         ))}
// //                       </tbody>
// //                     </table>
// //                   </div>
// //                 )}
// //               </div>

// //               <div>
// //                 <SectionTitle>Output</SectionTitle>
// //                 <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
// //                   <Field label="Output Product *">
// //                     <Select required value={form.product} onChange={(e) => setValue('product', e.target.value)}>
// //                       <option value="">Select product</option>
// //                       {refs.products.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
// //                     </Select>
// //                   </Field>
// //                   <Field label="Output Quantity *">
// //                     <input type="number" required min="0.001" step="any" placeholder="e.g., 100" value={form.quantity} onChange={(e) => setValue('quantity', e.target.value)} className={inputClass} />
// //                   </Field>
// //                   <Field label="UOM *">
// //                     <Select required value={form.uom} onChange={(e) => setValue('uom', e.target.value)}>
// //                       <option value="">Select unit</option>
// //                       {refs.uoms.map((u) => <option key={u._id} value={u._id}>{u.name}</option>)}
// //                     </Select>
// //                   </Field>
// //                 </div>
// //               </div>
// //             </fieldset>

// //             <div className="sticky bottom-0 flex justify-end gap-3 px-6 py-4 bg-gray-50 border-t border-gray-200">
// //               <button type="button" onClick={() => setShowModal(false)} className="h-[44px] px-6 text-sm border border-gray-300 rounded-lg bg-white text-gray-600 hover:bg-gray-100">
// //                 {readOnly ? 'Close' : 'Cancel'}
// //               </button>
// //               {!readOnly && (
// //                 <button type="submit" className={`${primaryBtn} h-[44px] px-8`}>{editId ? 'Update' : 'Save'}</button>
// //               )}
// //             </div>
// //           </form>
// //         </Modal>
// //       )}
// //     </div>
// //   );
// // };

// // export default Goods;


// import React, { useState, useEffect, useRef } from 'react';
// import { createPortal } from 'react-dom';
// import axios from 'axios';
// import BASE_URL from '../../../config/Config';

// const FONT = { fontFamily: 'Roboto, Helvetica, Arial, sans-serif' };
// const today = () => new Date().toLocaleDateString('en-CA');
// const EMPTY_FORM = {
//   date: '', materialIssue: '', type: 'SFG',
//   product: '', quantity: '', uom: '', items: []
// };

// const inputClass = 'w-full h-[46px] border border-gray-300 rounded-lg px-3 text-sm text-gray-800 bg-white transition focus:outline-none focus:border-[#0A5C60] focus:ring-2 focus:ring-[#0A5C60]/15 disabled:bg-gray-100 disabled:text-gray-500';
// const filterClass = 'h-[45px] px-3 text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:border-[#0A5C60]';
// const checkboxClass = 'w-[18px] h-[18px] align-middle cursor-pointer accent-[#0A5C60]';
// const primaryBtn = 'bg-[#063C3F] text-white rounded-lg text-sm font-semibold hover:bg-[#0A5C60] transition disabled:opacity-50';
// const STATUS_CLASS = {
//   Draft: 'bg-yellow-100 text-yellow-700',
//   Posted: 'bg-green-100 text-green-700',
//   Cancelled: 'bg-red-100 text-red-700'
// };
// const idOf = (v) => v?._id || v || '';

// // Render the popup in body so it does not hide under the navbar
// const Modal = ({ title, onClose, children }) =>
//   createPortal(
//     <div className="fixed inset-0 bg-black/50 flex items-center justify-center" style={{ ...FONT, zIndex: 9999, padding: '88px 16px 16px' }}>
//       <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-full flex flex-col overflow-hidden">
//         <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
//           <h2 className="text-xl font-bold text-[#151C26]">{title}</h2>
//           <button type="button" onClick={onClose} aria-label="Close" className="w-9 h-9 rounded-full text-2xl leading-none text-gray-400 hover:bg-gray-100 hover:text-gray-700">×</button>
//         </div>
//         <div className="overflow-y-auto min-h-0">{children}</div>
//       </div>
//     </div>,
//     document.body
//   );

// const Field = ({ label, children }) => (
//   <label className="block text-sm font-medium text-gray-700">
//     <span className="block mb-1.5">{label}</span>
//     {children}
//   </label>
// );

// const Select = ({ children, ...props }) => (
//   <div className="relative">
//     <select {...props} className={`${inputClass} appearance-none pr-10`}>{children}</select>
//     <svg className="w-4 h-4 text-gray-500 absolute right-3 top-[15px] pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//       <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
//     </svg>
//   </div>
// );

// const SectionTitle = ({ children }) => (
//   <h3 className="text-xs font-bold uppercase tracking-wide text-[#0A5C60] mb-3">{children}</h3>
// );

// const Goods = () => {
//   const [rows, setRows] = useState([]);
//   const [search, setSearch] = useState('');
//   const [type, setType] = useState('');
//   const [status, setStatus] = useState('');
//   const [page, setPage] = useState(1);
//   const [limit, setLimit] = useState(5);
//   const [total, setTotal] = useState(0);
//   const [loading, setLoading] = useState(false);
//   const [refs, setRefs] = useState({ issues: [], products: [], uoms: [] });
//   const [showModal, setShowModal] = useState(false);
//   const [readOnly, setReadOnly] = useState(false);
//   const [editId, setEditId] = useState(null);
//   const [form, setForm] = useState(EMPTY_FORM);
//   const [openActionId, setOpenActionId] = useState(null);
//   const [selected, setSelected] = useState([]);
//   const actionMenuRef = useRef(null);
//   const token = localStorage.getItem('token');
//   const config = { headers: { Authorization: `Bearer ${token}` } };
//   const api = `${BASE_URL}/api/order-flow`;
//   const url = `${api}/goods`;
//   const totalPages = Math.max(1, Math.ceil(total / limit));

//   const allSelected = rows.length > 0 && rows.every((r) => selected.includes(r._id));
//   const someSelected = rows.some((r) => selected.includes(r._id));
//   const toggleAll = () => setSelected(allSelected ? [] : rows.map((r) => r._id));
//   const toggleRow = (id) =>
//     setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

//   // Close action menu on outside click
//   useEffect(() => {
//     const handleClickOutside = (e) => {
//       if (actionMenuRef.current && !actionMenuRef.current.contains(e.target)) setOpenActionId(null);
//     };
//     document.addEventListener('mousedown', handleClickOutside);
//     return () => document.removeEventListener('mousedown', handleClickOutside);
//   }, []);

//   useEffect(() => {
//     setSelected([]);
//     fetchData();
//   }, [page, limit, search, type, status]);

//   useEffect(() => {
//     fetchRefs();
//   }, []);

//   const fetchData = async () => {
//     setLoading(true);
//     try {
//       const res = await axios.get(url, { ...config, params: { page, limit, search, type, status } });
//       setRows(res.data.data || []);
//       setTotal(res.data.total || 0);
//     } catch (err) {
//       alert(err.response?.data?.message || 'Error loading goods');
//     } finally {
//       setLoading(false);
//     }
//   };

//   const fetchRefs = async () => {
//     const get = async (path) => {
//       try {
//         const res = await axios.get(`${api}/${path}`, { ...config, params: { limit: 500 } });
//         return res.data.data || [];
//       } catch (err) {
//         console.error(path, err.response?.data?.message || err.message);
//         return [];
//       }
//     };
//     const [issues, products, uoms] = await Promise.all([
//       get('goods/material-issues'), get('product'), get('uom')
//     ]);
//     setRefs({ issues, products, uoms });
//   };

//   // Fill raw materials from the selected Material Issue Slip
//   const itemsFromIssue = (issueId, saved = [], counted = false) => {
//     const issue = refs.issues.find((i) => i._id === issueId);
//     return (issue?.items || []).map((it) => {
//       const material = idOf(it.material);
//       const old = saved.find((s) => idOf(s.material) === material);
//       return {
//         material,
//         name: it.material?.name || material,
//         issuedQty: Number(it.issuedQty || 0),
//         usedBefore: Number(it.usedQty || 0) - (counted ? Number(old?.usedQty || 0) : 0),
//         usedQty: old?.usedQty ?? ''
//       };
//     });
//   };

//   const handleOpenAdd = () => {
//     setForm({ ...EMPTY_FORM, date: today() });
//     setEditId(null);
//     setReadOnly(false);
//     setShowModal(true);
//   };

//   const handleOpenRow = (row, view) => {
//     const materialIssue = idOf(row.materialIssue);
//     setForm({
//       date: row.date?.slice(0, 10) || today(),
//       materialIssue,
//       type: row.type,
//       product: idOf(row.product),
//       quantity: row.quantity,
//       uom: view ? idOf(row.uom) : findUom(idOf(row.product)),
//       items: itemsFromIssue(materialIssue, row.items, row.status !== 'Cancelled')
//     });
//     setEditId(row._id);
//     setReadOnly(view);
//     setOpenActionId(null);
//     setShowModal(true);
//   };

//   const setValue = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

//   // Find the UOM id that matches the unit set in Product Master
//   const findUom = (productId) => {
//     const product = refs.products.find((p) => p._id === productId);
//     const unit = String(product?.uom || '').trim().toLowerCase();
//     if (!unit) return '';
//     const match = refs.uoms.find((u) =>
//       [u._id, u.name, u.code, u.symbol].some((v) => String(v || '').trim().toLowerCase() === unit));
//     return match?._id || '';
//   };

//   const handleSubmit = async (e) => {
//     e.preventDefault();
//     const used = form.items.filter((i) => Number(i.usedQty) > 0);
//     if (!used.length) return alert('Enter used quantity for at least one raw material');
//     if (!form.uom) return alert('The unit of this product does not match any unit in UOM Master');

//     const body = {
//       ...form,
//       quantity: Number(form.quantity),
//       items: used.map((i) => ({ material: i.material, usedQty: Number(i.usedQty) }))
//     };
//     try {
//       if (editId) await axios.put(`${url}/${editId}`, body, config);
//       else await axios.post(url, body, config);
//       setShowModal(false);
//       fetchData();
//       fetchRefs();
//     } catch (err) {
//       alert(err.response?.data?.message || 'Error saving record');
//     }
//   };

//   const handleAction = async (id, action) => {
//     setOpenActionId(null);
//     if (!window.confirm(`Are you sure you want to ${action} this entry?`)) return;
//     try {
//       await axios.patch(`${url}/${id}/${action}`, {}, config);
//       fetchData();
//       fetchRefs();
//     } catch (err) {
//       alert(err.response?.data?.message || 'Action failed');
//     }
//   };

//   const handleDelete = async (row) => {
//     setOpenActionId(null);
//     if (!window.confirm(`Are you sure you want to delete ${row.goodsNo}?`)) return;
//     try {
//       await axios.delete(`${url}/${row._id}`, config);
//       // If this was the only row on the page, go to the previous page
//       if (rows.length === 1 && page > 1) setPage(page - 1);
//       else fetchData();
//       fetchRefs();
//     } catch (err) {
//       alert(err.response?.data?.message || 'Error deleting record');
//     }
//   };

//   const menuItem = 'w-full text-left px-4 py-2.5 text-sm hover:bg-gray-50';

//   return (
//     <div className="p-6 bg-[#F8FFFC] min-h-screen" style={FONT}>
//       <div className="mb-6">
//         <h1 className="text-2xl font-bold text-[#151C26]">Goods (SFG / FG)</h1>
//         <p className="text-sm text-gray-600 mt-1">
//           Record production from raw materials issued through Material Issue Slips
//         </p>
//       </div>

//       <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6 flex flex-wrap items-center justify-between gap-4">
//         <div className="flex flex-wrap flex-1 gap-4">
//           <input
//             type="text"
//             placeholder="Search by goods number..."
//             value={search}
//             onChange={(e) => { setSearch(e.target.value); setPage(1); }}
//             className={`${filterClass} flex-1 max-w-xl`}
//           />
//           <select value={type} onChange={(e) => { setType(e.target.value); setPage(1); }} className={filterClass}>
//             <option value="">All Types</option>
//             <option value="SFG">SFG</option>
//             <option value="FG">FG</option>
//           </select>
//           <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className={filterClass}>
//             <option value="">All Status</option>
//             {Object.keys(STATUS_CLASS).map((s) => <option key={s} value={s}>{s}</option>)}
//           </select>
//         </div>
//         <button onClick={handleOpenAdd} className={`${primaryBtn} flex items-center gap-3 px-6 h-[45px]`}>
//           <span className="text-xl leading-none">+</span> Add Goods
//         </button>
//       </div>

//       <div className="bg-white rounded-xl shadow-sm border border-gray-200">
//         <table className="w-full text-sm text-left">
//           <thead>
//             <tr className="bg-[#063C3F] text-white">
//               <th className="px-6 py-5 w-20 rounded-tl-xl">
//                 <input
//                   type="checkbox" aria-label="Select all" checked={allSelected}
//                   ref={(el) => { if (el) el.indeterminate = someSelected && !allSelected; }}
//                   onChange={toggleAll} className={checkboxClass}
//                 />
//               </th>
//               {['Goods No.', 'Date', 'Issue Slip', 'Type', 'Product', 'Quantity', 'Status'].map((h) => (
//                 <th key={h} className="px-3 py-5 font-bold">{h}</th>
//               ))}
//               <th className="px-6 py-5 font-bold text-right rounded-tr-xl">Actions</th>
//             </tr>
//           </thead>
//           <tbody>
//             {loading || rows.length === 0 ? (
//               <tr>
//                 <td colSpan={9} className="p-10 text-center text-gray-400">
//                   {loading ? 'Loading...' : 'No records found'}
//                 </td>
//               </tr>
//             ) : (
//               rows.map((row) => (
//                 <tr key={row._id} className="border-b border-gray-200 hover:bg-gray-50 transition">
//                   <td className="px-6 py-5">
//                     <input
//                       type="checkbox" aria-label={`Select ${row.goodsNo}`}
//                       checked={selected.includes(row._id)}
//                       onChange={() => toggleRow(row._id)} className={checkboxClass}
//                     />
//                   </td>
//                   <td className="px-3 py-5 font-bold text-[#151C26]">{row.goodsNo}</td>
//                   <td className="px-3 py-5">{new Date(row.date).toLocaleDateString('en-IN')}</td>
//                   <td className="px-3 py-5">{row.materialIssue?.docNo || '-'}</td>
//                   <td className="px-3 py-5">{row.type}</td>
//                   <td className="px-3 py-5">{row.product?.name || refs.products.find((p) => p._id === idOf(row.product))?.name || '-'}</td>
//                   <td className="px-3 py-5">{row.quantity} {refs.uoms.find((u) => u._id === idOf(row.uom))?.name}</td>
//                   <td className="px-3 py-5">
//                     <span className={`px-3 py-1 rounded-full text-xs font-medium ${STATUS_CLASS[row.status]}`}>{row.status}</span>
//                   </td>
//                   <td className="px-6 py-5 text-right relative">
//                     <button
//                       onClick={() => setOpenActionId(openActionId === row._id ? null : row._id)}
//                       aria-label="Actions" className="px-2 text-xl font-bold text-gray-600 rounded-md hover:bg-gray-100"
//                     >⋮</button>
//                     {openActionId === row._id && (
//                       <div ref={actionMenuRef} className="absolute right-6 top-14 w-40 bg-white rounded-lg shadow-lg border border-gray-200 z-50 py-1">
//                         <button onClick={() => handleOpenRow(row, true)} className={`${menuItem} text-gray-700`}>View Details</button>
//                         {row.status === 'Draft' && (
//                           <>
//                             <button onClick={() => handleOpenRow(row, false)} className={`${menuItem} text-gray-700`}>Edit</button>
//                             <button onClick={() => handleAction(row._id, 'post')} className={`${menuItem} text-gray-700`}>Post</button>
//                             <button onClick={() => handleAction(row._id, 'cancel')} className={`${menuItem} text-red-600`}>Cancel</button>
//                           </>
//                         )}
//                         {['Draft', 'Cancelled'].includes(row.status) && (
//                           <button onClick={() => handleDelete(row)} className={`${menuItem} text-red-600`}>Delete</button>
//                         )}
//                         {row.status === 'Posted' && !row.linked && (
//                           <button onClick={() => handleAction(row._id, 'cancel')} className={`${menuItem} text-red-600`}>Cancel</button>
//                         )}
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
//             Total: {total} record(s)
//             {selected.length > 0 && ` | ${selected.length} selected`}
//           </div>
//           <div className="flex items-center gap-3">
//             <label className="flex items-center gap-1">
//               Rows per page:
//               <select
//                 value={limit}
//                 onChange={(e) => { setLimit(Number(e.target.value)); setPage(1); }}
//                 className="border border-gray-200 rounded px-2 py-1"
//               >
//                 {[5, 10, 25, 50].map((n) => <option key={n} value={n}>{n}</option>)}
//               </select>
//             </label>
//             <div>{total === 0 ? 0 : (page - 1) * limit + 1}–{Math.min(page * limit, total)} of {total}</div>
//             <button onClick={() => setPage(page - 1)} disabled={page <= 1} aria-label="Previous page" className="px-2 text-lg disabled:opacity-40">‹</button>
//             <button onClick={() => setPage(page + 1)} disabled={page >= totalPages} aria-label="Next page" className="px-2 text-lg disabled:opacity-40">›</button>
//           </div>
//         </div>
//       </div>

//       {showModal && (
//         <Modal
//           title={readOnly ? 'Goods Details' : editId ? 'Edit Goods' : 'Add New Goods'}
//           onClose={() => setShowModal(false)}
//         >
//           <form onSubmit={handleSubmit}>
//             <fieldset disabled={readOnly} className="p-6 space-y-6">
//               <div>
//                 <SectionTitle>Basic Details</SectionTitle>
//                 <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
//                   <Field label="Date *">
//                     <input type="date" required value={form.date} onChange={(e) => setValue('date', e.target.value)} className={inputClass} />
//                   </Field>
//                   <Field label="Material Issue Slip *">
//                     <Select
//                       required value={form.materialIssue}
//                       onChange={(e) => {
//                         const id = e.target.value;
//                         setForm((prev) => ({ ...prev, materialIssue: id, items: itemsFromIssue(id) }));
//                       }}
//                     >
//                       <option value="">Select slip</option>
//                       {refs.issues.map((i) => <option key={i._id} value={i._id}>{i.docNo || i.issueNo}</option>)}
//                     </Select>
//                   </Field>
//                   <Field label="Type *">
//                     <Select
//                       value={form.type}
//                       onChange={(e) => setForm((prev) => ({ ...prev, type: e.target.value, product: '', uom: '' }))}
//                     >
//                       <option value="SFG">Semi-Finished Goods</option>
//                       <option value="FG">Finished Goods</option>
//                     </Select>
//                   </Field>
//                 </div>
//               </div>

//               <div>
//                 <SectionTitle>Raw Materials Used</SectionTitle>
//                 {form.items.length === 0 ? (
//                   <div className="border border-dashed border-gray-300 rounded-lg py-6 text-center text-sm text-gray-400">
//                     {refs.issues.length === 0 ? 'No Material Issue Slips found' : 'Select a Material Issue Slip to see raw materials'}
//                   </div>
//                 ) : (
//                   <div className="border border-gray-200 rounded-lg overflow-hidden">
//                     <table className="w-full text-sm text-left">
//                       <thead className="bg-[#063C3F] text-white">
//                         <tr>
//                           {['Raw Material', 'Issued', 'Available', 'Used Now'].map((h) => (
//                             <th key={h} className="px-4 py-3 font-semibold">{h}</th>
//                           ))}
//                         </tr>
//                       </thead>
//                       <tbody>
//                         {form.items.map((item, index) => (
//                           <tr key={item.material} className="border-t border-gray-200">
//                             <td className="px-4 py-2 font-medium text-[#151C26]">{item.name}</td>
//                             <td className="px-4 py-2">{item.issuedQty}</td>
//                             <td className="px-4 py-2">{item.issuedQty - item.usedBefore}</td>
//                             <td className="px-4 py-2 w-40">
//                               <input
//                                 type="number" min="0" step="any" value={item.usedQty} className={inputClass}
//                                 aria-label={`Used quantity of ${item.name}`}
//                                 max={readOnly ? undefined : item.issuedQty - item.usedBefore}
//                                 onChange={(e) => setValue('items', form.items.map((x, n) =>
//                                   n === index ? { ...x, usedQty: e.target.value } : x))}
//                               />
//                             </td>
//                           </tr>
//                         ))}
//                       </tbody>
//                     </table>
//                   </div>
//                 )}
//               </div>

//               <div>
//                 <SectionTitle>Output</SectionTitle>
//                 <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
//                   <Field label="Output Product *">
//                     <Select
//                       required value={form.product}
//                       onChange={(e) => {
//                         const id = e.target.value;
//                         setForm((prev) => ({ ...prev, product: id, uom: findUom(id) }));
//                       }}
//                     >
//                       <option value="">Select product</option>
//                       {refs.products
//                         .filter((p) => p.category === form.type)
//                         .map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
//                     </Select>
//                   </Field>
//                   <Field label="Output Quantity *">
//                     <input type="number" required min="0.001" step="any" placeholder="e.g., 100" value={form.quantity} onChange={(e) => setValue('quantity', e.target.value)} className={inputClass} />
//                   </Field>
//                   <Field label="UOM *">
//                     <Select disabled value={form.uom}>
//                       <option value="">Auto from product</option>
//                       {refs.uoms.map((u) => <option key={u._id} value={u._id}>{u.name}</option>)}
//                     </Select>
//                   </Field>
//                 </div>
//               </div>
//             </fieldset>

//             <div className="sticky bottom-0 flex justify-end gap-3 px-6 py-4 bg-gray-50 border-t border-gray-200">
//               <button type="button" onClick={() => setShowModal(false)} className="h-[44px] px-6 text-sm border border-gray-300 rounded-lg bg-white text-gray-600 hover:bg-gray-100">
//                 {readOnly ? 'Close' : 'Cancel'}
//               </button>
//               {!readOnly && (
//                 <button type="submit" className={`${primaryBtn} h-[44px] px-8`}>{editId ? 'Update' : 'Save'}</button>
//               )}
//             </div>
//           </form>
//         </Modal>
//       )}
//     </div>
//   );
// };

// export default Goods;



import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import axios from 'axios';
import BASE_URL from '../../../config/Config';

const FONT = { fontFamily: 'Roboto, Helvetica, Arial, sans-serif' };
const today = () => new Date().toLocaleDateString('en-CA');
const EMPTY_FORM = {
  date: '', materialIssue: '', type: 'SFG',
  product: '', quantity: '', uom: '', items: []
};

const inputClass = 'w-full h-[46px] border border-gray-300 rounded-lg px-3 text-sm text-gray-800 bg-white transition focus:outline-none focus:border-[#0A5C60] focus:ring-2 focus:ring-[#0A5C60]/15 disabled:bg-gray-100 disabled:text-gray-500';
const filterClass = 'h-[45px] px-3 text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:border-[#0A5C60]';
const checkboxClass = 'w-[18px] h-[18px] align-middle cursor-pointer accent-[#0A5C60]';
const primaryBtn = 'bg-[#063C3F] text-white rounded-lg text-sm font-semibold hover:bg-[#0A5C60] transition disabled:opacity-50';
const STATUS_CLASS = {
  Draft: 'bg-yellow-100 text-yellow-700',
  Posted: 'bg-green-100 text-green-700',
  Cancelled: 'bg-red-100 text-red-700'
};
const idOf = (v) => v?._id || v || '';

// Render the popup in body so it does not hide under the navbar
const Modal = ({ title, onClose, children }) =>
  createPortal(
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center" style={{ ...FONT, zIndex: 9999, padding: '88px 16px 16px' }}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-full flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-8 py-5 bg-[#063C3F] shrink-0">
          <h2 className="text-xl font-bold text-white">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="w-9 h-9 rounded-full text-2xl leading-none text-white/70 hover:bg-white/10 hover:text-white">×</button>
        </div>
        <div className="overflow-y-auto min-h-0">{children}</div>
      </div>
    </div>,
    document.body
  );

const Field = ({ label, children }) => (
  <label className="block text-sm font-medium text-gray-700">
    <span className="block mb-1.5">{label}</span>
    {children}
  </label>
);

const Select = ({ children, ...props }) => (
  <div className="relative">
    <select {...props} className={`${inputClass} appearance-none pr-10`}>{children}</select>
    <svg className="w-4 h-4 text-gray-500 absolute right-3 top-[15px] pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
    </svg>
  </div>
);

const SectionTitle = ({ children }) => (
  <h3 className="text-xs font-bold uppercase tracking-wide text-[#0A5C60] mb-3">{children}</h3>
);

// Browser ke window.confirm ki jagah app ke design wala popup
const ConfirmPopup = ({ title, message, confirmText, danger, onConfirm, onClose }) =>
  createPortal(
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4" style={{ ...FONT, zIndex: 9999 }}>
      <div role="dialog" aria-modal="true" aria-label={title} className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
        <h2 className="bg-[#063C3F] text-white text-xl font-bold px-8 py-5">{title}</h2>
        <p className="px-8 py-6 text-sm text-gray-700">{message}</p>
        <div className="flex justify-end gap-3 px-8 pb-5">
          <button type="button" onClick={onClose} className="h-[44px] px-6 text-sm border border-gray-300 rounded-lg bg-white text-gray-600 hover:bg-gray-100">
            Close
          </button>
          <button type="button" onClick={onConfirm} className={`h-[44px] px-8 ${danger ? 'bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-semibold' : primaryBtn}`}>
            {confirmText}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );

// View Details: label - value rows aur materials ki table
const GoodsDetails = ({ rows, items, onClose }) => (
  <>
    <div className="px-8 py-2">
      {rows.map(([label, value]) => (
        <div key={label} className="flex justify-between gap-6 py-3.5 border-b border-gray-200 text-sm">
          <span className="text-gray-500">{label}</span>
          <span className="font-semibold text-[#151C26] text-right break-words min-w-0">{value || '-'}</span>
        </div>
      ))}
      <h3 className="font-bold text-[#151C26] mt-5 mb-2">Raw materials used</h3>
      {items.length === 0 ? (
        <p className="text-sm text-gray-500">No raw materials recorded.</p>
      ) : (
        <div className="border border-gray-200 rounded-lg overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500">
              <tr>{['Raw material', 'Issued', 'Used'].map((h, n) => <th key={h} className={`px-4 py-2.5 font-medium ${n ? 'text-right' : 'text-left'}`}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {items.map((i, n) => (
                <tr key={n} className="border-t border-gray-200 text-right">
                  <td className="px-4 py-2.5 text-left">{i.name}</td>
                  <td className="px-4">{i.issued ?? '-'}</td>
                  <td className="px-4 font-semibold">{i.used}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
    <div className="flex justify-end px-8 py-4">
      <button type="button" onClick={onClose} className="h-[44px] px-6 text-sm border border-gray-300 rounded-lg bg-white text-gray-600 hover:bg-gray-100">Close</button>
    </div>
  </>
);

const Goods = () => {
  const [rows, setRows] = useState([]);
  const [search, setSearch] = useState('');
  const [type, setType] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(5);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [refs, setRefs] = useState({ issues: [], products: [], uoms: [] });
  const [showModal, setShowModal] = useState(false);
  const [readOnly, setReadOnly] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [openActionId, setOpenActionId] = useState(null);
  const [selected, setSelected] = useState([]);
  const [confirmBox, setConfirmBox] = useState(null);
  const actionMenuRef = useRef(null);
  const token = localStorage.getItem('token');
  const config = { headers: { Authorization: `Bearer ${token}` } };
  const api = `${BASE_URL}/api/order-flow`;
  const url = `${api}/goods`;
  const totalPages = Math.max(1, Math.ceil(total / limit));

  const allSelected = rows.length > 0 && rows.every((r) => selected.includes(r._id));
  const someSelected = rows.some((r) => selected.includes(r._id));
  const toggleAll = () => setSelected(allSelected ? [] : rows.map((r) => r._id));
  const toggleRow = (id) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  // Close action menu on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (actionMenuRef.current && !actionMenuRef.current.contains(e.target)) setOpenActionId(null);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    setSelected([]);
    fetchData();
  }, [page, limit, search, type, status]);

  useEffect(() => {
    fetchRefs();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await axios.get(url, { ...config, params: { page, limit, search, type, status } });
      setRows(res.data.data || []);
      setTotal(res.data.total || 0);
    } catch (err) {
      alert(err.response?.data?.message || 'Error loading goods');
    } finally {
      setLoading(false);
    }
  };

  const fetchRefs = async () => {
    const get = async (path) => {
      try {
        const res = await axios.get(`${api}/${path}`, { ...config, params: { limit: 500 } });
        return res.data.data || [];
      } catch (err) {
        console.error(path, err.response?.data?.message || err.message);
        return [];
      }
    };
    const [issues, products, uoms] = await Promise.all([
      get('goods/material-issues'), get('product'), get('uom')
    ]);
    setRefs({ issues, products, uoms });
  };

  // Fill raw materials from the selected Material Issue Slip
  const itemsFromIssue = (issueId, saved = [], counted = false) => {
    const issue = refs.issues.find((i) => i._id === issueId);
    return (issue?.items || []).map((it) => {
      const material = idOf(it.material);
      const old = saved.find((s) => idOf(s.material) === material);
      return {
        material,
        name: it.material?.name || material,
        issuedQty: Number(it.issuedQty || 0),
        usedBefore: Number(it.usedQty || 0) - (counted ? Number(old?.usedQty || 0) : 0),
        usedQty: old?.usedQty ?? ''
      };
    });
  };

  const handleOpenAdd = () => {
    setForm({ ...EMPTY_FORM, date: today() });
    setEditId(null);
    setReadOnly(false);
    setShowModal(true);
  };

  const handleOpenRow = (row, view) => {
    const materialIssue = idOf(row.materialIssue);
    setForm({
      date: row.date?.slice(0, 10) || today(),
      materialIssue,
      type: row.type,
      product: idOf(row.product),
      quantity: row.quantity,
      uom: view ? idOf(row.uom) : findUom(idOf(row.product)),
      items: itemsFromIssue(materialIssue, row.items, row.status !== 'Cancelled')
    });
    setEditId(row._id);
    setReadOnly(view);
    setOpenActionId(null);
    setShowModal(true);
  };

  const setValue = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  // Find the UOM id that matches the unit set in Product Master
  const findUom = (productId) => {
    const product = refs.products.find((p) => p._id === productId);
    const unit = String(product?.uom || '').trim().toLowerCase();
    if (!unit) return '';
    const match = refs.uoms.find((u) =>
      [u._id, u.name, u.code, u.symbol].some((v) => String(v || '').trim().toLowerCase() === unit));
    return match?._id || '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const used = form.items.filter((i) => Number(i.usedQty) > 0);
    if (!used.length) return alert('Enter used quantity for at least one raw material');
    if (!form.uom) return alert('The unit of this product does not match any unit in UOM Master');

    const body = {
      ...form,
      quantity: Number(form.quantity),
      items: used.map((i) => ({ material: i.material, usedQty: Number(i.usedQty) }))
    };
    try {
      if (editId) await axios.put(`${url}/${editId}`, body, config);
      else await axios.post(url, body, config);
      setShowModal(false);
      fetchData();
      fetchRefs();
    } catch (err) {
      alert(err.response?.data?.message || 'Error saving record');
    }
  };

  // Menu se popup kholo; kaam popup ke button par hoga
  const askConfirm = (row, action) => {
    setOpenActionId(null);
    setConfirmBox({ row, action });
  };

  const handleAction = async (id, action) => {
    try {
      await axios.patch(`${url}/${id}/${action}`, {}, config);
      fetchData();
      fetchRefs();
    } catch (err) {
      alert(err.response?.data?.message || 'Action failed');
    }
  };

  const handleDelete = async (row) => {
    try {
      await axios.delete(`${url}/${row._id}`, config);
      // If this was the only row on the page, go to the previous page
      if (rows.length === 1 && page > 1) setPage(page - 1);
      else fetchData();
      fetchRefs();
    } catch (err) {
      alert(err.response?.data?.message || 'Error deleting record');
    }
  };

  const confirmYes = () => {
    const { row, action } = confirmBox;
    setConfirmBox(null); // popup turant band, double click se do baar post nahi hoga
    if (action === 'delete') handleDelete(row);
    else handleAction(row._id, action);
  };

  // View Details ke liye data
  const viewRow = readOnly ? rows.find((r) => r._id === editId) : null;
  const details = viewRow && {
    rows: [
      ['Goods No.', viewRow.goodsNo],
      ['Date', new Date(viewRow.date).toLocaleDateString('en-IN')],
      ['Issue Slip', viewRow.materialIssue?.docNo],
      ['Type', viewRow.type === 'FG' ? 'Finished Goods' : 'Semi-Finished Goods'],
      ['Output Product', viewRow.product?.name || refs.products.find((p) => p._id === idOf(viewRow.product))?.name],
      ['Output Quantity', `${viewRow.quantity} ${refs.uoms.find((u) => u._id === idOf(viewRow.uom))?.name || ''}`],
      ['Status', viewRow.status]
    ],
    items: (viewRow.items || []).map((i) => {
      const found = form.items.find((x) => x.material === idOf(i.material));
      return { name: i.material?.name || found?.name || '-', issued: found?.issuedQty, used: i.usedQty };
    })
  };

  const menuItem = 'w-full text-left px-4 py-2.5 text-sm hover:bg-gray-50';

  return (
    <div className="p-6 bg-[#F8FFFC] min-h-screen" style={FONT}>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-[#151C26]">Goods (SFG / FG)</h1>
        <p className="text-sm text-gray-600 mt-1">
          Record production from raw materials issued through Material Issue Slips
        </p>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap flex-1 gap-4">
          <input
            type="text"
            placeholder="Search by goods number..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className={`${filterClass} flex-1 max-w-xl`}
          />
          <select value={type} onChange={(e) => { setType(e.target.value); setPage(1); }} className={filterClass}>
            <option value="">All Types</option>
            <option value="SFG">SFG</option>
            <option value="FG">FG</option>
          </select>
          <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className={filterClass}>
            <option value="">All Status</option>
            {Object.keys(STATUS_CLASS).map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <button onClick={handleOpenAdd} className={`${primaryBtn} flex items-center gap-3 px-6 h-[45px]`}>
          <span className="text-xl leading-none">+</span> Add Goods
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        <table className="w-full text-sm text-left">
          <thead>
            <tr className="bg-[#063C3F] text-white">
              <th className="px-6 py-5 w-20 rounded-tl-xl">
                <input
                  type="checkbox" aria-label="Select all" checked={allSelected}
                  ref={(el) => { if (el) el.indeterminate = someSelected && !allSelected; }}
                  onChange={toggleAll} className={checkboxClass}
                />
              </th>
              {['Goods No.', 'Date', 'Issue Slip', 'Type', 'Product', 'Quantity', 'Status'].map((h) => (
                <th key={h} className="px-3 py-5 font-bold">{h}</th>
              ))}
              <th className="px-6 py-5 font-bold text-right rounded-tr-xl">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading || rows.length === 0 ? (
              <tr>
                <td colSpan={9} className="p-10 text-center text-gray-400">
                  {loading ? 'Loading...' : 'No records found'}
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row._id} className="border-b border-gray-200 hover:bg-gray-50 transition">
                  <td className="px-6 py-5">
                    <input
                      type="checkbox" aria-label={`Select ${row.goodsNo}`}
                      checked={selected.includes(row._id)}
                      onChange={() => toggleRow(row._id)} className={checkboxClass}
                    />
                  </td>
                  <td className="px-3 py-5 font-bold text-[#151C26]">{row.goodsNo}</td>
                  <td className="px-3 py-5">{new Date(row.date).toLocaleDateString('en-IN')}</td>
                  <td className="px-3 py-5">{row.materialIssue?.docNo || '-'}</td>
                  <td className="px-3 py-5">{row.type}</td>
                  <td className="px-3 py-5">{row.product?.name || refs.products.find((p) => p._id === idOf(row.product))?.name || '-'}</td>
                  <td className="px-3 py-5">{row.quantity} {refs.uoms.find((u) => u._id === idOf(row.uom))?.name}</td>
                  <td className="px-3 py-5">
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${STATUS_CLASS[row.status]}`}>{row.status}</span>
                  </td>
                  <td className="px-6 py-5 text-right relative">
                    <button
                      onClick={() => setOpenActionId(openActionId === row._id ? null : row._id)}
                      aria-label="Actions" className="px-2 text-xl font-bold text-gray-600 rounded-md hover:bg-gray-100"
                    >⋮</button>
                    {openActionId === row._id && (
                      <div ref={actionMenuRef} className="absolute right-6 top-14 w-40 bg-white rounded-lg shadow-lg border border-gray-200 z-50 py-1">
                        <button onClick={() => handleOpenRow(row, true)} className={`${menuItem} text-gray-700`}>View Details</button>
                        {row.status === 'Draft' && (
                          <>
                            <button onClick={() => handleOpenRow(row, false)} className={`${menuItem} text-gray-700`}>Edit</button>
                            <button onClick={() => askConfirm(row, 'post')} className={`${menuItem} text-gray-700`}>Post</button>
                            <button onClick={() => askConfirm(row, 'cancel')} className={`${menuItem} text-red-600`}>Cancel</button>
                          </>
                        )}
                        {['Draft', 'Cancelled'].includes(row.status) && (
                          <button onClick={() => askConfirm(row, 'delete')} className={`${menuItem} text-red-600`}>Delete</button>
                        )}
                        {row.status === 'Posted' && !row.linked && (
                          <button onClick={() => askConfirm(row, 'cancel')} className={`${menuItem} text-red-600`}>Cancel</button>
                        )}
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
            Total: {total} record(s)
            {selected.length > 0 && ` | ${selected.length} selected`}
          </div>
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-1">
              Rows per page:
              <select
                value={limit}
                onChange={(e) => { setLimit(Number(e.target.value)); setPage(1); }}
                className="border border-gray-200 rounded px-2 py-1"
              >
                {[5, 10, 25, 50].map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </label>
            <div>{total === 0 ? 0 : (page - 1) * limit + 1}–{Math.min(page * limit, total)} of {total}</div>
            <button onClick={() => setPage(page - 1)} disabled={page <= 1} aria-label="Previous page" className="px-2 text-lg disabled:opacity-40">‹</button>
            <button onClick={() => setPage(page + 1)} disabled={page >= totalPages} aria-label="Next page" className="px-2 text-lg disabled:opacity-40">›</button>
          </div>
        </div>
      </div>

      {confirmBox && (
        <ConfirmPopup
          title={`${{ post: 'Post', cancel: 'Cancel', delete: 'Delete' }[confirmBox.action]} Goods`}
          message={`Are you sure you want to ${confirmBox.action} ${confirmBox.row.goodsNo}?`}
          confirmText={{ post: 'Post', cancel: 'Cancel entry', delete: 'Delete' }[confirmBox.action]}
          danger={confirmBox.action !== 'post'}
          onConfirm={confirmYes}
          onClose={() => setConfirmBox(null)}
        />
      )}

      {showModal && (
        <Modal
          title={readOnly ? 'Goods Details' : editId ? 'Edit Goods' : 'Add New Goods'}
          onClose={() => setShowModal(false)}
        >
          {details ? (
            <GoodsDetails {...details} onClose={() => setShowModal(false)} />
          ) : (
          <form onSubmit={handleSubmit}>
            <fieldset disabled={readOnly} className="p-6 space-y-6">
              <div>
                <SectionTitle>Basic Details</SectionTitle>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <Field label="Date *">
                    <input type="date" required value={form.date} onChange={(e) => setValue('date', e.target.value)} className={inputClass} />
                  </Field>
                  <Field label="Material Issue Slip *">
                    <Select
                      required value={form.materialIssue}
                      onChange={(e) => {
                        const id = e.target.value;
                        setForm((prev) => ({ ...prev, materialIssue: id, items: itemsFromIssue(id) }));
                      }}
                    >
                      <option value="">Select slip</option>
                      {refs.issues.map((i) => <option key={i._id} value={i._id}>{i.docNo || i.issueNo}</option>)}
                    </Select>
                  </Field>
                  <Field label="Type *">
                    <Select
                      value={form.type}
                      onChange={(e) => setForm((prev) => ({ ...prev, type: e.target.value, product: '', uom: '' }))}
                    >
                      <option value="SFG">Semi-Finished Goods</option>
                      <option value="FG">Finished Goods</option>
                    </Select>
                  </Field>
                </div>
              </div>

              <div>
                <SectionTitle>Raw Materials Used</SectionTitle>
                {form.items.length === 0 ? (
                  <div className="border border-dashed border-gray-300 rounded-lg py-6 text-center text-sm text-gray-400">
                    {refs.issues.length === 0 ? 'No Material Issue Slips found' : 'Select a Material Issue Slip to see raw materials'}
                  </div>
                ) : (
                  <div className="border border-gray-200 rounded-lg overflow-hidden">
                    <table className="w-full text-sm text-left">
                      <thead className="bg-[#063C3F] text-white">
                        <tr>
                          {['Raw Material', 'Issued', 'Available', 'Used Now'].map((h) => (
                            <th key={h} className="px-4 py-3 font-semibold">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {form.items.map((item, index) => (
                          <tr key={item.material} className="border-t border-gray-200">
                            <td className="px-4 py-2 font-medium text-[#151C26]">{item.name}</td>
                            <td className="px-4 py-2">{item.issuedQty}</td>
                            <td className="px-4 py-2">{item.issuedQty - item.usedBefore}</td>
                            <td className="px-4 py-2 w-40">
                              <input
                                type="number" min="0" step="any" value={item.usedQty} className={inputClass}
                                aria-label={`Used quantity of ${item.name}`}
                                max={readOnly ? undefined : item.issuedQty - item.usedBefore}
                                onChange={(e) => setValue('items', form.items.map((x, n) =>
                                  n === index ? { ...x, usedQty: e.target.value } : x))}
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div>
                <SectionTitle>Output</SectionTitle>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <Field label="Output Product *">
                    <Select
                      required value={form.product}
                      onChange={(e) => {
                        const id = e.target.value;
                        setForm((prev) => ({ ...prev, product: id, uom: findUom(id) }));
                      }}
                    >
                      <option value="">Select product</option>
                      {refs.products
                        .filter((p) => p.category === form.type)
                        .map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
                    </Select>
                  </Field>
                  <Field label="Output Quantity *">
                    <input type="number" required min="0.001" step="any" placeholder="e.g., 100" value={form.quantity} onChange={(e) => setValue('quantity', e.target.value)} className={inputClass} />
                  </Field>
                  <Field label="UOM *">
                    <Select disabled value={form.uom}>
                      <option value="">Auto from product</option>
                      {refs.uoms.map((u) => <option key={u._id} value={u._id}>{u.name}</option>)}
                    </Select>
                  </Field>
                </div>
              </div>
            </fieldset>

            <div className="sticky bottom-0 flex justify-end gap-3 px-6 py-4 bg-gray-50 border-t border-gray-200">
              <button type="button" onClick={() => setShowModal(false)} className="h-[44px] px-6 text-sm border border-gray-300 rounded-lg bg-white text-gray-600 hover:bg-gray-100">
                {readOnly ? 'Close' : 'Cancel'}
              </button>
              {!readOnly && (
                <button type="submit" className={`${primaryBtn} h-[44px] px-8`}>{editId ? 'Update' : 'Save'}</button>
              )}
            </div>
          </form>
          )}
        </Modal>
      )}
    </div>
  );
};

export default Goods;