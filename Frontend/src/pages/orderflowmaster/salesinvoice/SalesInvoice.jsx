// import React, { useState, useEffect, useRef } from 'react';
// import { createPortal } from 'react-dom';
// import axios from 'axios';
// import BASE_URL from '../../../config/Config';

// const FONT = { fontFamily: 'Roboto, Helvetica, Arial, sans-serif' };
// const today = () => new Date().toLocaleDateString('en-CA');
// const idOf = (v) => v?._id || v || '';

// const inputClass = 'w-full h-[46px] border border-gray-300 rounded-lg px-3 text-sm text-gray-800 bg-white focus:outline-none focus:border-[#0A5C60] disabled:bg-gray-100';
// const filterClass = 'h-[45px] px-3 text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:border-[#0A5C60]';
// const primaryBtn = 'bg-[#063C3F] text-white rounded-lg text-sm font-semibold hover:bg-[#0A5C60] transition';
// const plainBtn = 'h-[44px] px-6 text-sm border border-gray-300 rounded-lg bg-white text-gray-600 hover:bg-gray-100';
// const menuItem = 'w-full text-left px-4 py-2.5 text-sm hover:bg-gray-50';
// const STATUS_CLASS = {
//   Draft: 'bg-yellow-100 text-yellow-700',
//   Posted: 'bg-green-100 text-green-700',
//   Cancelled: 'bg-red-100 text-red-700'
// };

// const fmtDate = (d) => (d ? new Date(d).toLocaleDateString('en-IN') : '-');
// const money = (n) => Number(n || 0).toFixed(2);
// const lineTotal = (it) => Number(it.qty || 0) * Number(it.rate || 0) * (1 + Number(it.tax || 0) / 100);
// const esc = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;');

// const amountInWords = (num) => {
//   const a = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
//   const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
//   const two = (n) => (n < 20 ? a[n] : `${b[Math.floor(n / 10)]} ${a[n % 10]}`.trim());
//   const run = (n) => {
//     let out = '';
//     for (const [v, name] of [[1e7, 'Crore'], [1e5, 'Lakh'], [1e3, 'Thousand'], [100, 'Hundred']]) {
//       if (n >= v) {
//         out += `${run(Math.floor(n / v))} ${name} `;
//         n %= v;
//       }
//     }
//     return (out + two(n)).trim();
//   };
//   const total = Math.round(Number(num || 0) * 100);
//   const paise = total % 100;
//   return `Rupees ${run(Math.floor(total / 100)) || 'Zero'}${paise ? ` and ${two(paise)} Paise` : ''} Only`;
// };

// const printInvoice = (inv) => {
//   const items = inv.items || [];
//   const taxable = items.reduce((s, it) => s + it.qty * it.rate, 0);
//   const tax = items.reduce((s, it) => s + lineTotal(it) - it.qty * it.rate, 0);
//   const lines = items.map((it, i) => `<tr>
//     <td>${i + 1}</td><td>${esc(it.item?.name)}</td><td class="r">${it.qty}</td><td class="r">${money(it.rate)}</td>
//     <td class="r">${money(it.qty * it.rate)}</td><td class="r">${it.tax || 0}%</td>
//     <td class="r">${money(lineTotal(it) - it.qty * it.rate)}</td><td class="r">${money(lineTotal(it))}</td></tr>`).join('');

//   const w = window.open('', '_blank');
//   if (!w) return alert('Allow popups to print');
//   w.document.write(`<title>${esc(inv.invoiceNo)}</title>
//   <style>
//     @page { size: A4; margin: 0 }
//     * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact }
//     body { margin: 0; padding: 14mm; font: 13px Arial, sans-serif; color: #151C26 }
//     .head, .info, .foot { display: flex; justify-content: space-between; gap: 16px }
//     .head { border-bottom: 3px solid #063C3F; padding-bottom: 10px }
//     h1 { margin: 0; color: #063C3F; font-size: 24px } h2 { margin: 0; font-size: 18px }
//     .info { margin: 16px 0 } .box { flex: 1; border: 1px solid #ccc; padding: 10px; line-height: 1.7 }
//     table { width: 100%; border-collapse: collapse } th, td { border: 1px solid #ccc; padding: 7px; text-align: left }
//     th { background: #063C3F; color: #fff } .r { text-align: right }
//     .totals { width: 260px; margin: 12px 0 0 auto } .grand { font-weight: bold; font-size: 15px }
//     .words { margin: 14px 0; font-weight: bold }
//     .foot { margin-top: 60px; align-items: flex-end }
//     .sign { text-align: center; border-top: 1px solid #333; padding-top: 6px; width: 220px }
//   </style>
//   <div class="head"><h1>Suyash Enterprises</h1><h2>SALES INVOICE</h2></div>
//   <div class="info">
//     <div class="box"><b>Bill To</b><br>${esc(inv.salesOrder?.customer?.name)}<br>${esc(inv.salesOrder?.customer?.address)}</div>
//     <div class="box"><b>Invoice No:</b> ${esc(inv.invoiceNo)}<br><b>Date:</b> ${fmtDate(inv.date)}<br>
//       <b>Sales Order:</b> ${esc(inv.salesOrder?.orderNo)}<br><b>Status:</b> ${esc(inv.status)}</div>
//   </div>
//   <table>
//     <tr><th>Sr</th><th>Item</th><th class="r">Qty</th><th class="r">Rate</th><th class="r">Taxable</th><th class="r">Tax %</th><th class="r">Tax</th><th class="r">Amount</th></tr>
//     ${lines}
//   </table>
//   <table class="totals">
//     <tr><td>Subtotal</td><td class="r">${money(taxable)}</td></tr>
//     <tr><td>Tax</td><td class="r">${money(tax)}</td></tr>
//     <tr class="grand"><td>Grand Total</td><td class="r">₹ ${money(inv.grandTotal)}</td></tr>
//   </table>
//   <div class="words">${amountInWords(inv.grandTotal)}</div>
//   <div>Remarks: ${esc(inv.remarks || '-')}</div>
//   <div class="foot"><div>Receiver's Signature: ____________</div><div class="sign">For Suyash Enterprises<br>Authorised Signatory</div></div>`);
//   w.document.close();
//   w.focus();
//   w.print();
// };

