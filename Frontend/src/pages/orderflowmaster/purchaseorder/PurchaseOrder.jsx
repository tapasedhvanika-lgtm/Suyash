import React, { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import axios from 'axios';
import BASE_URL from '../../../config/Config';

const API = `${BASE_URL}/api/order-flow/tx/purchase-order`;
const api = async (path = '', method = 'GET', data, params) =>
  (await axios({ url: API + path, method, data, params, headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } })).data;
const msg = (e) => e.response?.data?.message || e.message;
const day = (d) => (d ? String(d).slice(0, 10) : '');

const NEXT = { Draft: ['Confirmed', 'Cancelled'], Confirmed: ['Cancelled'], Cancelled: [] };
const BADGE = { Draft: 'bg-yellow-100 text-yellow-700', Confirmed: 'bg-blue-100 text-blue-700', Cancelled: 'bg-red-100 text-red-700' };
const input = 'w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm bg-white focus:outline-none focus:border-[#0A5C60]';
const primary = 'bg-[#063C3F] text-white rounded-lg text-sm font-semibold px-5 py-2.5 hover:bg-[#0A5C60] disabled:opacity-50';
const plain = 'border border-gray-300 rounded-lg text-sm px-4 py-2 text-gray-600 hover:bg-gray-50 disabled:opacity-40';
const item = 'block w-full text-left px-3 py-2 text-sm rounded hover:bg-gray-100 disabled:opacity-40';
const font = { fontFamily: 'Roboto, Helvetica, Arial, sans-serif' };

const Field = ({ label, children }) => (
  <label className="block text-sm font-medium text-gray-700"><span className="block mb-1">{label}</span>{children}</label>
);

const Dialog = ({ title, wide, children }) => createPortal(
  <div className="fixed inset-0 z-[9999] bg-black/50 flex items-center justify-center p-4" style={font}>
    <div role="dialog" aria-modal="true" aria-label={title} className={`bg-white rounded-2xl shadow-2xl w-full ${wide ? 'max-w-3xl' : 'max-w-md'} max-h-full flex flex-col overflow-hidden`}>
      <h2 className="bg-[#063C3F] text-white text-xl font-bold px-8 py-5 shrink-0">{title}</h2>
      <div className="px-8 py-5 overflow-y-auto">{children}</div>
    </div>
  </div>,
  document.body
);

