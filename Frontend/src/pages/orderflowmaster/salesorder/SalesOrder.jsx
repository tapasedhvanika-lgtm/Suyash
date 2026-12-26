// import React, { useState, useEffect, useCallback, useRef } from 'react';
// import { createPortal } from 'react-dom';
// import axios from 'axios';
// import BASE_URL from '../../../config/Config';
// import CustomerMaster from '../customermaster/CustomerMaster';

// const API = `${BASE_URL}/api/order-flow/tx/sales-order`;
// const api = async (path = '', method = 'GET', data, params) =>
//   (await axios({ url: API + path, method, data, params, headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } })).data;
// const msg = (e) => e.response?.data?.message || e.message;
// const day = (d) => (d ? String(d).slice(0, 10) : '');
// const ROW = { itemId: '', qty: 1, rate: 0, taxPercent: '' };
// const input = 'w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:border-[#0A5C60]';
// const primary = 'bg-[#063C3F] text-white rounded-lg text-sm font-semibold px-5 py-2.5 hover:bg-[#0A5C60] disabled:opacity-50';
// const plain = 'border border-gray-300 rounded-lg text-sm px-4 py-2 text-gray-600 hover:bg-gray-50 disabled:opacity-40';

// const NEXT = {
//   Draft: ['Confirmed', 'Cancelled'],
//   Confirmed: ['In Progress', 'Cancelled'],
//   'In Progress': ['Completed', 'Cancelled'],
//   Completed: [],
//   Cancelled: [],
// };
// const BADGE = {
//   Draft: 'bg-yellow-100 text-yellow-700',
//   Confirmed: 'bg-blue-100 text-blue-700',
//   'In Progress': 'bg-purple-100 text-purple-700',
//   Completed: 'bg-green-100 text-green-700',
//   Cancelled: 'bg-red-100 text-red-700',
// };
// const item = 'block w-full text-left px-3 py-2 text-sm rounded hover:bg-gray-100 disabled:opacity-40 disabled:hover:bg-transparent';

// const Field = ({ label, children }) => (
//   <label className="block text-sm font-medium text-gray-700"><span className="block mb-1">{label}</span>{children}</label>
// );


// const PAGE_SIZES = [5, 10, 25, 50];
// // Table columns and their widths (total 100%)
// const COLUMNS = [['Order No', '11%'], ['Date', '12%'], ['Customer', '25%'], ['Delivery', '12%'], ['Total', '14%'], ['Status', '14%'], ['Actions', '12%']];

// const Portal = ({ children }) => createPortal(children, document.body);

// function ViewModal({ order, onClose }) {
//   const subTotal = order.items.reduce((t, i) => t + i.qty * i.rate, 0);
//   const [linked, setLinked] = useState({ loading: true, data: [], error: '' });
//   useEffect(() => {
//     api(`/${order._id}/linked`)
//       .then((r) => setLinked({ loading: false, data: r.data, error: '' }))
//       .catch((e) => setLinked({ loading: false, data: [], error: msg(e) }));
//   }, [order._id]);
//   const rows = [
//     ['Order No', order.docNo],
//     ['Order Date', day(order.date)],
//     ['Delivery Date', day(order.deliveryDate)],
//     ['Customer', order.partyName],
//     ['Address', order.partyAddress],
//     ['Status', order.status],
//     ['Remarks', order.remarks],
//   ];
//   return (
//     <div className="fixed inset-0 z-[9999] bg-black/50 flex items-center justify-center p-4" style={{ fontFamily: 'Roboto, Helvetica, Arial, sans-serif' }}>
//       <div role="dialog" aria-modal="true" aria-label="Sales Order Details" className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-full flex flex-col overflow-hidden">
//         <h2 className="bg-[#063C3F] text-white text-xl font-bold px-8 py-5 shrink-0">Sales Order Details</h2>
//         <div className="px-8 py-2 overflow-y-auto">
//           {rows.map(([label, value]) => (
//             <div key={label} className="flex justify-between gap-6 py-3.5 border-b border-gray-200 text-sm">
//               <span className="text-gray-500">{label}</span>
//               <span className="font-semibold text-[#151C26] text-right break-words min-w-0">{value || '-'}</span>
//             </div>
//           ))}

//           <h3 className="font-bold text-[#151C26] mt-5 mb-2">Items</h3>
//           <div className="overflow-x-auto border border-gray-200 rounded-lg">
//             <table className="w-full text-sm">
//               <thead className="bg-gray-50 text-gray-500">
//                 <tr>{['Product', 'Quantity', 'Rate', 'Tax %', 'Amount'].map((h, n) => <th key={h} className={`px-4 py-2.5 font-medium ${n ? 'text-right' : 'text-left'}`}>{h}</th>)}</tr>
//               </thead>
//               <tbody>
//                 {order.items.map((i, n) => (
//                   <tr key={n} className="border-t border-gray-200 text-right">
//                     <td className="px-4 py-2.5 text-left">{i.itemName}</td>
//                     <td className="px-4">{i.qty}</td>
//                     <td className="px-4">{i.rate.toFixed(2)}</td>
//                     <td className="px-4">{i.taxPercent}</td>
//                     <td className="px-4">{(i.qty * i.rate * (1 + i.taxPercent / 100)).toFixed(2)}</td>
//                   </tr>
//                 ))}
//               </tbody>
//             </table>
//           </div>

//           <div className="ml-auto max-w-xs mt-3 text-sm space-y-1.5">
//             <p className="flex justify-between"><span className="text-gray-500">Sub total</span><span>{subTotal.toFixed(2)}</span></p>
//             <p className="flex justify-between"><span className="text-gray-500">Tax</span><span>{(order.total - subTotal).toFixed(2)}</span></p>
//             <p className="flex justify-between font-bold text-base"><span>Grand total</span><span>{order.total.toFixed(2)}</span></p>
//           </div>