// const Field = ({ label, children }) => (
//   <label className="block text-sm font-medium text-gray-700">
//     <span className="block mb-1.5">{label}</span>
//     {children}
//   </label>
// );

// const EMPTY_FORM = { date: '', salesOrder: '', customer: '', remarks: '', items: [] };

// const SalesInvoice = () => {
//   const [rows, setRows] = useState([]);
//   const [total, setTotal] = useState(0);
//   const [search, setSearch] = useState('');
//   const [status, setStatus] = useState('');
//   const [from, setFrom] = useState('');
//   const [to, setTo] = useState('');
//   const [page, setPage] = useState(1);
//   const [limit, setLimit] = useState(5);
//   const [orders, setOrders] = useState([]);
//   const [form, setForm] = useState(EMPTY_FORM);
//   const [showModal, setShowModal] = useState(false);
//   const [editId, setEditId] = useState(null);
//   const [readOnly, setReadOnly] = useState(false);
//   const [openActionId, setOpenActionId] = useState(null);
//   const actionMenuRef = useRef(null);

//   const config = { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } };
//   const url = `${BASE_URL}/api/order-flow/tx/sales-invoice`;
//   const totalPages = Math.max(1, Math.ceil(total / limit));
//   const showError = (err) => alert(err.response?.data?.message || err.message);

//   useEffect(() => {
//     const onDocClick = (e) => {
//       if (actionMenuRef.current && !actionMenuRef.current.contains(e.target)) setOpenActionId(null);
//     };
//     document.addEventListener('mousedown', onDocClick);
//     return () => document.removeEventListener('mousedown', onDocClick);
//   }, []);

//   const fetchData = async () => {
//     try {
//       const res = await axios.get(url, { ...config, params: { page, limit, search, status, from, to } });
//       setRows(res.data.data || []);
//       setTotal(res.data.total || 0);
//     } catch (err) {
//       showError(err);
//     }
//   };

//   const fetchOrders = async () => {
//     try {
//       const res = await axios.get(`${url}/lookups`, config);
//       setOrders(res.data.data || []);
//     } catch (err) {
//       console.error(err.response?.data?.message || err.message);
//     }
//   };

//   useEffect(() => { fetchData(); }, [page, limit, search, status, from, to]);
//   useEffect(() => { fetchOrders(); }, []);

//   const buildItems = (so, saved = []) =>
//     (so?.items || []).map((it) => {
//       const itemId = idOf(it.product);
//       const old = saved.find((s) => idOf(s.item) === itemId);
//       const ordered = Number(it.qty || 0);
//       return {
//         item: itemId,
//         name: it.product?.name || itemId,
//         ordered,
//         pending: Math.max(0, ordered - Number(it.invoicedQty || 0) + Number(old?.qty || 0)),
//         qty: old?.qty ?? '',
//         rate: old?.rate ?? Number(it.rate || 0),
//         tax: old?.tax ?? Number(it.taxPercent || 0)
//       };
//     });

//   const onSelectOrder = (orderId) => {
//     const so = orders.find((o) => o._id === orderId);
//     setForm((prev) => ({ ...prev, salesOrder: orderId, customer: so?.customer?.name || '', items: buildItems(so) }));
//   };

//   const openModal = (row, view = false) => {
//     setOpenActionId(null);
//     setEditId(row?._id || null);
//     setReadOnly(view);
//     const soId = row ? idOf(row.salesOrder) : '';
//     const so = orders.find((o) => o._id === soId);
//     setForm(row ? {
//       date: row.date?.slice(0, 10) || today(),
//       salesOrder: soId,
//       customer: so?.customer?.name || row.salesOrder?.customer?.name || '',
//       remarks: row.remarks || '',
//       items: buildItems(so || row.salesOrder, row.items || [])
//     } : { ...EMPTY_FORM, date: today() });
//     setShowModal(true);
//   };

