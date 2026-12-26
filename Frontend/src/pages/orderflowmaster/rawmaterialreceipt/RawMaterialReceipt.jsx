// import React, { useState, useEffect, useCallback, useRef } from 'react';
// import { createPortal } from 'react-dom';
// import axios from 'axios';
// import BASE_URL from '../../../config/Config';

// const API = `${BASE_URL}/api/order-flow/tx/rm-receipt`;
// const api = async (path = '', method = 'GET', data, params) =>
//   (await axios({ url: API + path, method, data, params, headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } })).data;
// const msg = (e) => e.response?.data?.message || e.message;
// const day = (d) => (d ? String(d).slice(0, 10) : '');
// const amount = (i) => i.qty * i.rate * (1 + i.taxPercent / 100);

// const NEXT = { Draft: ['Confirmed', 'Cancelled'], Confirmed: ['Cancelled'], Cancelled: [] };
// const BADGE = { Draft: 'bg-yellow-100 text-yellow-700', Confirmed: 'bg-blue-100 text-blue-700', Cancelled: 'bg-red-100 text-red-700' };
// const input = 'w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:border-[#0A5C60]';
// const primary = 'bg-[#063C3F] text-white rounded-lg text-sm font-semibold px-5 py-2.5 hover:bg-[#0A5C60] disabled:opacity-50';
// const plain = 'border border-gray-300 rounded-lg text-sm px-4 py-2 text-gray-600 hover:bg-gray-50 disabled:opacity-40';
// const item = 'block w-full text-left px-3 py-2 text-sm rounded hover:bg-gray-100 disabled:opacity-40 disabled:hover:bg-transparent';
// const font = { fontFamily: 'Roboto, Helvetica, Arial, sans-serif' };

// const PAGE_SIZES = [5, 10, 25, 50];
// // Table columns and their widths (total 100%)
// const COLUMNS = [['Receipt No', '12%'], ['Date', '11%'], ['Purchase Order', '14%'], ['Supplier', '21%'], ['Invoice No', '11%'], ['Total', '11%'], ['Status', '11%'], ['Actions', '9%']];

// const Field = ({ label, children }) => (
//   <label className="block text-sm font-medium text-gray-700"><span className="block mb-1">{label}</span>{children}</label>
// );

// const Dialog = ({ title, wide, children }) => createPortal(
//   <div className="fixed inset-0 z-[9999] bg-black/50 flex items-center justify-center p-4" style={font}>
//     <div role="dialog" aria-modal="true" aria-label={title} className={`bg-white rounded-2xl shadow-2xl w-full ${wide ? 'max-w-3xl' : 'max-w-md'} max-h-full flex flex-col overflow-hidden`}>
//       <h2 className="bg-[#063C3F] text-white text-xl font-bold px-8 py-5 shrink-0">{title}</h2>
//       <div className="px-8 py-5 overflow-y-auto">{children}</div>
//     </div>
//   </div>,
//   document.body
// );

// export default function RawMaterialReceipt() {
//   const [query, setQuery] = useState({ search: '', status: '', page: 1, limit: PAGE_SIZES[0] });
//   const [searchText, setSearchText] = useState('');
//   const [loading, setLoading] = useState(true);
//   const latest = useRef(0);
//   const [list, setList] = useState({ data: [], total: 0, totalPages: 1 });
//   const [options, setOptions] = useState({ orders: [] });
//   const [form, setForm] = useState(null);
//   const [view, setView] = useState(null);
//   const [menu, setMenu] = useState(null);
//   const [statusBox, setStatusBox] = useState(null);
//   const [error, setError] = useState('');
//   const [busy, setBusy] = useState(false);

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

//   const open = async (row) => {
//     setError('');
//     try {
//       setOptions(await api('/lookups'));
//       setForm(row ? { ...row } : { date: new Date().toLocaleDateString('en-CA'), items: [] });
//     } catch (e) { setError(msg(e)); }
//   };
//   const set = (patch) => setForm((f) => ({ ...f, ...patch }));
//   const setItem = (n, patch) => set({ items: form.items.map((r, i) => (i === n ? { ...r, ...patch } : r)) });
//   const close = () => { setForm(null); setStatusBox(null); setError(''); };