//           <h3 className="font-bold text-[#151C26] mt-5 mb-2">Linked documents</h3>
//           {linked.loading && <p className="text-sm text-gray-500">Loading...</p>}
//           {linked.error && <p role="alert" className="text-sm text-red-700">{linked.error}</p>}
//           {!linked.loading && !linked.error && linked.data.length === 0 && <p className="text-sm text-gray-500">No documents created from this order yet.</p>}
//           {linked.data.length > 0 && (
//             <div className="overflow-x-auto border border-gray-200 rounded-lg">
//               <table className="w-full text-sm text-left">
//                 <thead className="bg-gray-50 text-gray-500">
//                   <tr>{['Document', 'Number', 'Created from', 'Date', 'Status'].map((h) => <th key={h} className="px-4 py-2.5 font-medium">{h}</th>)}</tr>
//                 </thead>
//                 <tbody>
//                   {linked.data.map((d) => (
//                     <tr key={d.docNo} className="border-t border-gray-200">
//                       <td className="px-4 py-2.5">{d.type}</td>
//                       <td className="px-4 font-semibold">{d.docNo}</td>
//                       <td className="px-4">{d.sourceNo}</td>
//                       <td className="px-4">{day(d.date)}</td>
//                       <td className="px-4">{d.status}</td>
//                     </tr>
//                   ))}
//                 </tbody>
//               </table>
//             </div>
//           )}

//           {order.statusHistory?.length > 0 && (
//             <>
//               <h3 className="font-bold text-[#151C26] mt-5 mb-1">Status history</h3>
//               {order.statusHistory.map((h, n) => (
//                 <p key={n} className="flex justify-between py-2 border-b border-gray-100 text-sm">
//                   <span>{h.status}</span><span className="text-gray-500">{day(h.at)}</span>
//                 </p>
//               ))}
//             </>
//           )}
//         </div>
//         <div className="flex justify-end px-8 py-4 shrink-0">
//           <button type="button" className={plain} onClick={onClose}>Close</button>
//         </div>
//       </div>
//     </div>
//   );
// }

// function LinkedModal({ order, onClose }) {
//   const [rows, setRows] = useState(null);
//   const [error, setError] = useState('');
//   useEffect(() => {
//     api(`/${order._id}/linked`).then((r) => setRows(r.data)).catch((e) => setError(msg(e)));
//   }, [order._id]);
//   return (
//     <div className="fixed inset-0 z-[9999] bg-black/50 flex items-center justify-center p-4">
//       <div role="dialog" aria-modal="true" aria-label="Linked Documents" className="bg-white rounded-2xl w-full max-w-3xl max-h-full flex flex-col overflow-hidden">
//         <h2 className="bg-[#063C3F] text-white text-xl font-bold px-8 py-5 shrink-0">Linked Documents - {order.docNo}</h2>
//         <div className="px-8 py-4 overflow-auto">
//           {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
//           {!error && !rows && <p className="text-sm text-gray-500">Loading...</p>}
//           {rows?.length === 0 && <p className="text-sm text-gray-500">No documents created from this order yet.</p>}
//           {rows?.length > 0 && (
//             <table className="w-full text-sm text-left">
//               <thead className="bg-gray-50 text-gray-500">
//                 <tr>{['Document', 'Number', 'Created from', 'Date', 'Status'].map((h) => <th key={h} className="px-4 py-2.5 font-medium">{h}</th>)}</tr>
//               </thead>
//               <tbody>
//                 {rows.map((d) => (
//                   <tr key={d.docNo} className="border-t border-gray-200">
//                     <td className="px-4 py-2.5">{d.type}</td>
//                     <td className="px-4 font-semibold">{d.docNo}</td>
//                     <td className="px-4">{d.sourceNo}</td>
//                     <td className="px-4">{day(d.date)}</td>
//                     <td className="px-4">{d.status}</td>
//                   </tr>
//                 ))}
//               </tbody>
//             </table>
//           )}
//         </div>
//         <div className="flex justify-end px-8 py-4 shrink-0">
//           <button type="button" className={plain} onClick={onClose}>Close</button>
//         </div>
//       </div>
//     </div>
//   );
// }

// export default function SalesOrder() {
//   const [query, setQuery] = useState({ search: '', status: '', page: 1, limit: PAGE_SIZES[0] });
//   const [searchText, setSearchText] = useState('');
//   const [loading, setLoading] = useState(true);
//   const latest = useRef(0);
//   const [list, setList] = useState({ data: [], total: 0, totalPages: 1 });
//   const [options, setOptions] = useState({ customers: [], products: [], taxes: [] });
//   const [form, setForm] = useState(null);
//   const [error, setError] = useState('');
//   const [busy, setBusy] = useState(false);
//   const [menu, setMenu] = useState(null);
//   const [statusBox, setStatusBox] = useState(null);
//   const [linkedOf, setLinkedOf] = useState(null);
//   const [addCustomer, setAddCustomer] = useState(false);

//   const load = useCallback(async () => {
//     const request = ++latest.current;
//     setLoading(true);
//     try {
//       const res = await api('', 'GET', undefined, query);
//       if (request !== latest.current) return; // a newer search or page is already loading
//       setList(res);
//       if (res.page && res.page !== query.page) setQuery((q) => ({ ...q, page: res.page }));
//     } catch (e) {
//       if (request === latest.current) setError(msg(e));
//     }
//     if (request === latest.current) setLoading(false);
//   }, [query]);
//   useEffect(() => { load(); }, [load]);

//   // Search the server only after typing stops
//   useEffect(() => {
//     const timer = setTimeout(() => {
//       const search = searchText.trim();
//       setQuery((q) => (q.search === search ? q : { ...q, search, page: 1 }));
//     }, 400);
//     return () => clearTimeout(timer);
//   }, [searchText]);

//   const open = async (row, readOnly) => {
//     setError('');
//     setAddCustomer(false);
//     try {
//       setOptions(await api('/lookups'));
//       setForm(row ? { ...row, readOnly } : { date: new Date().toLocaleDateString('en-CA'), items: [{ ...ROW }] });
//     } catch (e) { setError(msg(e)); }
//   };
//   const set = (patch) => setForm((f) => ({ ...f, ...patch }));
//   const setItem = (n, patch) => set({ items: form.items.map((r, i) => (i === n ? { ...r, ...patch } : r)) });

//   // Select the customer that was just added
//   const customerSaved = (c) => {
//     setAddCustomer(false);
//     if (c.status === 'Inactive') {
//       setError(`${c.name} was saved as Inactive, so it cannot be selected`);
//       return;
//     }
//     setOptions((o) => ({ ...o, customers: [...o.customers, c] }));
//     set({ partyId: c._id, partyAddress: c.address });
//   };