//   const setValue = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));
//   const setItem = (idx, key, val) =>
//     setValue('items', form.items.map((x, i) => (i === idx ? { ...x, [key]: val } : x)));

//   const grandTotal = form.items.reduce((sum, it) => sum + lineTotal(it), 0);

//   const handleSubmit = async (e) => {
//     e.preventDefault();
//     const used = form.items.filter((it) => Number(it.qty) > 0);
//     if (!used.length) return alert('Enter invoice quantity for at least one item');
//     const over = used.find((it) => Number(it.qty) > it.pending + 1e-6);
//     if (over) return alert(`${over.name}: only ${over.pending} is pending to invoice`);

//     const body = {
//       date: form.date,
//       salesOrder: form.salesOrder,
//       remarks: form.remarks,
//       items: used.map((it) => ({ item: it.item, qty: Number(it.qty), rate: Number(it.rate || 0), tax: Number(it.tax || 0) }))
//     };

//     try {
//       if (editId) await axios.put(`${url}/${editId}`, body, config);
//       else await axios.post(url, body, config);
//       setShowModal(false);
//       fetchData();
//       fetchOrders();
//     } catch (err) {
//       showError(err);
//     }
//   };

//   const handleAction = async (id, action) => {
//     setOpenActionId(null);
//     if (!window.confirm(`Are you sure you want to ${action} this invoice?`)) return;
//     try {
//       await axios.patch(`${url}/${id}/${action}`, {}, config);
//       fetchData();
//       fetchOrders();
//     } catch (err) {
//       showError(err);
//     }
//   };

//   const currentRow = rows.find((r) => r._id === editId) || {};
//   const resetPage = (setter) => (e) => { setter(e.target.value); setPage(1); };

//   return (
//     <div className="p-6 bg-[#F8FFFC] min-h-screen" style={FONT}>
//       <div className="mb-6">
//         <h1 className="text-2xl font-bold text-[#151C26]">Sales Invoice</h1>
//         <p className="text-sm text-gray-600 mt-1">Create invoice against a confirmed Sales Order</p>
//       </div>

//       <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6 flex flex-wrap items-center gap-4">
//         <input placeholder="Search by invoice, order or customer..." value={search} onChange={resetPage(setSearch)} className={`${filterClass} flex-1 max-w-xl`} />
//         <select value={status} onChange={resetPage(setStatus)} className={filterClass}>
//           <option value="">All Status</option>
//           {Object.keys(STATUS_CLASS).map((s) => <option key={s}>{s}</option>)}
//         </select>
//         <input type="date" aria-label="From date" value={from} onChange={resetPage(setFrom)} className={filterClass} />
//         <input type="date" aria-label="To date" value={to} onChange={resetPage(setTo)} className={filterClass} />
//         <button onClick={() => openModal()} className={`${primaryBtn} px-6 h-[45px] ml-auto`}>+ Add Invoice</button>
//       </div>

//       <div className="bg-white rounded-xl shadow-sm border border-gray-200">
//         <table className="w-full text-sm text-left">
//           <thead>
//             <tr className="bg-[#063C3F] text-white">
//               {['Invoice No.', 'Date', 'Sales Order', 'Customer', 'Total', 'Status', 'Actions'].map((h) => (
//                 <th key={h} className="px-4 py-5 font-bold">{h}</th>
//               ))}
//             </tr>
//           </thead>
//           <tbody>
//             {rows.length === 0 && (
//               <tr><td colSpan={7} className="p-10 text-center text-gray-400">No records found</td></tr>
//             )}
//             {rows.map((row) => (
//               <tr key={row._id} className="border-b border-gray-200 hover:bg-gray-50">
//                 <td className="px-4 py-5 font-bold text-[#151C26]">{row.invoiceNo}</td>
//                 <td className="px-4 py-5">{fmtDate(row.date)}</td>
//                 <td className="px-4 py-5">{row.salesOrder?.orderNo || '-'}</td>
//                 <td className="px-4 py-5">{row.salesOrder?.customer?.name || '-'}</td>
//                 <td className="px-4 py-5">{money(row.grandTotal)}</td>
//                 <td className="px-4 py-5">
//                   <span className={`px-3 py-1 rounded-full text-xs font-medium ${STATUS_CLASS[row.status]}`}>{row.status}</span>
//                 </td>
//                 <td className="px-4 py-5 relative">
//                   <button aria-label="Actions" className="px-2 text-xl font-bold text-gray-600 rounded-md hover:bg-gray-100"
//                     onClick={() => setOpenActionId(openActionId === row._id ? null : row._id)}>⋮</button>
//                   {openActionId === row._id && (
//                     <div ref={actionMenuRef} className="absolute right-4 top-14 w-40 bg-white rounded-lg shadow-lg border border-gray-200 z-50 py-1">
//                       <button className={`${menuItem} text-gray-700`} onClick={() => openModal(row, true)}>View Details</button>
//                       <button className={`${menuItem} text-gray-700`} onClick={() => { setOpenActionId(null); printInvoice(row); }}>Print</button>
//                       {row.status === 'Draft' && (
//                         <>
//                           <button className={`${menuItem} text-gray-700`} onClick={() => openModal(row)}>Edit</button>
//                           <button className={`${menuItem} text-gray-700`} onClick={() => handleAction(row._id, 'post')}>Post</button>
//                         </>
//                       )}
//                       {row.status !== 'Cancelled' && (
//                         <button className={`${menuItem} text-red-600`} onClick={() => handleAction(row._id, 'cancel')}>Cancel</button>
//                       )}
//                     </div>
//                   )}
//                 </td>
//               </tr>
//             ))}
//           </tbody>
//         </table>