//   // Runs a save action, then refreshes the list
//   const send = async (action) => {
//     setBusy(true);
//     setError('');
//     try {
//       await action();
//       close();
//       await load();
//     } catch (e) { setError(msg(e)); }
//     setBusy(false);
//   };

//   const save = (e) => {
//     e.preventDefault();
//     const status = e.nativeEvent.submitter.value;
//     send(() => api(form._id ? `/${form._id}` : '', form._id ? 'PUT' : 'POST', { ...form, status }));
//   };
//   const saveStatus = (e) => {
//     e.preventDefault();
//     send(() => api(`/${statusBox.row._id}/status`, 'PATCH', { status: statusBox.status }));
//   };

//   const pick = (action) => { const { row } = menu; setMenu(null); setError(''); action(row); };
//   const remove = (row) => { if (window.confirm(`Delete ${row.docNo}?`)) send(() => api(`/${row._id}`, 'DELETE')); };

//   const order = options.orders.find((o) => o._id === form?.sourceId);
//   const total = (form?.items || []).reduce((t, r) => t + r.qty * r.rate * (1 + r.taxPercent / 100), 0);
//   // Selecting a PO copies the materials still to be received
//   const pickOrder = (id) => {
//     const found = options.orders.find((o) => o._id === id);
//     set({ sourceId: id, items: (found?.items || []).map((i) => ({ ...i })) });
//   };
//   const alert = error && <p role="alert" className="mb-4 p-3 rounded-lg bg-red-50 text-red-800 text-sm">{error}</p>;

//   return (
//     <div className="p-6 bg-[#F8FFFC] min-h-screen" style={font}>
//       <h1 className="text-2xl font-bold text-[#151C26]">Raw Material Receipt</h1>
//       <p className="text-sm text-gray-600 mt-1 mb-6">Record material received against a purchase order.</p>

//       <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6 flex flex-wrap gap-4">
//         <input className={`${input} flex-1 min-w-[240px] max-w-xl`} placeholder="Search by receipt no., PO no., invoice or supplier..."
//           value={searchText} onChange={(e) => setSearchText(e.target.value)} />
//         <select className={`${input} !w-auto`} aria-label="Filter by status" value={query.status}
//           onChange={(e) => setQuery({ ...query, status: e.target.value, page: 1 })}>
//           <option value="">All Status</option>
//           {Object.keys(NEXT).map((s) => <option key={s}>{s}</option>)}
//         </select>
//         <button className={`${primary} ml-auto`} onClick={() => open()}>+ Add Receipt</button>
//       </div>

//       {!form && !statusBox && alert}

//       <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-x-auto">
//         <table className="w-full min-w-[980px] table-fixed text-sm text-left">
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
//                 <td className="px-4">{r.sourceNo}</td>
//                 <td className="px-4 break-words">{r.supplierName}</td>
//                 <td className="px-4 break-words">{r.invoiceNo}</td>
//                 <td className="px-4">{(r.total || 0).toFixed(2)}</td>
//                 <td className="px-4"><span className={`px-3 py-1 rounded-full text-xs font-medium ${BADGE[r.status]}`}>{r.status}</span></td>
//                 <td className="px-4">
//                   <button aria-label={`Actions for ${r.docNo}`} className="px-3 text-xl font-bold text-gray-600 rounded-md hover:bg-gray-100"
//                     onClick={(e) => {
//                       const box = e.currentTarget.getBoundingClientRect();
//                       setMenu({ row: r, top: Math.min(box.bottom + 4, window.innerHeight - 180), left: box.right - 170 });
//                     }}>⋮</button>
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

//       {menu && createPortal(
//         <>
//           <div className="fixed inset-0 z-[1500]" onClick={() => setMenu(null)} onWheel={() => setMenu(null)} />
//           <div className="fixed z-[1501] w-[170px] p-1.5 bg-white border border-gray-200 rounded-xl shadow-lg" style={{ top: menu.top, left: menu.left }}>
//             <button className={item} onClick={() => pick(setView)}>View Details</button>
//             <button className={item} disabled={menu.row.status !== 'Draft'} onClick={() => pick(open)}>Edit</button>
//             <button className={item} disabled={!NEXT[menu.row.status].length} onClick={() => pick((row) => setStatusBox({ row, status: '' }))}>Update Status</button>
//             <button className={`${item} text-red-700`} disabled={menu.row.status === 'Confirmed'} onClick={() => pick(remove)}>Delete</button>
//           </div>
//         </>,
//         document.body
//       )}