//   const save = async (e) => {
//     e.preventDefault();
//     const status = e.nativeEvent.submitter.value;
//     setBusy(true);
//     setError('');
//     try {
//       await api(form._id ? `/${form._id}` : '', form._id ? 'PUT' : 'POST', { ...form, status });
//       setForm(null);
//       await load();
//     } catch (err) { setError(msg(err)); }
//     setBusy(false);
//   };

//   const remove = async (row) => {
//     if (!window.confirm(`Delete ${row.docNo}?`)) return;
//     setError('');
//     try { await api(`/${row._id}`, 'DELETE'); await load(); } catch (e) { setError(msg(e)); }
//   };

//   const post = async (row) => {
//     if (!window.confirm(`Post ${row.docNo}?`)) return;
//     setError('');
//     try { await api(`/${row._id}/status`, 'PATCH', { status: 'Confirmed' }); await load(); } catch (e) { setError(msg(e)); }
//   };

//   const saveStatus = async (e) => {
//     e.preventDefault();
//     setBusy(true);
//     setError('');
//     try {
//       await api(`/${statusBox.row._id}/status`, 'PATCH', { status: statusBox.status });
//       setStatusBox(null);
//       await load();
//     } catch (err) { setError(msg(err)); }
//     setBusy(false);
//   };

//   const showMenu = (e, row) => {
//     const box = e.currentTarget.getBoundingClientRect();
//     setMenu({ row, top: Math.min(box.bottom + 4, window.innerHeight - 260), left: box.right - 170 });
//   };
//   const run = (action) => { const { row } = menu; setMenu(null); action(row); };

//   const total = (form?.items || []).reduce((t, r) => t + r.qty * r.rate * (1 + r.taxPercent / 100), 0);
//   const alert = error && <p role="alert" className="mb-4 p-3 rounded-lg bg-red-50 text-red-800 text-sm">{error}</p>;

//   return (
//     <div className="p-6 bg-[#F8FFFC] min-h-screen" style={{ fontFamily: 'Roboto, Helvetica, Arial, sans-serif' }}>
//       <h1 className="text-2xl font-bold text-[#151C26]">Sales Order</h1>
//       <p className="text-sm text-gray-600 mt-1 mb-6">Manage customer sales orders.</p>

//       <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6 flex flex-wrap gap-4">
//         <input className={`${input} flex-1 min-w-[240px] max-w-xl`} placeholder="Search by order no. or customer..."
//           value={searchText} onChange={(e) => setSearchText(e.target.value)} />
//         <select className={`${input} !w-auto`} aria-label="Filter by status" value={query.status}
//           onChange={(e) => setQuery({ ...query, status: e.target.value, page: 1 })}>
//           <option value="">All Status</option>
//           {Object.keys(NEXT).map((s) => <option key={s}>{s}</option>)}
//         </select>
//         <button className={`${primary} ml-auto`} onClick={() => open()}>+ Add Sales Order</button>
//       </div>

//       {!form && !statusBox && alert}

//       <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-x-auto">
//         <table className="w-full min-w-[900px] table-fixed text-sm text-left">
//           <colgroup>{COLUMNS.map(([h, width]) => <col key={h} style={{ width }} />)}</colgroup>
//           <thead className="bg-[#063C3F] text-white">
//             <tr>{COLUMNS.map(([h]) => <th key={h} className="px-4 py-4">{h}</th>)}</tr>
//           </thead>
//           <tbody>
//             {list.data.length === 0 && <tr><td colSpan={COLUMNS.length} className="p-10 text-center text-gray-400">{loading ? 'Loading...' : 'No records found'}</td></tr>}
//             {list.data.map((r) => (
//               <tr key={r._id} className="border-b border-gray-200 hover:bg-gray-50">
//                 <td className="px-4 py-4 font-bold">{r.docNo}</td>
//                 <td className="px-4">{day(r.date)}</td>
//                 <td className="px-4 break-words">{r.partyName}</td>
//                 <td className="px-4">{day(r.deliveryDate)}</td>
//                 <td className="px-4">{(r.total || 0).toFixed(2)}</td>
//                 <td className="px-4"><span className={`px-3 py-1 rounded-full text-xs font-medium ${BADGE[r.status]}`}>{r.status}</span></td>
//                 <td className="px-4">
//                   <button aria-label={`Actions for ${r.docNo}`} className="px-3 text-xl font-bold text-gray-600 rounded-md hover:bg-gray-100" onClick={(e) => showMenu(e, r)}>⋮</button>
//                 </td>
//               </tr>
//             ))}
//           </tbody>
//         </table>
//         <div className="flex flex-wrap justify-between items-center gap-3 px-4 py-3 text-xs text-gray-500">
//           <span>Total: {list.total} record(s)</span>
//           <span className="flex flex-wrap items-center gap-3">
//             <select className={`${input} !w-auto`} aria-label="Records per page" value={query.limit}
//               onChange={(e) => setQuery({ ...query, limit: Number(e.target.value), page: 1 })}>
//               {PAGE_SIZES.map((n) => <option key={n} value={n}>{n} per page</option>)}
//             </select>
//             <span>Page {query.page} of {list.totalPages}</span>
//             <button className={plain} disabled={loading || query.page <= 1} onClick={() => setQuery({ ...query, page: query.page - 1 })}>Previous</button>
//             <button className={plain} disabled={loading || query.page >= list.totalPages} onClick={() => setQuery({ ...query, page: query.page + 1 })}>Next</button>
//           </span>
//         </div>
//       </div>

//       {menu && (
//         <>
//           <div className="fixed inset-0 z-[1500]" onClick={() => setMenu(null)} onWheel={() => setMenu(null)} />
//           <div className="fixed z-[1501] w-[170px] p-1.5 bg-white border border-gray-200 rounded-xl shadow-lg" style={{ top: menu.top, left: menu.left }}>
//             <button className={item} onClick={() => run((r) => open(r, true))}>View Details</button>
//             <button className={item} onClick={() => run(setLinkedOf)}>Linked Documents</button>
//             <button className={item} disabled={!['Draft', 'Confirmed'].includes(menu.row.status) || (menu.row.status === 'Confirmed' && menu.row.locked)}
//               title={menu.row.status === 'Confirmed' && menu.row.locked ? 'A requisition or invoice exists for this order' : undefined}
//               onClick={() => run((r) => open(r))}>Edit</button>
//             <button className={item} disabled={menu.row.status !== 'Draft'} onClick={() => run(post)}>Post</button>
//             <button className={item} disabled={!NEXT[menu.row.status].length} onClick={() => run((r) => { setError(''); setStatusBox({ row: r, status: '' }); })}>Update Status</button>
//             <button className={`${item} text-red-700`} disabled={!['Draft', 'Completed', 'Cancelled'].includes(menu.row.status)} onClick={() => run(remove)}>Delete</button>
//           </div>
//         </>
//       )}