//         <div className="flex items-center justify-between px-6 py-3 text-xs text-gray-500">
//           <span>Total: {total} record(s)</span>
//           <div className="flex items-center gap-3">
//             Rows per page:
//             <select value={limit} onChange={(e) => { setLimit(Number(e.target.value)); setPage(1); }} className="border border-gray-200 rounded px-2 py-1">
//               {[5, 10, 25].map((n) => <option key={n}>{n}</option>)}
//             </select>
//             <span>Page {page} of {totalPages}</span>
//             <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="px-2 text-lg disabled:opacity-40">‹</button>
//             <button disabled={page >= totalPages} onClick={() => setPage(page + 1)} className="px-2 text-lg disabled:opacity-40">›</button>
//           </div>
//         </div>
//       </div>

//       {showModal && createPortal(
//         <div className="fixed inset-0 bg-black/50 flex items-center justify-center" style={{ ...FONT, zIndex: 9999, padding: '88px 16px 16px' }}>
//           <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-full flex flex-col overflow-hidden">
//             <div className="flex items-center justify-between px-6 py-4 bg-[#063C3F] text-white">
//               <h2 className="text-xl font-bold">{readOnly ? 'Invoice Details' : editId ? 'Edit Invoice' : 'Add New Invoice'}</h2>
//               <button type="button" onClick={() => setShowModal(false)} aria-label="Close" className="text-2xl leading-none">×</button>
//             </div>

//             <form onSubmit={handleSubmit} className="flex flex-col min-h-0">
//               <div className="p-6 space-y-6 overflow-y-auto">
//                 <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
//                   <Field label="Date *">
//                     <input type="date" required disabled={readOnly} value={form.date} onChange={(e) => setValue('date', e.target.value)} className={inputClass} />
//                   </Field>
//                   <Field label="Sales Order *">
//                     {readOnly ? (
//                       <input disabled value={currentRow.salesOrder?.orderNo || ''} className={inputClass} />
//                     ) : (
//                       <select required value={form.salesOrder} onChange={(e) => onSelectOrder(e.target.value)} className={inputClass}>
//                         <option value="">Select Sales Order</option>
//                         {orders.map((o) => <option key={o._id} value={o._id}>{o.orderNo} - {o.customer?.name || ''}</option>)}
//                       </select>
//                     )}
//                   </Field>
//                   <Field label="Customer">
//                     <input disabled value={form.customer} className={inputClass} />
//                   </Field>
//                 </div>

//                 {form.items.length === 0 ? (
//                   <div className="border border-dashed border-gray-300 rounded-lg py-6 text-center text-sm text-gray-400">
//                     Select a Sales Order to load items
//                   </div>
//                 ) : (
//                   <table className="w-full text-sm text-left">
//                     <thead className="bg-[#063C3F] text-white">
//                       <tr>
//                         {['Item', 'Ordered', ...(readOnly ? [] : ['Pending']), 'Invoice Qty', 'Rate', 'Tax %', 'Total'].map((h) => (
//                           <th key={h} className="px-3 py-3 font-semibold">{h}</th>
//                         ))}
//                       </tr>
//                     </thead>
//                     <tbody>
//                       {form.items.filter((it) => !readOnly || Number(it.qty) > 0).map((it, idx) => (
//                         <tr key={it.item} className="border-b border-gray-200">
//                           <td className="px-3 py-2 font-medium">{it.name}</td>
//                           <td className="px-3 py-2">{it.ordered}</td>
//                           {!readOnly && <td className="px-3 py-2">{it.pending}</td>}
//                           {['qty', 'rate', 'tax'].map((key) => (
//                             <td key={key} className="px-3 py-2 w-28">
//                               {readOnly ? it[key] : (
//                                 <input type="number" min="0" step="any" max={key === 'qty' ? it.pending : undefined}
//                                   value={it[key]} aria-label={`${key} of ${it.name}`}
//                                   onChange={(e) => setItem(idx, key, e.target.value)} className={inputClass} />
//                               )}
//                             </td>
//                           ))}
//                           <td className="px-3 py-2 font-semibold">{money(lineTotal(it))}</td>
//                         </tr>
//                       ))}
//                     </tbody>
//                   </table>
//                 )}