//       {view && (
//         <Dialog title="Raw Material Receipt Details" wide>
//           {[['Receipt No', view.docNo], ['Date', day(view.date)], ['Purchase Order', view.sourceNo], ['Requisition', view.requisitionNo], ['Sales Order', view.salesOrderNo], ['Supplier', view.supplierName], ['Address', view.supplierAddress],
//             ['Invoice No', view.invoiceNo], ['Invoice Date', day(view.invoiceDate)], ['Grand Total', view.total.toFixed(2)], ['Status', view.status], ['Remarks', view.remarks]].map(([label, value]) => (
//             <div key={label} className="flex justify-between gap-6 py-3 border-b border-gray-200 text-sm">
//               <span className="text-gray-500">{label}</span><span className="font-semibold text-right break-words min-w-0">{value || '-'}</span>
//             </div>
//           ))}
//           <h3 className="font-bold mt-5 mb-2">Materials</h3>
//           {view.items.map((i, n) => (
//             <div key={n} className="flex justify-between py-2 border-b border-gray-100 text-sm"><span>{i.itemName}</span><span>{i.qty} x {i.rate} + {i.taxPercent}% tax = {amount(i).toFixed(2)}</span></div>
//           ))}
//           <div className="flex justify-end mt-5"><button className={plain} onClick={() => setView(null)}>Close</button></div>
//         </Dialog>
//       )}

//       {statusBox && (
//         <Dialog title="Update Status">
//           <form onSubmit={saveStatus}>
//             <p className="text-sm text-gray-600 mb-4">{statusBox.row.docNo}, currently {statusBox.row.status}</p>
//             {alert}
//             <Field label="Select new status *">
//               <select required className={input} value={statusBox.status} onChange={(e) => setStatusBox({ ...statusBox, status: e.target.value })}>
//                 <option value="">Select</option>
//                 {NEXT[statusBox.row.status].map((s) => <option key={s}>{s}</option>)}
//               </select>
//             </Field>
//             <div className="flex justify-end gap-3 mt-5">
//               <button type="button" className={plain} onClick={close}>Close</button>
//               <button type="submit" disabled={busy} className={primary}>Update status</button>
//             </div>
//           </form>
//         </Dialog>
//       )}

//       {form && (
//         <Dialog title={form.docNo ? `Edit ${form.docNo}` : 'New Raw Material Receipt'} wide>
//           <form onSubmit={save}>
//             {alert}
//             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
//               <Field label="Date *"><input type="date" required className={input} value={day(form.date)} onChange={(e) => set({ date: e.target.value })} /></Field>
//               <Field label="Purchase order *">
//                 <select required className={input} value={form.sourceId || ''} onChange={(e) => pickOrder(e.target.value)}>
//                   <option value="">Select</option>
//                   {options.orders.map((o) => <option key={o._id} value={o._id}>{o.docNo} - {o.supplierName}</option>)}
//                 </select>
//               </Field>
//               <Field label="Supplier invoice no. *"><input required className={input} value={form.invoiceNo || ''} onChange={(e) => set({ invoiceNo: e.target.value })} /></Field>
//               <Field label="Invoice date"><input type="date" className={input} value={day(form.invoiceDate)} onChange={(e) => set({ invoiceDate: e.target.value })} /></Field>
//               <Field label="Supplier"><input readOnly className={input} value={order?.supplierName || form.supplierName || ''} /></Field>
//               <Field label="Supplier address"><input readOnly className={input} value={order?.supplierAddress || form.supplierAddress || ''} /></Field>
//             </div>
//             {order && <p className="mt-3 text-sm text-gray-600">Requisition {order.sourceNo}, sales order {order.salesOrderNo}, expected delivery {day(order.deliveryDate)}</p>}