//       {form?.readOnly && <Portal><ViewModal order={form} onClose={() => setForm(null)} /></Portal>}
//       {linkedOf && <Portal><LinkedModal order={linkedOf} onClose={() => setLinkedOf(null)} /></Portal>}

//       {statusBox && (
//         <Portal>
//         <div className="fixed inset-0 z-[9999] bg-black/50 flex items-center justify-center p-4">
//           <form className="bg-white rounded-2xl w-full max-w-md p-6" onSubmit={saveStatus}>
//             <h2 className="text-lg font-bold mb-1">Update Status</h2>
//             <p className="text-sm text-gray-600 mb-4">{statusBox.row.docNo}, currently {statusBox.row.status}</p>
//             {alert}
//             <Field label="Select new status *">
//               <select required className={input} value={statusBox.status} onChange={(e) => setStatusBox({ ...statusBox, status: e.target.value })}>
//                 <option value="">Select</option>
//                 {NEXT[statusBox.row.status].map((s) => <option key={s}>{s}</option>)}
//               </select>
//             </Field>
//             <div className="flex justify-end gap-3 mt-5">
//               <button type="button" className={plain} onClick={() => { setStatusBox(null); setError(''); }}>Close</button>
//               <button type="submit" disabled={busy} className={primary}>Update status</button>
//             </div>
//           </form>
//         </div>
//         </Portal>
//       )}

//       {form && !form.readOnly && (
//         <Portal>
//         <div className="fixed inset-0 z-[9999] bg-black/50 flex items-center justify-center p-4">
//           <form className="bg-white rounded-2xl w-full max-w-4xl max-h-full overflow-y-auto p-6" onSubmit={save}>
//             <h2 className="text-lg font-bold mb-4">{form.docNo || 'New Sales Order'}</h2>
//             {alert}
//             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
//               <Field label="Order date *"><input type="date" required className={input} value={day(form.date)} onChange={(e) => set({ date: e.target.value })} /></Field>
//               <Field label="Delivery date *"><input type="date" required min={day(form.date)} className={input} value={day(form.deliveryDate)} onChange={(e) => set({ deliveryDate: e.target.value })} /></Field>
//               <div className="flex items-end gap-2">
//                 <div className="flex-1 min-w-0">
//                   <Field label="Customer *">
//                     <select required className={input} value={form.partyId || ''}
//                       onChange={(e) => set({ partyId: e.target.value, partyAddress: options.customers.find((c) => c._id === e.target.value)?.address })}>
//                       <option value="">Select</option>
//                       {options.customers.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
//                     </select>
//                   </Field>
//                 </div>
//                 <button type="button" className={`${plain} whitespace-nowrap`} onClick={() => { setError(''); setAddCustomer(!addCustomer); }}>
//                   {addCustomer ? '× Cancel' : '+ Add New'}
//                 </button>
//               </div>
//               <Field label="Address"><input readOnly className={input} value={form.partyAddress || ''} /></Field>
//               {addCustomer && (
//                 <div className="md:col-span-2">
//                   <CustomerMaster onSaved={customerSaved} onClose={() => setAddCustomer(false)} />
//                 </div>
//               )}
//             </div>

//                   <table className="w-full text-sm mt-5">
//                     <thead><tr className="text-left text-gray-500"><th>Product</th><th>Quantity</th><th>Rate</th><th>Tax %</th><th /></tr></thead>
//                     <tbody>
//                       {form.items.map((r, n) => (
//                         <tr key={n}>
//                           <td className="py-1 pr-2 w-1/2">
//                             <select required className={input} value={r.itemId} onChange={(e) => setItem(n, { itemId: e.target.value })}>
//                               <option value="">Select</option>
//                               {options.products.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
//                             </select>
//                           </td>
//                           {['qty', 'rate'].map((k) => (
//                             <td key={k} className="pr-2"><input type="number" required step="any" min={k === 'qty' ? 0.001 : 0} aria-label={k} className={input} value={r[k]} onChange={(e) => setItem(n, { [k]: e.target.value })} /></td>
//                           ))}
//                           <td className="pr-2">
//                             <select required aria-label="Tax %" className={input} value={r.taxPercent} onChange={(e) => setItem(n, { taxPercent: e.target.value })}>
//                               <option value="">Select</option>
//                               {[...new Set([...(options.taxes || []).map((t) => t.rate), ...(r.taxPercent === '' ? [] : [Number(r.taxPercent)])])].map((rate) => (
//                                 <option key={rate} value={rate}>{rate}%</option>
//                               ))}
//                             </select>
//                           </td>
//                           <td><button type="button" aria-label="Remove row" onClick={() => set({ items: form.items.filter((_, i) => i !== n) })}>×</button></td>
//                         </tr>
//                       ))}
//                     </tbody>
//                   </table>
//                   <button type="button" className={`${plain} mt-2`} onClick={() => set({ items: [...form.items, { ...ROW }] })}>+ Add item</button>
//                   <p className="text-right font-bold mt-2">Grand total: {total.toFixed(2)}</p>
//             <Field label="Remarks"><textarea className={input} value={form.remarks || ''} onChange={(e) => set({ remarks: e.target.value })} /></Field>

//             <div className="flex justify-end gap-3 mt-5">
//               <button type="button" className={plain} onClick={() => { setForm(null); setError(''); }}>Close</button>
//               {form.status !== 'Confirmed' && <>
//                 <button type="submit" value="Draft" disabled={busy || addCustomer} className={plain}>Save as draft</button>
//                 <button type="submit" value="Confirmed" disabled={busy || addCustomer} className={primary}>Post order</button>
//               </>}
//               {form.status === 'Confirmed' && <button type="submit" value="Confirmed" disabled={busy || addCustomer} className={primary}>Save changes</button>}
//             </div>
//           </form>
//         </div>
//         </Portal>
//       )}
//     </div>
//   );
// }