export default function PurchaseOrder() {
  const [query, setQuery] = useState({ search: '', status: '', page: 1 });
  const [list, setList] = useState({ data: [], total: 0, totalPages: 1 });
  const [options, setOptions] = useState({ requisitions: [], suppliers: [], taxes: [], units: {} });
  const [form, setForm] = useState(null);
  const [view, setView] = useState(null);
  const [menu, setMenu] = useState(null);
  const [statusBox, setStatusBox] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try { setList(await api('', 'GET', undefined, query)); } catch (e) { setError(msg(e)); }
  }, [query]);
  useEffect(() => { load(); }, [load]);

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

  const post = (row) => {
    if (window.confirm(`Post ${row.docNo}? It cannot be edited after posting.`)) send(() => api(`/${row._id}/status`, 'PATCH', { status: 'Confirmed' }));
  };

  const supplier = options.suppliers.find((s) => s._id === form?.supplierId);
  const total = (form?.items || []).reduce((t, r) => t + r.qty * r.rate * (1 + r.taxPercent / 100), 0);
  // Selecting a requisition copies its remaining materials
  const pickRequisition = (id) => {
    const found = options.requisitions.find((r) => r._id === id);
    set({ sourceId: id, items: (found?.items || []).map((i) => ({ ...i, rate: '', taxPercent: '' })) });
  };
  const alert = error && <p role="alert" className="mb-4 p-3 rounded-lg bg-red-50 text-red-800 text-sm">{error}</p>;

  return (
    <div className="p-6 bg-[#F8FFFC] min-h-screen" style={font}>
      <h1 className="text-2xl font-bold text-[#151C26]">Purchase Order</h1>
      <p className="text-sm text-gray-600 mt-1 mb-6">Order raw materials from a supplier against a requisition.</p>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6 flex flex-wrap gap-4">
        <input className={`${input} flex-1 min-w-[240px] max-w-xl`} placeholder="Search by PO no., PR no. or supplier..."
          value={query.search} onChange={(e) => setQuery({ ...query, search: e.target.value, page: 1 })} />
        <select className={`${input} !w-auto`} aria-label="Filter by status" value={query.status}
          onChange={(e) => setQuery({ ...query, status: e.target.value, page: 1 })}>
          <option value="">All Status</option>
          {Object.keys(NEXT).map((s) => <option key={s}>{s}</option>)}
        </select>
        <button className={`${primary} ml-auto`} onClick={() => open()}>+ Add Purchase Order</button>
      </div>

      {!form && !statusBox && alert}

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-[#063C3F] text-white">
            <tr>{['PO No', 'Date', 'Requisition', 'Supplier', 'Delivery Date', 'Total', 'Status', 'Actions'].map((h) => <th key={h} className="px-4 py-4">{h}</th>)}</tr>
          </thead>
          <tbody>
            {list.data.length === 0 && <tr><td colSpan={8} className="p-10 text-center text-gray-400">No records found</td></tr>}
            {list.data.map((r) => (
              <tr key={r._id} className="border-b border-gray-200 hover:bg-gray-50">
                <td className="px-4 py-4 font-bold">{r.docNo}</td>
                <td className="px-4">{day(r.date)}</td>
                <td className="px-4">{r.sourceNo}</td>
                <td className="px-4">{r.supplierName}</td>
                <td className="px-4">{day(r.deliveryDate)}</td>
                <td className="px-4">{(r.total || 0).toFixed(2)}</td>
                <td className="px-4"><span className={`px-3 py-1 rounded-full text-xs font-medium ${BADGE[r.status]}`}>{r.status}</span></td>
                <td className="px-4">
                  <button aria-label={`Actions for ${r.docNo}`} className="px-3 text-xl font-bold text-gray-600 rounded-md hover:bg-gray-100"
                    onClick={(e) => {
                      const box = e.currentTarget.getBoundingClientRect();
                      setMenu({ row: r, top: Math.min(box.bottom + 4, window.innerHeight - 220), left: box.right - 170 });
                    }}>⋮</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="flex justify-between items-center px-4 py-3 text-xs text-gray-500">
          <span>Total: {list.total} record(s)</span>
          <span className="space-x-3">
            <button className={plain} disabled={query.page <= 1} onClick={() => setQuery({ ...query, page: query.page - 1 })}>Previous</button>
            <button className={plain} disabled={query.page >= list.totalPages} onClick={() => setQuery({ ...query, page: query.page + 1 })}>Next</button>
          </span>
        </div>
      </div>

      {menu && createPortal(
        <>
          <div className="fixed inset-0 z-[1500]" onClick={() => setMenu(null)} onWheel={() => setMenu(null)} />
          <div className="fixed z-[1501] w-[170px] p-1.5 bg-white border border-gray-200 rounded-xl shadow-lg" style={{ top: menu.top, left: menu.left }}>
            <button className={item} onClick={() => pick(setView)}>View Details</button>
            <button className={item} disabled={menu.row.status !== 'Draft'} onClick={() => pick(open)}>Edit</button>
            <button className={item} disabled={menu.row.status !== 'Draft'} onClick={() => pick(post)}>Post</button>
            <button className={item} disabled={!NEXT[menu.row.status].length} onClick={() => pick((row) => setStatusBox({ row, status: '' }))}>Update Status</button>
            <button className={`${item} text-red-700`} disabled={menu.row.status === 'Confirmed'} onClick={() => pick(remove)}>Delete</button>
          </div>
        </>,
        document.body
      )}

      {view && (
        <Dialog title="Purchase Order Details" wide>
          {[['PO No', view.docNo], ['Date', day(view.date)], ['Requisition', view.sourceNo], ['Sales Order', view.salesOrderNo], ['Supplier', view.supplierName], ['Address', view.supplierAddress],
            ['Delivery Date', day(view.deliveryDate)], ['Grand Total', view.total.toFixed(2)], ['Status', view.status], ['Remarks', view.remarks]].map(([label, value]) => (
            <div key={label} className="flex justify-between gap-6 py-3 border-b border-gray-200 text-sm">
              <span className="text-gray-500">{label}</span><span className="font-semibold text-right break-words min-w-0">{value || '-'}</span>
            </div>
          ))}
          <h3 className="font-bold mt-5 mb-2">Materials</h3>
          {view.items.map((i, n) => (
            <div key={n} className="flex justify-between py-2 border-b border-gray-100 text-sm"><span>{i.itemName}</span><span>{i.qty} x {i.rate} + {i.taxPercent}% tax = {(i.qty * i.rate * (1 + i.taxPercent / 100)).toFixed(2)}</span></div>
          ))}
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
        <Dialog title={form.docNo ? `Edit ${form.docNo}` : 'New Purchase Order'} wide>
          <form onSubmit={save}>
            {alert}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Field label="Date *"><input type="date" required className={input} value={day(form.date)} onChange={(e) => set({ date: e.target.value })} /></Field>
              <Field label="Delivery date *"><input type="date" required min={day(form.date)} className={input} value={day(form.deliveryDate)} onChange={(e) => set({ deliveryDate: e.target.value })} /></Field>
              <Field label="Requisition *">
                <select required className={input} value={form.sourceId || ''} onChange={(e) => pickRequisition(e.target.value)}>
                  <option value="">Select</option>
                  {options.requisitions.map((r) => <option key={r._id} value={r._id}>{r.docNo} - {r.sourceNo}</option>)}
                </select>
              </Field>
              <Field label="Sales order"><input readOnly className={input} value={options.requisitions.find((r) => r._id === form.sourceId)?.sourceNo || form.salesOrderNo || ''} /></Field>
              <Field label="Supplier *">
                <select required className={input} value={form.supplierId || ''} onChange={(e) => set({ supplierId: e.target.value })}>
                  <option value="">Select</option>
                  {options.suppliers.map((x) => <option key={x._id} value={x._id}>{x.name}</option>)}
                </select>
              </Field>
              <Field label="Supplier address"><input readOnly className={input} value={supplier?.address || ''} /></Field>
            </div>

            <div className="flex gap-3 text-sm text-gray-500 mt-5 mb-1"><span className="flex-1">Raw material</span><span className="w-24">Quantity</span><span className="w-24">Rate</span><span className="w-12">Unit</span><span className="w-24">Tax %</span><span className="w-5" /></div>
            {form.items.map((r, n) => (
              <div key={n} className="flex gap-3 items-center mb-2">
                <span className="flex-1 text-sm">{r.itemName}</span>
                {[['qty', 'w-24', 0.001], ['rate', 'w-24', 0]].map(([key, width, min]) => (
                  <input key={key} type="number" required min={min} step="any" aria-label={key} className={`${input} !${width}`} value={r[key]} onChange={(e) => setItem(n, { [key]: e.target.value })} />
                ))}
                <span className="w-12 text-sm text-gray-500">{options.units?.[r.itemId] || '-'}</span>
                <select required aria-label="Tax %" className={`${input} !w-24`} value={r.taxPercent} onChange={(e) => setItem(n, { taxPercent: e.target.value })}>
                  <option value="">Select</option>
                  {[...new Set([...(options.taxes || []).map((t) => t.rate), ...(r.taxPercent === '' ? [] : [Number(r.taxPercent)])])].map((rate) => (
                    <option key={rate} value={rate}>{rate}%</option>
                  ))}
                </select>
                <button type="button" aria-label="Remove row" className="w-5" onClick={() => set({ items: form.items.filter((_, i) => i !== n) })}>×</button>
              </div>
            ))}
            <p className="text-right font-bold my-3">Grand total: {total.toFixed(2)}</p>
            <Field label="Remarks"><textarea className={input} value={form.remarks || ''} onChange={(e) => set({ remarks: e.target.value })} /></Field>

            <div className="flex justify-end gap-3 mt-5">
              <button type="button" className={plain} onClick={close}>Close</button>
              <button type="submit" value="Draft" disabled={busy} className={plain}>Save as draft</button>
              <button type="submit" value="Confirmed" disabled={busy} className={primary}>Post</button>
            </div>
          </form>
        </Dialog>
      )}
    </div>
  );
}