//             <div className="flex gap-3 text-sm text-gray-500 mt-5 mb-1"><span className="flex-1">Raw material</span><span className="w-28">Received qty</span><span className="w-20">Rate</span><span className="w-16">Tax %</span><span className="w-5" /></div>
//             {form.items.map((r, n) => (
//               <div key={n} className="flex gap-3 items-center mb-2 text-sm">
//                 <span className="flex-1">{r.itemName}</span>
//                 <input type="number" required min="0.001" step="any" aria-label="Received quantity" className={`${input} !w-28`} value={r.qty} onChange={(e) => setItem(n, { qty: e.target.value })} />
//                 <span className="w-20">{r.rate}</span>
//                 <span className="w-16">{r.taxPercent}</span>
//                 <button type="button" aria-label="Remove row" className="w-5" onClick={() => set({ items: form.items.filter((_, i) => i !== n) })}>×</button>
//               </div>
//             ))}
//             <p className="text-right font-bold my-3">Grand total: {total.toFixed(2)}</p>
//             <Field label="Remarks"><textarea className={input} value={form.remarks || ''} onChange={(e) => set({ remarks: e.target.value })} /></Field>

//             <div className="flex justify-end gap-3 mt-5">
//               <button type="button" className={plain} onClick={close}>Close</button>
//               <button type="submit" value="Draft" disabled={busy} className={plain}>Save as draft</button>
//               <button type="submit" value="Confirmed" disabled={busy} className={primary}>Confirm</button>
//             </div>
//           </form>
//         </Dialog>
//       )}
//     </div>
//   );
// }

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import axios from 'axios';
import BASE_URL from '../../../config/Config';

const API = `${BASE_URL}/api/order-flow/tx/rm-receipt`;
const api = async (path = '', method = 'GET', data, params) =>
  (await axios({ url: API + path, method, data, params, headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } })).data;
const msg = (e) => e.response?.data?.message || e.message;
const day = (d) => (d ? String(d).slice(0, 10) : '');
const amount = (i) => i.qty * i.rate * (1 + i.taxPercent / 100);

const NEXT = { Draft: ['Confirmed', 'Cancelled'], Confirmed: ['Cancelled'], Cancelled: [] };
const BADGE = { Draft: 'bg-yellow-100 text-yellow-700', Confirmed: 'bg-blue-100 text-blue-700', Cancelled: 'bg-red-100 text-red-700' };
const input = 'w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:border-[#0A5C60]';
const primary = 'bg-[#063C3F] text-white rounded-lg text-sm font-semibold px-5 py-2.5 hover:bg-[#0A5C60] disabled:opacity-50';
const plain = 'border border-gray-300 rounded-lg text-sm px-4 py-2 text-gray-600 hover:bg-gray-50 disabled:opacity-40';
const item = 'block w-full text-left px-3 py-2 text-sm rounded hover:bg-gray-100 disabled:opacity-40 disabled:hover:bg-transparent';
const font = { fontFamily: 'Roboto, Helvetica, Arial, sans-serif' };

const PAGE_SIZES = [5, 10, 25, 50];
// Table columns and their widths (total 100%)
const COLUMNS = [['Receipt No', '12%'], ['Date', '11%'], ['Purchase Order', '14%'], ['Supplier', '21%'], ['Invoice No', '11%'], ['Total', '11%'], ['Status', '11%'], ['Actions', '9%']];

// Rate, sub total, tax aur grand total
const Totals = ({ items, total }) => {
  const subTotal = items.reduce((t, i) => t + i.qty * i.rate, 0);
  return (
    <div className="ml-auto max-w-xs mt-4 mb-4 text-sm space-y-1.5">
      {items.map((i, n) => (
        <p key={n} className="flex justify-between gap-4">
          <span className="text-gray-500">{items.length > 1 ? `Rate (item ${n + 1})` : 'Rate'}</span>
          <span>{Number(i.rate).toFixed(2)} × {Number(i.qty)}</span>
        </p>
      ))}
      <p className="flex justify-between"><span className="text-gray-500">Sub total</span><span>{subTotal.toFixed(2)}</span></p>
      <p className="flex justify-between"><span className="text-gray-500">Tax</span><span>{(total - subTotal).toFixed(2)}</span></p>
      <p className="flex justify-between font-bold text-base border-t border-gray-200 pt-2"><span>Grand total</span><span>{total.toFixed(2)}</span></p>
    </div>
  );
};

const Field = ({ label, children }) => (
  <label className="block text-sm font-medium text-gray-700"><span className="block mb-1">{label}</span>{children}</label>
);