import React, { useState, useEffect, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import axios from 'axios';
import BASE_URL from '../../../config/Config';
import CustomerMaster from '../customermaster/CustomerMaster';

const API = `${BASE_URL}/api/order-flow/tx/sales-order`;
const api = async (path = '', method = 'GET', data, params) =>
  (await axios({ url: API + path, method, data, params, headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } })).data;
const msg = (e) => e.response?.data?.message || e.message;
const day = (d) => (d ? String(d).slice(0, 10) : '');
const ROW = { itemId: '', qty: 1, rate: 0, taxPercent: '' };
const input = 'w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:border-[#0A5C60]';
const primary = 'bg-[#063C3F] text-white rounded-lg text-sm font-semibold px-5 py-2.5 hover:bg-[#0A5C60] disabled:opacity-50';
const plain = 'border border-gray-300 rounded-lg text-sm px-4 py-2 text-gray-600 hover:bg-gray-50 disabled:opacity-40';

const NEXT = {
  Draft: ['Confirmed', 'Cancelled'],
  Confirmed: ['In Progress', 'Cancelled'],
  'In Progress': ['Completed', 'Cancelled'],
  Completed: [],
  Cancelled: [],
};
const BADGE = {
  Draft: 'bg-yellow-100 text-yellow-700',
  Confirmed: 'bg-blue-100 text-blue-700',
  'In Progress': 'bg-purple-100 text-purple-700',
  Completed: 'bg-green-100 text-green-700',
  Cancelled: 'bg-red-100 text-red-700',
};
const item = 'block w-full text-left px-3 py-2 text-sm rounded hover:bg-gray-100 disabled:opacity-40 disabled:hover:bg-transparent';

const Field = ({ label, children }) => (
  <label className="block text-sm font-medium text-gray-700"><span className="block mb-1">{label}</span>{children}</label>
);


const PAGE_SIZES = [5, 10, 25, 50];
// Table columns and their widths (total 100%)
const COLUMNS = [['Order No', '11%'], ['Date', '12%'], ['Customer', '25%'], ['Delivery', '12%'], ['Total', '14%'], ['Status', '14%'], ['Actions', '12%']];

const Portal = ({ children }) => createPortal(children, document.body);