//                 <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
//                   <Field label="Remarks">
//                     <input disabled={readOnly} value={form.remarks} onChange={(e) => setValue('remarks', e.target.value)} className={inputClass} />
//                   </Field>
//                   <div className="text-right self-end">
//                     <div className="text-xs text-gray-500 uppercase font-semibold">Grand Total</div>
//                     <div className="text-2xl font-bold text-[#151C26]">{money(readOnly ? currentRow.grandTotal : grandTotal)}</div>
//                   </div>
//                 </div>
//               </div>

//               <div className="flex justify-end gap-3 px-6 py-4 bg-gray-50 border-t border-gray-200">
//                 {readOnly && (
//                   <button type="button" onClick={() => printInvoice(currentRow)} className={`${primaryBtn} h-[44px] px-6`}>Print</button>
//                 )}
//                 <button type="button" onClick={() => setShowModal(false)} className={plainBtn}>{readOnly ? 'Close' : 'Cancel'}</button>
//                 {!readOnly && <button type="submit" className={`${primaryBtn} h-[44px] px-8`}>{editId ? 'Update' : 'Save'}</button>}
//               </div>
//             </form>
//           </div>
//         </div>,
//         document.body
//       )}
//     </div>
//   );
// };

// export default SalesInvoice;


import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import axios from 'axios';
import BASE_URL from '../../../config/Config';

const FONT = { fontFamily: 'Roboto, Helvetica, Arial, sans-serif' };
const today = () => new Date().toLocaleDateString('en-CA');
const idOf = (v) => v?._id || v || '';

const inputClass = 'w-full h-[46px] border border-gray-300 rounded-lg px-3 text-sm text-gray-800 bg-white focus:outline-none focus:border-[#0A5C60] disabled:bg-gray-100';
const filterClass = 'h-[45px] px-3 text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:border-[#0A5C60]';
const primaryBtn = 'bg-[#063C3F] text-white rounded-lg text-sm font-semibold hover:bg-[#0A5C60] transition';
const plainBtn = 'h-[44px] px-6 text-sm border border-gray-300 rounded-lg bg-white text-gray-600 hover:bg-gray-100';
const menuItem = 'w-full text-left px-4 py-2.5 text-sm hover:bg-gray-50';
const STATUS_CLASS = {
  Draft: 'bg-yellow-100 text-yellow-700',
  Posted: 'bg-green-100 text-green-700',
  Cancelled: 'bg-red-100 text-red-700'
};

const fmtDate = (d) => (d ? new Date(d).toLocaleDateString('en-IN') : '-');
const money = (n) => Number(n || 0).toFixed(2);
const lineTotal = (it) => Number(it.qty || 0) * Number(it.rate || 0) * (1 + Number(it.tax || 0) / 100);
const esc = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;');

const amountInWords = (num) => {
  const a = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  const two = (n) => (n < 20 ? a[n] : `${b[Math.floor(n / 10)]} ${a[n % 10]}`.trim());
  const run = (n) => {
    let out = '';
    for (const [v, name] of [[1e7, 'Crore'], [1e5, 'Lakh'], [1e3, 'Thousand'], [100, 'Hundred']]) {
      if (n >= v) {
        out += `${run(Math.floor(n / v))} ${name} `;
        n %= v;
      }
    }
    return (out + two(n)).trim();
  };
  const total = Math.round(Number(num || 0) * 100);
  const paise = total % 100;
  return `Rupees ${run(Math.floor(total / 100)) || 'Zero'}${paise ? ` and ${two(paise)} Paise` : ''} Only`;
};