const Dialog = ({ title, wide, extraWide, children }) => createPortal(
  <div className="fixed inset-0 z-[9999] bg-black/50 flex items-center justify-center p-4" style={font}>
    <div role="dialog" aria-modal="true" aria-label={title} className={`bg-white rounded-2xl shadow-2xl w-full ${extraWide ? 'max-w-5xl' : wide ? 'max-w-3xl' : 'max-w-md'} max-h-full flex flex-col overflow-hidden`}>
      <h2 className="bg-[#063C3F] text-white text-xl font-bold px-8 py-5 shrink-0">{title}</h2>
      <div className="px-8 py-5 overflow-y-auto">{children}</div>
    </div>
  </div>,
  document.body
);

export default function RawMaterialReceipt() {
  const [query, setQuery] = useState({ search: '', status: '', page: 1, limit: PAGE_SIZES[0] });
  const [searchText, setSearchText] = useState('');
  const [loading, setLoading] = useState(true);
  const latest = useRef(0);
  const [list, setList] = useState({ data: [], total: 0, totalPages: 1 });
  const [options, setOptions] = useState({ orders: [] });
  const [form, setForm] = useState(null);
  const [view, setView] = useState(null);
  const [menu, setMenu] = useState(null);
  const [statusBox, setStatusBox] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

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

  const open = async (row) => {
    setError('');
    try {
      setOptions(await api('/lookups'));
      setForm(row ? { ...row } : { date: new Date().toLocaleDateString('en-CA'), items: [] });
    } catch (e) { setError(msg(e)); }
  };
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const setItem = (n, patch) => set({ items: form.items.map((r, i) => (i === n ? { ...r, ...patch } : r)) });
  const close = () => { setForm(null); setStatusBox(null); setError(''); };

  // Runs a save action, then refreshes the list
  const send = async (action) => {
    setBusy(true);
    setError('');
    try {
      await action();
      close();
      await load();
    } catch (e) { setError(msg(e)); }
    setBusy(false);
  };

  const save = (e) => {
    e.preventDefault();
    const status = e.nativeEvent.submitter.value;
    send(() => api(form._id ? `/${form._id}` : '', form._id ? 'PUT' : 'POST', { ...form, status }));
  };
  const saveStatus = (e) => {
    e.preventDefault();
    send(() => api(`/${statusBox.row._id}/status`, 'PATCH', { status: statusBox.status }));
  };

  const pick = (action) => { const { row } = menu; setMenu(null); setError(''); action(row); };
  const remove = (row) => { if (window.confirm(`Delete ${row.docNo}?`)) send(() => api(`/${row._id}`, 'DELETE')); };

  const order = options.orders.find((o) => o._id === form?.sourceId);
  const total = (form?.items || []).reduce((t, r) => t + r.qty * r.rate * (1 + r.taxPercent / 100), 0);
  // Selecting a PO copies the materials still to be received
  const pickOrder = (id) => {
    const found = options.orders.find((o) => o._id === id);
    set({ sourceId: id, items: (found?.items || []).map((i) => ({ ...i })) });
  };
  const alert = error && <p role="alert" className="mb-4 p-3 rounded-lg bg-red-50 text-red-800 text-sm">{error}</p>;

  return (
    <div className="p-6 bg-[#F8FFFC] min-h-screen" style={font}>
      <h1 className="text-2xl font-bold text-[#151C26]">Raw Material Receipt</h1>
      <p className="text-sm text-gray-600 mt-1 mb-6">Record material received against a purchase order.</p>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6 flex flex-wrap gap-4">
        <input className={`${input} flex-1 min-w-[240px] max-w-xl`} placeholder="Search by receipt no., PO no., invoice or supplier..."
          value={searchText} onChange={(e) => setSearchText(e.target.value)} />
        <select className={`${input} !w-auto`} aria-label="Filter by status" value={query.status}
          onChange={(e) => setQuery({ ...query, status: e.target.value, page: 1 })}>
          <option value="">All Status</option>
          {Object.keys(NEXT).map((s) => <option key={s}>{s}</option>)}
        </select>
        <button className={`${primary} ml-auto`} onClick={() => open()}>+ Add Receipt</button>
      </div>

      {!form && !statusBox && alert}

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-x-auto">
        <table className="w-full min-w-[980px] table-fixed text-sm text-left">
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
                <td className="px-4">{r.sourceNo}</td>
                <td className="px-4 break-words">{r.supplierName}</td>
                <td className="px-4 break-words">{r.invoiceNo}</td>
                <td className="px-4">{(r.total || 0).toFixed(2)}</td>
                <td className="px-4"><span className={`px-3 py-1 rounded-full text-xs font-medium ${BADGE[r.status]}`}>{r.status}</span></td>
                <td className="px-4">
                  <button aria-label={`Actions for ${r.docNo}`} className="px-3 text-xl font-bold text-gray-600 rounded-md hover:bg-gray-100"
                    onClick={(e) => {
                      const box = e.currentTarget.getBoundingClientRect();
                      setMenu({ row: r, top: Math.min(box.bottom + 4, window.innerHeight - 180), left: box.right - 170 });
                    }}>⋮</button>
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

      {menu && createPortal(
        <>
          <div className="fixed inset-0 z-[1500]" onClick={() => setMenu(null)} onWheel={() => setMenu(null)} />
          <div className="fixed z-[1501] w-[170px] p-1.5 bg-white border border-gray-200 rounded-xl shadow-lg" style={{ top: menu.top, left: menu.left }}>
            <button className={item} onClick={() => pick(setView)}>View Details</button>
            <button className={item} disabled={menu.row.status !== 'Draft'} onClick={() => pick(open)}>Edit</button>
            <button className={item} disabled={!NEXT[menu.row.status].length} onClick={() => pick((row) => setStatusBox({ row, status: '' }))}>Update Status</button>
            <button className={`${item} text-red-700`} disabled={menu.row.status === 'Confirmed'} onClick={() => pick(remove)}>Delete</button>
          </div>
        </>,
        document.body
      )}

      {view && (
        <Dialog title="Raw Material Receipt Details" wide>
          {[['Receipt No', view.docNo], ['Date', day(view.date)], ['Purchase Order', view.sourceNo], ['Requisition', view.requisitionNo], ['Sales Order', view.salesOrderNo], ['Supplier', view.supplierName], ['Address', view.supplierAddress],
            ['Invoice No', view.invoiceNo], ['Invoice Date', day(view.invoiceDate)], ['Status', view.status], ['Remarks', view.remarks]].map(([label, value]) => (
            <div key={label} className="flex justify-between gap-6 py-3 border-b border-gray-200 text-sm">
              <span className="text-gray-500">{label}</span><span className="font-semibold text-right break-words min-w-0">{value || '-'}</span>
            </div>
          ))}
          <h3 className="font-bold text-[#151C26] mt-5 mb-2">Items</h3>
          <div className="overflow-x-auto border border-gray-200 rounded-lg">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-gray-500">
                <tr>{['Raw material', 'Quantity', 'Rate', 'Tax %', 'Tax Amt', 'Amount'].map((h, n) => <th key={h} className={`px-3 py-2.5 font-medium ${n ? 'text-right' : 'text-left'}`}>{h}</th>)}</tr>
              </thead>
              <tbody>
                {view.items.map((i, n) => (
                  <tr key={n} className="border-t border-gray-200 text-right">
                    <td className="px-3 py-2.5 text-left">{i.itemName}</td>
                    <td className="px-3">{i.qty}</td>
                    <td className="px-3">{Number(i.rate).toFixed(2)}</td>
                    <td className="px-3">{i.taxPercent}</td>
                    <td className="px-3">{(i.qty * i.rate * i.taxPercent / 100).toFixed(2)}</td>
                    <td className="px-3 font-semibold">{amount(i).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Totals items={view.items} total={view.total} />
          <div className="flex justify-end mt-5"><button className={plain} onClick={() => setView(null)}>Close</button></div>
        </Dialog>
      )}

      {statusBox && (
        <Dialog title="Update Status">
          <form onSubmit={saveStatus}>
            <p className="text-sm text-gray-600 mb-4">{statusBox.row.docNo}, currently {statusBox.row.status}</p>
            {alert}
            <Field label="Select new status *">
              <select required className={input} value={statusBox.status} onChange={(e) => setStatusBox({ ...statusBox, status: e.target.value })}>
                <option value="">Select</option>
                {NEXT[statusBox.row.status].map((s) => <option key={s}>{s}</option>)}
              </select>
            </Field>
            <div className="flex justify-end gap-3 mt-5">
              <button type="button" className={plain} onClick={close}>Close</button>
              <button type="submit" disabled={busy} className={primary}>Update status</button>
            </div>
          </form>
        </Dialog>
      )}

      {form && (
        <Dialog title={form.docNo ? `Edit ${form.docNo}` : 'New Raw Material Receipt'} extraWide>
          <form onSubmit={save}>
            {alert}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Field label="Date *"><input type="date" required className={input} value={day(form.date)} onChange={(e) => set({ date: e.target.value })} /></Field>
              <Field label="Purchase order *">
                <select required className={input} value={form.sourceId || ''} onChange={(e) => pickOrder(e.target.value)}>
                  <option value="">Select</option>
                  {options.orders.map((o) => <option key={o._id} value={o._id}>{o.docNo} - {o.supplierName}</option>)}
                </select>
              </Field>
              <Field label="Supplier invoice no. *"><input required className={input} value={form.invoiceNo || ''} onChange={(e) => set({ invoiceNo: e.target.value })} /></Field>
              <Field label="Invoice date"><input type="date" className={input} value={day(form.invoiceDate)} onChange={(e) => set({ invoiceDate: e.target.value })} /></Field>
              <Field label="Supplier"><input readOnly className={input} value={order?.supplierName || form.supplierName || ''} /></Field>
              <Field label="Supplier address"><input readOnly className={input} value={order?.supplierAddress || form.supplierAddress || ''} /></Field>
            </div>
            {order && <p className="mt-3 text-sm text-gray-600">Requisition {order.sourceNo}, sales order {order.salesOrderNo}, expected delivery {day(order.deliveryDate)}</p>}

            <h3 className="font-bold text-[#151C26] mt-6 mb-2">Items</h3>
            <div className="overflow-x-auto border border-gray-200 rounded-lg">
              <table className="w-full min-w-[760px] table-fixed text-sm">
                <colgroup>{['26%', '15%', '13%', '9%', '14%', '17%', '6%'].map((width, n) => <col key={n} style={{ width }} />)}</colgroup>
                <thead className="bg-gray-50 text-gray-500">
                  <tr>
                    {['Raw material', 'Received qty', 'Rate', 'Tax %'].map((h) => <th key={h} className="px-2 py-2.5 font-medium text-left">{h}</th>)}
                    <th className="px-2 py-2.5 font-medium text-right">Tax Amt</th>
                    <th className="px-2 py-2.5 font-medium text-right">Amount</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {form.items.length === 0 && <tr><td colSpan={7} className="p-5 text-center text-gray-400">Select a purchase order to add materials</td></tr>}
                  {form.items.map((r, n) => (
                    <tr key={n} className="border-t border-gray-200">
                      <td className="p-2 break-words">{r.itemName}</td>
                      <td className="p-2"><input type="number" required min="0.001" step="any" aria-label="Received quantity" className={input} value={r.qty} onChange={(e) => setItem(n, { qty: e.target.value })} /></td>
                      <td className="p-2">{Number(r.rate).toFixed(2)}</td>
                      <td className="p-2">{r.taxPercent}</td>
                      <td className="p-2 text-right break-words">{(r.qty * r.rate * r.taxPercent / 100).toFixed(2)}</td>
                      <td className="p-2 text-right font-semibold break-words">{amount(r).toFixed(2)}</td>
                      <td className="p-2 text-center"><button type="button" aria-label="Remove row" className="w-8 h-8 rounded-lg text-lg text-gray-500 hover:bg-red-50 hover:text-red-700" onClick={() => set({ items: form.items.filter((_, i) => i !== n) })}>×</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Totals items={form.items} total={total} />
            <Field label="Remarks"><textarea className={input} value={form.remarks || ''} onChange={(e) => set({ remarks: e.target.value })} /></Field>

            <div className="flex justify-end gap-3 mt-5">
              <button type="button" className={plain} onClick={close}>Close</button>
              <button type="submit" value="Draft" disabled={busy} className={plain}>Save as draft</button>
              <button type="submit" value="Confirmed" disabled={busy} className={primary}>Confirm</button>
            </div>
          </form>
        </Dialog>
      )}
    </div>
  );
}