function ViewModal({ order, onClose }) {
  const subTotal = order.items.reduce((t, i) => t + i.qty * i.rate, 0);
  const [linked, setLinked] = useState({ loading: true, data: [], error: '' });
  useEffect(() => {
    api(`/${order._id}/linked`)
      .then((r) => setLinked({ loading: false, data: r.data, error: '' }))
      .catch((e) => setLinked({ loading: false, data: [], error: msg(e) }));
  }, [order._id]);
  const rows = [
    ['Order No', order.docNo],
    ['Order Date', day(order.date)],
    ['Delivery Date', day(order.deliveryDate)],
    ['Customer', order.partyName],
    ['Address', order.partyAddress],
    ['Status', order.status],
    ['Remarks', order.remarks],
  ];
  return (
    <div className="fixed inset-0 z-[9999] bg-black/50 flex items-center justify-center p-4" style={{ fontFamily: 'Roboto, Helvetica, Arial, sans-serif' }}>
      <div role="dialog" aria-modal="true" aria-label="Sales Order Details" className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-full flex flex-col overflow-hidden">
        <h2 className="bg-[#063C3F] text-white text-xl font-bold px-8 py-5 shrink-0">Sales Order Details</h2>
        <div className="px-8 py-2 overflow-y-auto">
          {rows.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-6 py-3.5 border-b border-gray-200 text-sm">
              <span className="text-gray-500">{label}</span>
              <span className="font-semibold text-[#151C26] text-right break-words min-w-0">{value || '-'}</span>
            </div>
          ))}

          <h3 className="font-bold text-[#151C26] mt-5 mb-2">Items</h3>
          <div className="overflow-x-auto border border-gray-200 rounded-lg">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-gray-500">
                <tr>{['Product', 'Quantity', 'Rate', 'Tax %', 'Amount'].map((h, n) => <th key={h} className={`px-4 py-2.5 font-medium ${n ? 'text-right' : 'text-left'}`}>{h}</th>)}</tr>
              </thead>
              <tbody>
                {order.items.map((i, n) => (
                  <tr key={n} className="border-t border-gray-200 text-right">
                    <td className="px-4 py-2.5 text-left">{i.itemName}</td>
                    <td className="px-4">{i.qty}</td>
                    <td className="px-4">{i.rate.toFixed(2)}</td>
                    <td className="px-4">{i.taxPercent}</td>
                    <td className="px-4">{(i.qty * i.rate * (1 + i.taxPercent / 100)).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="ml-auto max-w-xs mt-3 text-sm space-y-1.5">
            <p className="flex justify-between"><span className="text-gray-500">Sub total</span><span>{subTotal.toFixed(2)}</span></p>
            <p className="flex justify-between"><span className="text-gray-500">Tax</span><span>{(order.total - subTotal).toFixed(2)}</span></p>
            <p className="flex justify-between font-bold text-base"><span>Grand total</span><span>{order.total.toFixed(2)}</span></p>
          </div>

          <h3 className="font-bold text-[#151C26] mt-5 mb-2">Linked documents</h3>
          {linked.loading && <p className="text-sm text-gray-500">Loading...</p>}
          {linked.error && <p role="alert" className="text-sm text-red-700">{linked.error}</p>}
          {!linked.loading && !linked.error && linked.data.length === 0 && <p className="text-sm text-gray-500">No documents created from this order yet.</p>}
          {linked.data.length > 0 && (
            <div className="overflow-x-auto border border-gray-200 rounded-lg">
              <table className="w-full text-sm text-left">
                <thead className="bg-gray-50 text-gray-500">
                  <tr>{['Document', 'Number', 'Created from', 'Date', 'Status'].map((h) => <th key={h} className="px-4 py-2.5 font-medium">{h}</th>)}</tr>
                </thead>
                <tbody>
                  {linked.data.map((d) => (
                    <tr key={d.docNo} className="border-t border-gray-200">
                      <td className="px-4 py-2.5">{d.type}</td>
                      <td className="px-4 font-semibold">{d.docNo}</td>
                      <td className="px-4">{d.sourceNo}</td>
                      <td className="px-4">{day(d.date)}</td>
                      <td className="px-4">{d.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {order.statusHistory?.length > 0 && (
            <>
              <h3 className="font-bold text-[#151C26] mt-5 mb-1">Status history</h3>
              {order.statusHistory.map((h, n) => (
                <p key={n} className="flex justify-between py-2 border-b border-gray-100 text-sm">
                  <span>{h.status}</span><span className="text-gray-500">{day(h.at)}</span>
                </p>
              ))}
            </>
          )}
        </div>
        <div className="flex justify-end px-8 py-4 shrink-0">
          <button type="button" className={plain} onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}

function LinkedModal({ order, onClose }) {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    api(`/${order._id}/linked`).then((r) => setRows(r.data)).catch((e) => setError(msg(e)));
  }, [order._id]);
  return (
    <div className="fixed inset-0 z-[9999] bg-black/50 flex items-center justify-center p-4">
      <div role="dialog" aria-modal="true" aria-label="Linked Documents" className="bg-white rounded-2xl w-full max-w-3xl max-h-full flex flex-col overflow-hidden">
        <h2 className="bg-[#063C3F] text-white text-xl font-bold px-8 py-5 shrink-0">Linked Documents - {order.docNo}</h2>
        <div className="px-8 py-4 overflow-auto">
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          {!error && !rows && <p className="text-sm text-gray-500">Loading...</p>}
          {rows?.length === 0 && <p className="text-sm text-gray-500">No documents created from this order yet.</p>}
          {rows?.length > 0 && (
            <table className="w-full text-sm text-left">
              <thead className="bg-gray-50 text-gray-500">
                <tr>{['Document', 'Number', 'Created from', 'Date', 'Status'].map((h) => <th key={h} className="px-4 py-2.5 font-medium">{h}</th>)}</tr>
              </thead>
              <tbody>
                {rows.map((d) => (
                  <tr key={d.docNo} className="border-t border-gray-200">
                    <td className="px-4 py-2.5">{d.type}</td>
                    <td className="px-4 font-semibold">{d.docNo}</td>
                    <td className="px-4">{d.sourceNo}</td>
                    <td className="px-4">{day(d.date)}</td>
                    <td className="px-4">{d.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        <div className="flex justify-end px-8 py-4 shrink-0">
          <button type="button" className={plain} onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}

export default function SalesOrder() {
  const [query, setQuery] = useState({ search: '', status: '', page: 1, limit: PAGE_SIZES[0] });
  const [searchText, setSearchText] = useState('');
  const [loading, setLoading] = useState(true);
  const latest = useRef(0);
  const [list, setList] = useState({ data: [], total: 0, totalPages: 1 });
  const [options, setOptions] = useState({ customers: [], products: [], taxes: [] });
  const [form, setForm] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [menu, setMenu] = useState(null);
  const [statusBox, setStatusBox] = useState(null);
  const [linkedOf, setLinkedOf] = useState(null);
  const [addCustomer, setAddCustomer] = useState(false);

  const load = useCallback(async () => {
    const request = ++latest.current;
    setLoading(true);
    try {
      const res = await api('', 'GET', undefined, query);
      if (request !== latest.current) return; // a newer search or page is already loading
      setList(res);
      if (res.page && res.page !== query.page) setQuery((q) => ({ ...q, page: res.page }));
    } catch (e) {
      if (request === latest.current) setError(msg(e));
    }
    if (request === latest.current) setLoading(false);
  }, [query]);
  useEffect(() => { load(); }, [load]);

  // Search the server only after typing stops
  useEffect(() => {
    const timer = setTimeout(() => {
      const search = searchText.trim();
      setQuery((q) => (q.search === search ? q : { ...q, search, page: 1 }));
    }, 400);
    return () => clearTimeout(timer);
  }, [searchText]);

  const open = async (row, readOnly) => {
    setError('');
    setAddCustomer(false);
    try {
      setOptions(await api('/lookups'));
      setForm(row ? { ...row, readOnly } : { date: new Date().toLocaleDateString('en-CA'), items: [{ ...ROW }] });
    } catch (e) { setError(msg(e)); }
  };
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const setItem = (n, patch) => set({ items: form.items.map((r, i) => (i === n ? { ...r, ...patch } : r)) });

  // Select the customer that was just added
  const customerSaved = (c) => {
    setAddCustomer(false);
    if (c.status === 'Inactive') {
      setError(`${c.name} was saved as Inactive, so it cannot be selected`);
      return;
    }
    setOptions((o) => ({ ...o, customers: [...o.customers, c] }));
    set({ partyId: c._id, partyAddress: c.address });
  };

  const save = async (e) => {
    e.preventDefault();
    const status = e.nativeEvent.submitter.value;
    setBusy(true);
    setError('');
    try {
      await api(form._id ? `/${form._id}` : '', form._id ? 'PUT' : 'POST', { ...form, status });
      setForm(null);
      await load();
    } catch (err) { setError(msg(err)); }
    setBusy(false);
  };

  const remove = async (row) => {
    if (!window.confirm(`Delete ${row.docNo}?`)) return;
    setError('');
    try { await api(`/${row._id}`, 'DELETE'); await load(); } catch (e) { setError(msg(e)); }
  };

  const post = async (row) => {
    if (!window.confirm(`Post ${row.docNo}?`)) return;
    setError('');
    try { await api(`/${row._id}/status`, 'PATCH', { status: 'Confirmed' }); await load(); } catch (e) { setError(msg(e)); }
  };

  const saveStatus = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api(`/${statusBox.row._id}/status`, 'PATCH', { status: statusBox.status });
      setStatusBox(null);
      await load();
    } catch (err) { setError(msg(err)); }
    setBusy(false);
  };

  const showMenu = (e, row) => {
    const box = e.currentTarget.getBoundingClientRect();
    setMenu({ row, top: Math.min(box.bottom + 4, window.innerHeight - 260), left: box.right - 170 });
  };
  const run = (action) => { const { row } = menu; setMenu(null); action(row); };

  const subTotal = (form?.items || []).reduce((t, r) => t + r.qty * r.rate, 0);
  const total = (form?.items || []).reduce((t, r) => t + r.qty * r.rate * (1 + r.taxPercent / 100), 0);
  const alert = error && <p role="alert" className="mb-4 p-3 rounded-lg bg-red-50 text-red-800 text-sm">{error}</p>;

  return (
    <div className="p-6 bg-[#F8FFFC] min-h-screen" style={{ fontFamily: 'Roboto, Helvetica, Arial, sans-serif' }}>
      <h1 className="text-2xl font-bold text-[#151C26]">Sales Order</h1>
      <p className="text-sm text-gray-600 mt-1 mb-6">Manage customer sales orders.</p>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6 flex flex-wrap gap-4">
        <input className={`${input} flex-1 min-w-[240px] max-w-xl`} placeholder="Search by order no. or customer..."
          value={searchText} onChange={(e) => setSearchText(e.target.value)} />
        <select className={`${input} !w-auto`} aria-label="Filter by status" value={query.status}
          onChange={(e) => setQuery({ ...query, status: e.target.value, page: 1 })}>
          <option value="">All Status</option>
          {Object.keys(NEXT).map((s) => <option key={s}>{s}</option>)}
        </select>
        <button className={`${primary} ml-auto`} onClick={() => open()}>+ Add Sales Order</button>
      </div>

      {!form && !statusBox && alert}

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-x-auto">
        <table className="w-full min-w-[900px] table-fixed text-sm text-left">
          <colgroup>{COLUMNS.map(([h, width]) => <col key={h} style={{ width }} />)}</colgroup>
          <thead className="bg-[#063C3F] text-white">
            <tr>{COLUMNS.map(([h]) => <th key={h} className="px-4 py-4">{h}</th>)}</tr>
          </thead>
          <tbody>
            {list.data.length === 0 && <tr><td colSpan={COLUMNS.length} className="p-10 text-center text-gray-400">{loading ? 'Loading...' : 'No records found'}</td></tr>}
            {list.data.map((r) => (
              <tr key={r._id} className="border-b border-gray-200 hover:bg-gray-50">
                <td className="px-4 py-4 font-bold">{r.docNo}</td>
                <td className="px-4">{day(r.date)}</td>
                <td className="px-4 break-words">{r.partyName}</td>
                <td className="px-4">{day(r.deliveryDate)}</td>
                <td className="px-4">{(r.total || 0).toFixed(2)}</td>
                <td className="px-4"><span className={`px-3 py-1 rounded-full text-xs font-medium ${BADGE[r.status]}`}>{r.status}</span></td>
                <td className="px-4">
                  <button aria-label={`Actions for ${r.docNo}`} className="px-3 text-xl font-bold text-gray-600 rounded-md hover:bg-gray-100" onClick={(e) => showMenu(e, r)}>⋮</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="flex flex-wrap justify-between items-center gap-3 px-4 py-3 text-xs text-gray-500">
          <span>Total: {list.total} record(s)</span>
          <span className="flex flex-wrap items-center gap-3">
            <select className={`${input} !w-auto`} aria-label="Records per page" value={query.limit}
              onChange={(e) => setQuery({ ...query, limit: Number(e.target.value), page: 1 })}>
              {PAGE_SIZES.map((n) => <option key={n} value={n}>{n} per page</option>)}
            </select>
            <span>Page {query.page} of {list.totalPages}</span>
            <button className={plain} disabled={loading || query.page <= 1} onClick={() => setQuery({ ...query, page: query.page - 1 })}>Previous</button>
            <button className={plain} disabled={loading || query.page >= list.totalPages} onClick={() => setQuery({ ...query, page: query.page + 1 })}>Next</button>
          </span>
        </div>
      </div>

      {menu && (
        <>
          <div className="fixed inset-0 z-[1500]" onClick={() => setMenu(null)} onWheel={() => setMenu(null)} />
          <div className="fixed z-[1501] w-[170px] p-1.5 bg-white border border-gray-200 rounded-xl shadow-lg" style={{ top: menu.top, left: menu.left }}>
            <button className={item} onClick={() => run((r) => open(r, true))}>View Details</button>
            <button className={item} onClick={() => run(setLinkedOf)}>Linked Documents</button>
            <button className={item} disabled={!['Draft', 'Confirmed'].includes(menu.row.status) || (menu.row.status === 'Confirmed' && menu.row.locked)}
              title={menu.row.status === 'Confirmed' && menu.row.locked ? 'A requisition or invoice exists for this order' : undefined}
              onClick={() => run((r) => open(r))}>Edit</button>
            <button className={item} disabled={menu.row.status !== 'Draft'} onClick={() => run(post)}>Post</button>
            <button className={item} disabled={!NEXT[menu.row.status].length} onClick={() => run((r) => { setError(''); setStatusBox({ row: r, status: '' }); })}>Update Status</button>
            <button className={`${item} text-red-700`} disabled={!['Draft', 'Completed', 'Cancelled'].includes(menu.row.status)} onClick={() => run(remove)}>Delete</button>
          </div>
        </>
      )}

      {form?.readOnly && <Portal><ViewModal order={form} onClose={() => setForm(null)} /></Portal>}
      {linkedOf && <Portal><LinkedModal order={linkedOf} onClose={() => setLinkedOf(null)} /></Portal>}

      {statusBox && (
        <Portal>
        <div className="fixed inset-0 z-[9999] bg-black/50 flex items-center justify-center p-4">
          <form className="bg-white rounded-2xl w-full max-w-md p-6" onSubmit={saveStatus}>
            <h2 className="text-lg font-bold mb-1">Update Status</h2>
            <p className="text-sm text-gray-600 mb-4">{statusBox.row.docNo}, currently {statusBox.row.status}</p>
            {alert}
            <Field label="Select new status *">
              <select required className={input} value={statusBox.status} onChange={(e) => setStatusBox({ ...statusBox, status: e.target.value })}>
                <option value="">Select</option>
                {NEXT[statusBox.row.status].map((s) => <option key={s}>{s}</option>)}
              </select>
            </Field>
            <div className="flex justify-end gap-3 mt-5">
              <button type="button" className={plain} onClick={() => { setStatusBox(null); setError(''); }}>Close</button>
              <button type="submit" disabled={busy} className={primary}>Update status</button>
            </div>
          </form>
        </div>
        </Portal>
      )}

      {form && !form.readOnly && (
        <Portal>
        <div className="fixed inset-0 z-[9999] bg-black/50 flex items-center justify-center p-4" style={{ fontFamily: 'Roboto, Helvetica, Arial, sans-serif' }}>
          <form className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-full flex flex-col overflow-hidden" onSubmit={save}>
            <h2 className="bg-[#063C3F] text-white text-xl font-bold px-8 py-5 shrink-0">{form.docNo || 'New Sales Order'}</h2>
            <div className="px-8 py-5 overflow-y-auto">
            {alert}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Field label="Order date *"><input type="date" required className={input} value={day(form.date)} onChange={(e) => set({ date: e.target.value })} /></Field>
              <Field label="Delivery date *"><input type="date" required min={day(form.date)} className={input} value={day(form.deliveryDate)} onChange={(e) => set({ deliveryDate: e.target.value })} /></Field>
              <div className="flex items-end gap-2">
                <div className="flex-1 min-w-0">
                  <Field label="Customer *">
                    <select required className={input} value={form.partyId || ''}
                      onChange={(e) => set({ partyId: e.target.value, partyAddress: options.customers.find((c) => c._id === e.target.value)?.address })}>
                      <option value="">Select</option>
                      {options.customers.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
                    </select>
                  </Field>
                </div>
                <button type="button" className={`${plain} whitespace-nowrap`} onClick={() => { setError(''); setAddCustomer(!addCustomer); }}>
                  {addCustomer ? '× Cancel' : '+ Add New'}
                </button>
              </div>
              <Field label="Address"><input readOnly className={input} value={form.partyAddress || ''} /></Field>
              {addCustomer && (
                <div className="md:col-span-2">
                  <CustomerMaster onSaved={customerSaved} onClose={() => setAddCustomer(false)} />
                </div>
              )}
            </div>

            <h3 className="font-bold text-[#151C26] mt-6 mb-2">Items</h3>
            <div className="overflow-x-auto border border-gray-200 rounded-lg">
              <table className="w-full min-w-[720px] table-fixed text-sm">
                <colgroup>{['27%', '13%', '13%', '12%', '13%', '16%', '6%'].map((width, n) => <col key={n} style={{ width }} />)}</colgroup>
                <thead className="bg-gray-50 text-gray-500">
                  <tr>
                    {['Product', 'Quantity', 'Rate', 'Tax %'].map((h) => <th key={h} className="px-2 py-2.5 font-medium text-left">{h}</th>)}
                    <th className="px-2 py-2.5 font-medium text-right">Tax Amt</th>
                    <th className="px-2 py-2.5 font-medium text-right">Amount</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {form.items.map((r, n) => (
                    <tr key={n} className="border-t border-gray-200">
                      <td className="p-2">
                        <select required className={input} value={r.itemId} onChange={(e) => setItem(n, { itemId: e.target.value })}>
                          <option value="">Select</option>
                          {options.products.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
                        </select>
                      </td>
                      {['qty', 'rate'].map((k) => (
                        <td key={k} className="p-2"><input type="number" required step="any" min={k === 'qty' ? 0.001 : 0} aria-label={k} className={input} value={r[k]} onChange={(e) => setItem(n, { [k]: e.target.value })} /></td>
                      ))}
                      <td className="p-2">
                        <select required aria-label="Tax %" className={input} value={r.taxPercent} onChange={(e) => setItem(n, { taxPercent: e.target.value })}>
                          <option value="">Select</option>
                          {[...new Set([...(options.taxes || []).map((t) => t.rate), ...(r.taxPercent === '' ? [] : [Number(r.taxPercent)])])].map((rate) => (
                            <option key={rate} value={rate}>{rate}%</option>
                          ))}
                        </select>
                      </td>
                      <td className="p-2 text-right break-words">{(r.qty * r.rate * r.taxPercent / 100).toFixed(2)}</td>
                      <td className="p-2 text-right font-semibold break-words">{(r.qty * r.rate * (1 + r.taxPercent / 100)).toFixed(2)}</td>
                      <td className="p-2 text-center"><button type="button" aria-label="Remove row" className="w-8 h-8 rounded-lg text-lg text-gray-500 hover:bg-red-50 hover:text-red-700" onClick={() => set({ items: form.items.filter((_, i) => i !== n) })}>×</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <button type="button" className={`${plain} mt-2`} onClick={() => set({ items: [...form.items, { ...ROW }] })}>+ Add item</button>

            <div className="ml-auto max-w-xs mt-4 mb-4 text-sm space-y-1.5">
              {form.items.map((r, n) => (
                <p key={n} className="flex justify-between gap-4">
                  <span className="text-gray-500">{form.items.length > 1 ? `Rate (item ${n + 1})` : 'Rate'}</span>
                  <span>{Number(r.rate).toFixed(2)} × {Number(r.qty)}</span>
                </p>
              ))}
              <p className="flex justify-between"><span className="text-gray-500">Sub total</span><span>{subTotal.toFixed(2)}</span></p>
              <p className="flex justify-between"><span className="text-gray-500">Tax</span><span>{(total - subTotal).toFixed(2)}</span></p>
              <p className="flex justify-between font-bold text-base border-t border-gray-200 pt-2"><span>Grand total</span><span>{total.toFixed(2)}</span></p>
            </div>
            <Field label="Remarks"><textarea className={input} value={form.remarks || ''} onChange={(e) => set({ remarks: e.target.value })} /></Field>

            </div>

            <div className="flex justify-end gap-3 px-8 py-4 border-t border-gray-200 shrink-0">
              <button type="button" className={plain} onClick={() => { setForm(null); setError(''); }}>Close</button>
              {form.status !== 'Confirmed' && <>
                <button type="submit" value="Draft" disabled={busy || addCustomer} className={plain}>Save as draft</button>
                <button type="submit" value="Confirmed" disabled={busy || addCustomer} className={primary}>Post order</button>
              </>}
              {form.status === 'Confirmed' && <button type="submit" value="Confirmed" disabled={busy || addCustomer} className={primary}>Save changes</button>}
            </div>
          </form>
        </div>
        </Portal>
      )}
    </div>
  );
}