const printInvoice = (inv) => {
  const items = inv.items || [];
  const taxable = items.reduce((s, it) => s + it.qty * it.rate, 0);
  const tax = items.reduce((s, it) => s + lineTotal(it) - it.qty * it.rate, 0);
  const lines = items.map((it, i) => `<tr>
    <td>${i + 1}</td><td>${esc(it.item?.name)}</td><td class="r">${it.qty}</td><td class="r">${money(it.rate)}</td>
    <td class="r">${money(it.qty * it.rate)}</td><td class="r">${it.tax || 0}%</td>
    <td class="r">${money(lineTotal(it) - it.qty * it.rate)}</td><td class="r">${money(lineTotal(it))}</td></tr>`).join('');

  const w = window.open('', '_blank');
  if (!w) return alert('Allow popups to print');
  w.document.write(`<title>${esc(inv.invoiceNo)}</title>
  <style>
    @page { size: A4; margin: 0 }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact }
    body { margin: 0; padding: 14mm; font: 13px Arial, sans-serif; color: #151C26 }
    .head, .info, .foot { display: flex; justify-content: space-between; gap: 16px }
    .head { border-bottom: 3px solid #063C3F; padding-bottom: 10px }
    h1 { margin: 0; color: #063C3F; font-size: 24px } h2 { margin: 0; font-size: 18px }
    .info { margin: 16px 0 } .box { flex: 1; border: 1px solid #ccc; padding: 10px; line-height: 1.7 }
    table { width: 100%; border-collapse: collapse } th, td { border: 1px solid #ccc; padding: 7px; text-align: left }
    th { background: #063C3F; color: #fff } .r { text-align: right }
    .totals { width: 260px; margin: 12px 0 0 auto } .grand { font-weight: bold; font-size: 15px }
    .words { margin: 14px 0; font-weight: bold }
    .foot { margin-top: 60px; align-items: flex-end }
    .sign { text-align: center; border-top: 1px solid #333; padding-top: 6px; width: 220px }
  </style>
  <div class="head"><h1>Suyash Enterprises</h1><h2>SALES INVOICE</h2></div>
  <div class="info">
    <div class="box"><b>Bill To</b><br>${esc(inv.salesOrder?.customer?.name)}<br>${esc(inv.salesOrder?.customer?.address)}</div>
    <div class="box"><b>Invoice No:</b> ${esc(inv.invoiceNo)}<br><b>Date:</b> ${fmtDate(inv.date)}<br>
      <b>Sales Order:</b> ${esc(inv.salesOrder?.orderNo)}<br><b>Status:</b> ${esc(inv.status)}</div>
  </div>
  <table>
    <tr><th>Sr</th><th>Item</th><th class="r">Qty</th><th class="r">Rate</th><th class="r">Taxable</th><th class="r">Tax %</th><th class="r">Tax</th><th class="r">Amount</th></tr>
    ${lines}
  </table>
  <table class="totals">
    <tr><td>Subtotal</td><td class="r">${money(taxable)}</td></tr>
    <tr><td>Tax</td><td class="r">${money(tax)}</td></tr>
    <tr class="grand"><td>Grand Total</td><td class="r">₹ ${money(inv.grandTotal)}</td></tr>
  </table>
  <div class="words">${amountInWords(inv.grandTotal)}</div>
  <div>Remarks: ${esc(inv.remarks || '-')}</div>
  <div class="foot"><div>Receiver's Signature: ____________</div><div class="sign">For Suyash Enterprises<br>Authorised Signatory</div></div>`);
  w.document.close();
  w.focus();
  w.print();
};

const Field = ({ label, children }) => (
  <label className="block text-sm font-medium text-gray-700">
    <span className="block mb-1.5">{label}</span>
    {children}
  </label>
);

const EMPTY_FORM = { date: '', salesOrder: '', customer: '', remarks: '', items: [] };

const SalesInvoice = () => {
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(5);
  const [orders, setOrders] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState(null);
  const [readOnly, setReadOnly] = useState(false);
  const [openActionId, setOpenActionId] = useState(null);
  const actionMenuRef = useRef(null);

  const config = { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } };
  const url = `${BASE_URL}/api/order-flow/tx/sales-invoice`;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const showError = (err) => alert(err.response?.data?.message || err.message);

  useEffect(() => {
    const onDocClick = (e) => {
      if (actionMenuRef.current && !actionMenuRef.current.contains(e.target)) setOpenActionId(null);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const fetchData = async () => {
    try {
      const res = await axios.get(url, { ...config, params: { page, limit, search, status, from, to } });
      setRows(res.data.data || []);
      setTotal(res.data.total || 0);
    } catch (err) {
      showError(err);
    }
  };

  const fetchOrders = async () => {
    try {
      const res = await axios.get(`${url}/lookups`, config);
      setOrders(res.data.data || []);
    } catch (err) {
      console.error(err.response?.data?.message || err.message);
    }
  };

  useEffect(() => { fetchData(); }, [page, limit, search, status, from, to]);
  useEffect(() => { fetchOrders(); }, []);

  const buildItems = (so, saved = []) =>
    (so?.items || []).map((it) => {
      const itemId = idOf(it.product);
      const old = saved.find((s) => idOf(s.item) === itemId);
      const ordered = Number(it.qty || 0);
      return {
        item: itemId,
        name: it.product?.name || itemId,
        ordered,
        pending: Math.max(0, ordered - Number(it.invoicedQty || 0) + Number(old?.qty || 0)),
        qty: old?.qty ?? '',
        rate: old?.rate ?? Number(it.rate || 0),
        tax: old?.tax ?? Number(it.taxPercent || 0)
      };
    });

  const onSelectOrder = (orderId) => {
    const so = orders.find((o) => o._id === orderId);
    setForm((prev) => ({ ...prev, salesOrder: orderId, customer: so?.customer?.name || '', items: buildItems(so).map((it) => ({ ...it, qty: it.pending || '' })) }));
  };

  const openModal = (row, view = false) => {
    setOpenActionId(null);
    setEditId(row?._id || null);
    setReadOnly(view);
    const soId = row ? idOf(row.salesOrder) : '';
    const so = orders.find((o) => o._id === soId);
    setForm(row ? {
      date: row.date?.slice(0, 10) || today(),
      salesOrder: soId,
      customer: so?.customer?.name || row.salesOrder?.customer?.name || '',
      remarks: row.remarks || '',
      items: buildItems(so || row.salesOrder, row.items || [])
    } : { ...EMPTY_FORM, date: today() });
    setShowModal(true);
  };

  const setValue = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));
  const setItem = (idx, key, val) =>
    setValue('items', form.items.map((x, i) => (i === idx ? { ...x, [key]: val } : x)));

  const grandTotal = form.items.reduce((sum, it) => sum + lineTotal(it), 0);

  const shownTotal = Number((readOnly ? rows.find((r) => r._id === editId)?.grandTotal : grandTotal) || 0);
  const subTotal = form.items.reduce((sum, it) => sum + Number(it.qty || 0) * Number(it.rate || 0), 0);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const used = form.items.filter((it) => Number(it.qty) > 0);
    if (!used.length) return alert('Enter invoice quantity for at least one item');
    const over = used.find((it) => Number(it.qty) > it.pending + 1e-6);
    if (over) return alert(`${over.name}: only ${over.pending} is pending to invoice`);

    const body = {
      date: form.date,
      salesOrder: form.salesOrder,
      remarks: form.remarks,
      items: used.map((it) => ({ item: it.item, qty: Number(it.qty), rate: Number(it.rate || 0), tax: Number(it.tax || 0) }))
    };

    try {
      if (editId) await axios.put(`${url}/${editId}`, body, config);
      else await axios.post(url, body, config);
      setShowModal(false);
      fetchData();
      fetchOrders();
    } catch (err) {
      showError(err);
    }
  };

  const handleAction = async (id, action) => {
    setOpenActionId(null);
    if (!window.confirm(`Are you sure you want to ${action} this invoice?`)) return;
    try {
      await axios.patch(`${url}/${id}/${action}`, {}, config);
      fetchData();
      fetchOrders();
    } catch (err) {
      showError(err);
    }
  };

  const currentRow = rows.find((r) => r._id === editId) || {};
  const resetPage = (setter) => (e) => { setter(e.target.value); setPage(1); };

  return (
    <div className="p-6 bg-[#F8FFFC] min-h-screen" style={FONT}>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-[#151C26]">Sales Invoice</h1>
        <p className="text-sm text-gray-600 mt-1">Create invoice against a confirmed Sales Order</p>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6 flex flex-wrap items-center gap-4">
        <input placeholder="Search by invoice, order or customer..." value={search} onChange={resetPage(setSearch)} className={`${filterClass} flex-1 max-w-xl`} />
        <select value={status} onChange={resetPage(setStatus)} className={filterClass}>
          <option value="">All Status</option>
          {Object.keys(STATUS_CLASS).map((s) => <option key={s}>{s}</option>)}
        </select>
        <input type="date" aria-label="From date" value={from} onChange={resetPage(setFrom)} className={filterClass} />
        <input type="date" aria-label="To date" value={to} onChange={resetPage(setTo)} className={filterClass} />
        <button onClick={() => openModal()} className={`${primaryBtn} px-6 h-[45px] ml-auto`}>+ Add Invoice</button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        <table className="w-full text-sm text-left">
          <thead>
            <tr className="bg-[#063C3F] text-white">
              {['Invoice No.', 'Date', 'Sales Order', 'Customer', 'Total', 'Status', 'Actions'].map((h) => (
                <th key={h} className="px-4 py-5 font-bold">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr><td colSpan={7} className="p-10 text-center text-gray-400">No records found</td></tr>
            )}
            {rows.map((row) => (
              <tr key={row._id} className="border-b border-gray-200 hover:bg-gray-50">
                <td className="px-4 py-5 font-bold text-[#151C26]">{row.invoiceNo}</td>
                <td className="px-4 py-5">{fmtDate(row.date)}</td>
                <td className="px-4 py-5">{row.salesOrder?.orderNo || '-'}</td>
                <td className="px-4 py-5">{row.salesOrder?.customer?.name || '-'}</td>
                <td className="px-4 py-5">{money(row.grandTotal)}</td>
                <td className="px-4 py-5">
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${STATUS_CLASS[row.status]}`}>{row.status}</span>
                </td>
                <td className="px-4 py-5 relative">
                  <button aria-label="Actions" className="px-2 text-xl font-bold text-gray-600 rounded-md hover:bg-gray-100"
                    onClick={() => setOpenActionId(openActionId === row._id ? null : row._id)}>⋮</button>
                  {openActionId === row._id && (
                    <div ref={actionMenuRef} className="absolute right-4 top-14 w-40 bg-white rounded-lg shadow-lg border border-gray-200 z-50 py-1">
                      <button className={`${menuItem} text-gray-700`} onClick={() => openModal(row, true)}>View Details</button>
                      <button className={`${menuItem} text-gray-700`} onClick={() => { setOpenActionId(null); printInvoice(row); }}>Print</button>
                      {row.status === 'Draft' && (
                        <>
                          <button className={`${menuItem} text-gray-700`} onClick={() => openModal(row)}>Edit</button>
                          <button className={`${menuItem} text-gray-700`} onClick={() => handleAction(row._id, 'post')}>Post</button>
                        </>
                      )}
                      {row.status !== 'Cancelled' && (
                        <button className={`${menuItem} text-red-600`} onClick={() => handleAction(row._id, 'cancel')}>Cancel</button>
                      )}
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="flex items-center justify-between px-6 py-3 text-xs text-gray-500">
          <span>Total: {total} record(s)</span>
          <div className="flex items-center gap-3">
            Rows per page:
            <select value={limit} onChange={(e) => { setLimit(Number(e.target.value)); setPage(1); }} className="border border-gray-200 rounded px-2 py-1">
              {[5, 10, 25].map((n) => <option key={n}>{n}</option>)}
            </select>
            <span>Page {page} of {totalPages}</span>
            <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="px-2 text-lg disabled:opacity-40">‹</button>
            <button disabled={page >= totalPages} onClick={() => setPage(page + 1)} className="px-2 text-lg disabled:opacity-40">›</button>
          </div>
        </div>
      </div>

      {showModal && createPortal(
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center" style={{ ...FONT, zIndex: 9999, padding: '88px 16px 16px' }}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-full flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 bg-[#063C3F] text-white">
              <h2 className="text-xl font-bold">{readOnly ? 'Invoice Details' : editId ? 'Edit Invoice' : 'Add New Invoice'}</h2>
              <button type="button" onClick={() => setShowModal(false)} aria-label="Close" className="text-2xl leading-none">×</button>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col min-h-0">
              <div className="p-6 space-y-6 overflow-y-auto">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <Field label="Date *">
                    <input type="date" required disabled={readOnly} value={form.date} onChange={(e) => setValue('date', e.target.value)} className={inputClass} />
                  </Field>
                  <Field label="Sales Order *">
                    {readOnly ? (
                      <input disabled value={currentRow.salesOrder?.orderNo || ''} className={inputClass} />
                    ) : (
                      <select required value={form.salesOrder} onChange={(e) => onSelectOrder(e.target.value)} className={inputClass}>
                        <option value="">Select Sales Order</option>
                        {orders.map((o) => <option key={o._id} value={o._id}>{o.orderNo} - {o.customer?.name || ''}</option>)}
                      </select>
                    )}
                  </Field>
                  <Field label="Customer">
                    <input disabled value={form.customer} className={inputClass} />
                  </Field>
                </div>

                {form.items.length === 0 ? (
                  <div className="border border-dashed border-gray-300 rounded-lg py-6 text-center text-sm text-gray-400">
                    Select a Sales Order to load items
                  </div>
                ) : (
                  <table className="w-full text-sm text-left">
                    <thead className="bg-[#063C3F] text-white">
                      <tr>
                        {['Item', 'Ordered', ...(readOnly ? [] : ['Pending']), 'Invoice Qty', 'Rate', 'Tax %', 'Total'].map((h) => (
                          <th key={h} className="px-3 py-3 font-semibold">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {form.items.filter((it) => !readOnly || Number(it.qty) > 0).map((it, idx) => (
                        <tr key={it.item} className="border-b border-gray-200">
                          <td className="px-3 py-2 font-medium">{it.name}</td>
                          <td className="px-3 py-2">{it.ordered}</td>
                          {!readOnly && <td className="px-3 py-2">{it.pending}</td>}
                          {['qty', 'rate', 'tax'].map((key) => (
                            <td key={key} className="px-3 py-2 w-28">
                              {readOnly || key !== 'qty' ? it[key] : (
                                <input type="number" min="0" step="any" max={it.pending}
                                  value={it[key]} aria-label={`${key} of ${it.name}`}
                                  onChange={(e) => setItem(idx, key, e.target.value)} className={inputClass} />
                              )}
                            </td>
                          ))}
                          <td className="px-3 py-2 font-semibold">{money(lineTotal(it))}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field label="Remarks">
                    <input disabled={readOnly} value={form.remarks} onChange={(e) => setValue('remarks', e.target.value)} className={inputClass} />
                  </Field>
                  <div className="w-full max-w-xs ml-auto self-end text-sm space-y-1.5">
                    {form.items.filter((it) => Number(it.qty) > 0).map((it, n, list) => (
                      <p key={it.item} className="flex justify-between gap-4">
                        <span className="text-gray-500">{list.length > 1 ? `Rate (item ${n + 1})` : 'Rate'}</span>
                        <span>{money(it.rate)} × {Number(it.qty)}</span>
                      </p>
                    ))}
                    <p className="flex justify-between"><span className="text-gray-500">Sub total</span><span>{money(subTotal)}</span></p>
                    <p className="flex justify-between"><span className="text-gray-500">Tax</span><span>{money(shownTotal - subTotal)}</span></p>
                    <p className="flex justify-between border-t border-gray-200 pt-2 font-bold text-xl text-[#151C26]"><span>Grand total</span><span>{money(shownTotal)}</span></p>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-3 px-6 py-4 bg-gray-50 border-t border-gray-200">
                {readOnly && (
                  <button type="button" onClick={() => printInvoice(currentRow)} className={`${primaryBtn} h-[44px] px-6`}>Print</button>
                )}
                <button type="button" onClick={() => setShowModal(false)} className={plainBtn}>{readOnly ? 'Close' : 'Cancel'}</button>
                {!readOnly && <button type="submit" className={`${primaryBtn} h-[44px] px-8`}>{editId ? 'Update' : 'Save'}</button>}
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

export default SalesInvoice;