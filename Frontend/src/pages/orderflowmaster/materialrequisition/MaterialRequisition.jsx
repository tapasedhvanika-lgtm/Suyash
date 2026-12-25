import React, { useState, useEffect, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import axios from 'axios';
import BASE_URL from '../../../config/Config';

const API = `${BASE_URL}/api/order-flow/tx/material-requisition`;
const api = async (path = '', method = 'GET', data, params) =>
  (await axios({ url: API + path, method, data, params, headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } })).data;
const msg = (e) => e.response?.data?.message || e.message;
const day = (d) => (d ? String(d).slice(0, 10) : '');

// 'Partly Issued' stays as a key so that an old record with that status can still be updated
const NEXT = { Draft: ['Approved', 'Cancelled'], Approved: ['Issued', 'Cancelled'], 'Partly Issued': ['Issued', 'Cancelled'] };
const STATUSES = ['Draft', 'Approved', 'Issued', 'Cancelled'];
const BADGE = { Draft: 'bg-yellow-100 text-yellow-700', Approved: 'bg-blue-100 text-blue-700', 'Partly Issued': 'bg-orange-100 text-orange-700', Issued: 'bg-green-100 text-green-700', Cancelled: 'bg-red-100 text-red-700' };
const input = 'w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:border-[#0A5C60]';
const primary = 'bg-[#063C3F] text-white rounded-lg text-sm font-semibold px-5 py-2.5 hover:bg-[#0A5C60] disabled:opacity-50';
const plain = 'border border-gray-300 rounded-lg text-sm px-4 py-2 text-gray-600 hover:bg-gray-50 disabled:opacity-40';
const item = 'block w-full text-left px-3 py-2 text-sm rounded hover:bg-gray-100 disabled:opacity-40 disabled:hover:bg-transparent';
const font = { fontFamily: 'Roboto, Helvetica, Arial, sans-serif' };

const PAGE_SIZES = [5, 10, 25, 50];
// Table columns and their widths (total 100%)
const COLUMNS = [['Requisition No', '14%'], ['Date', '11%'], ['Sales Order', '12%'], ['Requested By', '24%'], ['Materials', '18%'], ['Status', '12%'], ['Actions', '9%']];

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

export default function MaterialRequisition() {
  const [query, setQuery] = useState({ search: '', status: '', page: 1, limit: 10 });
  const [searchText, setSearchText] = useState('');
  const [loading, setLoading] = useState(true);
  const latest = useRef(0);
  const [list, setList] = useState({ data: [], total: 0, totalPages: 1 });
  const [options, setOptions] = useState({ materials: [], salesOrders: [], boms: [], rawMaterials: [] });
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
      setForm(row ? { ...row } : { date: new Date().toLocaleDateString('en-CA'), items: [{ itemName: '', qty: '' }] });
    } catch (e) { setError(msg(e)); }
  };
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const setItem = (n, patch) => set({ items: form.items.map((r, i) => (i === n ? { ...r, ...patch } : r)) });
  const close = () => { setForm(null); setStatusBox(null); setError(''); };
  const available = (name) => options.materials.find((m) => m.itemName === name)?.available || 0;

  const bomFor = (productId) => (options.boms || []).find((b) => b.product === productId);
  const order = options.salesOrders.find((o) => o._id === form?.salesOrderId);
  const noBom = order ? (order.items || []).filter((i) => !bomFor(i.itemId)).map((i) => i.itemName) : [];
  const short = (form?.items || []).filter((r) => r.itemName && Number(r.qty) > available(r.itemName));

  // Raw materials needed = BOM quantity x ordered quantity, added up across products
  const chooseOrder = (salesOrderId) => {
    const selected = options.salesOrders.find((o) => o._id === salesOrderId);
    if (!selected) return set({ salesOrderId });
    const need = {};
    (selected.items || []).forEach((i) => (bomFor(i.itemId)?.components || []).forEach((c) => {
      const name = (options.rawMaterials || []).find((m) => m._id === c.rawMaterial)?.name;
      if (name) need[name] = (need[name] || 0) + c.quantity * i.qty;
    }));
    const items = Object.entries(need).map(([itemName, qty]) => ({ itemName, qty: Number(qty.toFixed(3)) }));
    set({ salesOrderId, items: items.length ? items : [{ itemName: '', qty: '' }] });
  };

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
  const alert = error && <p role="alert" className="mb-4 p-3 rounded-lg bg-red-50 text-red-800 text-sm">{error}</p>;

  return (
    <div className="p-6 bg-[#F8FFFC] min-h-screen" style={font}>
      <h1 className="text-2xl font-bold text-[#151C26]">Material Requisition</h1>
      <p className="text-sm text-gray-600 mt-1 mb-6">Request raw material from available stock.</p>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6 flex flex-wrap gap-4">
        <input className={`${input} flex-1 min-w-[240px] max-w-xl`} placeholder="Search by requisition no., requester, sales order or material..."
          value={searchText} onChange={(e) => setSearchText(e.target.value)} />
        <select className={`${input} !w-auto`} aria-label="Filter by status" value={query.status}
          onChange={(e) => setQuery({ ...query, status: e.target.value, page: 1 })}>
          <option value="">All Status</option>
          {STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <button className={`${primary} ml-auto`} onClick={() => open()}>+ Add Requisition</button>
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
                <td className="px-4">{r.salesOrderNo || '-'}</td>
                <td className="px-4 break-words">{r.requestedBy}</td>
                <td className="px-4 break-words">{r.items.map((i) => i.itemName).join(', ')}</td>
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
            <button className={item} disabled={!NEXT[menu.row.status]} onClick={() => pick((row) => setStatusBox({ row, status: '' }))}>Update Status</button>
            <button className={`${item} text-red-700`} disabled={!['Draft', 'Cancelled'].includes(menu.row.status)} onClick={() => pick(remove)}>Delete</button>
          </div>
        </>,
        document.body
      )}

      {view && (
        <Dialog title="Material Requisition Details" wide>
          {[['Requisition No', view.docNo], ['Date', day(view.date)], ['Sales Order', view.salesOrderNo], ['Requested By', view.requestedBy], ['Status', view.status], ['Remarks', view.remarks]].map(([label, value]) => (
            <div key={label} className="flex justify-between gap-6 py-3 border-b border-gray-200 text-sm">
              <span className="text-gray-500">{label}</span><span className="font-semibold text-right break-words min-w-0">{value || '-'}</span>
            </div>
          ))}
          <h3 className="font-bold mt-5 mb-2">Materials</h3>
          {view.items.map((i) => (
            <div key={i.itemName} className="flex justify-between py-2 border-b border-gray-100 text-sm"><span>{i.itemName}</span><span>{i.qty}</span></div>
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
        <Dialog title={form.docNo ? `Edit ${form.docNo}` : 'New Material Requisition'} wide>
          <form onSubmit={save}>
            {alert}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Field label="Date *"><input type="date" required className={input} value={day(form.date)} onChange={(e) => set({ date: e.target.value })} /></Field>
              <Field label="Requested by *"><input required className={input} value={form.requestedBy || ''} onChange={(e) => set({ requestedBy: e.target.value })} /></Field>
              <Field label="Sales order">
                <select className={input} value={form.salesOrderId || ''} onChange={(e) => chooseOrder(e.target.value)}>
                  <option value="">None</option>
                  {form.salesOrderId && !order && <option value={form.salesOrderId}>{form.salesOrderNo}</option>}
                  {options.salesOrders.map((o) => <option key={o._id} value={o._id}>{o.docNo}</option>)}
                </select>
              </Field>
            </div>

            {noBom.length > 0 && <p className="mt-2 text-sm text-amber-700">No active BOM for: {noBom.join(', ')}. Add its materials yourself.</p>}
            {short.length > 0 && <p className="mt-2 text-sm text-amber-700">Not enough stock: {short.map((r) => `${r.itemName} (need ${r.qty}, available ${available(r.itemName)})`).join(', ')}</p>}

            <div className="flex gap-3 text-sm text-gray-500 mt-5 mb-1"><span className="flex-1">Raw material</span><span className="w-24">Available</span><span className="w-28">Required qty</span><span className="w-5" /></div>
            {form.items.map((r, n) => (
              <div key={n} className="flex gap-3 items-center mb-2 text-sm">
                <select required aria-label="Raw material" className={`${input} flex-1`} value={r.itemName} onChange={(e) => setItem(n, { itemName: e.target.value })}>
                  <option value="">Select</option>
                  {r.itemName && !options.materials.some((m) => m.itemName === r.itemName) && <option value={r.itemName}>{r.itemName}</option>}
                  {options.materials.map((m) => (
                    <option key={m.itemName} value={m.itemName} disabled={form.items.some((x, i) => i !== n && x.itemName === m.itemName)}>{m.itemName}</option>
                  ))}
                </select>
                <span className="w-24">{r.itemName ? available(r.itemName) : '-'}</span>
                <input type="number" required min="0.001" step="any" aria-label="Required quantity" className={`${input} !w-28`} value={r.qty} onChange={(e) => setItem(n, { qty: e.target.value })} />
                <button type="button" aria-label="Remove row" className="w-5" onClick={() => set({ items: form.items.filter((_, i) => i !== n) })}>×</button>
              </div>
            ))}
            {!options.materials.length && <p className="text-sm text-red-700 mb-2">No stock found. Confirm a Raw Material Receipt first.</p>}
            <button type="button" className={`${plain} mb-4`} onClick={() => set({ items: [...form.items, { itemName: '', qty: '' }] })}>+ Add material</button>
            <Field label="Remarks"><textarea className={input} value={form.remarks || ''} onChange={(e) => set({ remarks: e.target.value })} /></Field>

            <div className="flex justify-end gap-3 mt-5">
              <button type="button" className={plain} onClick={close}>Close</button>
              <button type="submit" value="Draft" disabled={busy} className={plain}>Save as draft</button>
              <button type="submit" value="Approved" disabled={busy} className={primary}>Approve</button>
            </div>
          </form>
        </Dialog>
      )}
    </div>
  );
}import React, { useState, useEffect, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import axios from 'axios';
import BASE_URL from '../../../config/Config';

const API = `${BASE_URL}/api/order-flow/tx/material-requisition`;
const api = async (path = '', method = 'GET', data, params) =>
  (await axios({ url: API + path, method, data, params, headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } })).data;
const msg = (e) => e.response?.data?.message || e.message;
const day = (d) => (d ? String(d).slice(0, 10) : '');

// 'Partly Issued' stays as a key so that an old record with that status can still be updated
const NEXT = { Draft: ['Approved', 'Cancelled'], Approved: ['Issued', 'Cancelled'], 'Partly Issued': ['Issued', 'Cancelled'] };
const STATUSES = ['Draft', 'Approved', 'Issued', 'Cancelled'];
const BADGE = { Draft: 'bg-yellow-100 text-yellow-700', Approved: 'bg-blue-100 text-blue-700', 'Partly Issued': 'bg-orange-100 text-orange-700', Issued: 'bg-green-100 text-green-700', Cancelled: 'bg-red-100 text-red-700' };
const input = 'w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:border-[#0A5C60]';
const primary = 'bg-[#063C3F] text-white rounded-lg text-sm font-semibold px-5 py-2.5 hover:bg-[#0A5C60] disabled:opacity-50';
const plain = 'border border-gray-300 rounded-lg text-sm px-4 py-2 text-gray-600 hover:bg-gray-50 disabled:opacity-40';
const item = 'block w-full text-left px-3 py-2 text-sm rounded hover:bg-gray-100 disabled:opacity-40 disabled:hover:bg-transparent';
const font = { fontFamily: 'Roboto, Helvetica, Arial, sans-serif' };

const PAGE_SIZES = [5, 10, 25, 50];
// Table columns and their widths (total 100%)
const COLUMNS = [['Requisition No', '14%'], ['Date', '11%'], ['Sales Order', '12%'], ['Requested By', '24%'], ['Materials', '18%'], ['Status', '12%'], ['Actions', '9%']];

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

export default function MaterialRequisition() {
  const [query, setQuery] = useState({ search: '', status: '', page: 1, limit: 10 });
  const [searchText, setSearchText] = useState('');
  const [loading, setLoading] = useState(true);
  const latest = useRef(0);
  const [list, setList] = useState({ data: [], total: 0, totalPages: 1 });
  const [options, setOptions] = useState({ materials: [], salesOrders: [], boms: [], rawMaterials: [] });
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
      setForm(row ? { ...row } : { date: new Date().toLocaleDateString('en-CA'), items: [{ itemName: '', qty: '' }] });
    } catch (e) { setError(msg(e)); }
  };
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const setItem = (n, patch) => set({ items: form.items.map((r, i) => (i === n ? { ...r, ...patch } : r)) });
  const close = () => { setForm(null); setStatusBox(null); setError(''); };
  const available = (name) => options.materials.find((m) => m.itemName === name)?.available || 0;

  const bomFor = (productId) => (options.boms || []).find((b) => b.product === productId);
  const order = options.salesOrders.find((o) => o._id === form?.salesOrderId);
  const noBom = order ? (order.items || []).filter((i) => !bomFor(i.itemId)).map((i) => i.itemName) : [];
  const short = (form?.items || []).filter((r) => r.itemName && Number(r.qty) > available(r.itemName));

  // Raw materials needed = BOM quantity x ordered quantity, added up across products
  const chooseOrder = (salesOrderId) => {
    const selected = options.salesOrders.find((o) => o._id === salesOrderId);
    if (!selected) return set({ salesOrderId });
    const need = {};
    (selected.items || []).forEach((i) => (bomFor(i.itemId)?.components || []).forEach((c) => {
      const name = (options.rawMaterials || []).find((m) => m._id === c.rawMaterial)?.name;
      if (name) need[name] = (need[name] || 0) + c.quantity * i.qty;
    }));
    const items = Object.entries(need).map(([itemName, qty]) => ({ itemName, qty: Number(qty.toFixed(3)) }));
    set({ salesOrderId, items: items.length ? items : [{ itemName: '', qty: '' }] });
  };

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
  const alert = error && <p role="alert" className="mb-4 p-3 rounded-lg bg-red-50 text-red-800 text-sm">{error}</p>;

  return (
    <div className="p-6 bg-[#F8FFFC] min-h-screen" style={font}>
      <h1 className="text-2xl font-bold text-[#151C26]">Material Requisition</h1>
      <p className="text-sm text-gray-600 mt-1 mb-6">Request raw material from available stock.</p>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6 flex flex-wrap gap-4">
        <input className={`${input} flex-1 min-w-[240px] max-w-xl`} placeholder="Search by requisition no., requester, sales order or material..."
          value={searchText} onChange={(e) => setSearchText(e.target.value)} />
        <select className={`${input} !w-auto`} aria-label="Filter by status" value={query.status}
          onChange={(e) => setQuery({ ...query, status: e.target.value, page: 1 })}>
          <option value="">All Status</option>
          {STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <button className={`${primary} ml-auto`} onClick={() => open()}>+ Add Requisition</button>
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
                <td className="px-4">{r.salesOrderNo || '-'}</td>
                <td className="px-4 break-words">{r.requestedBy}</td>
                <td className="px-4 break-words">{r.items.map((i) => i.itemName).join(', ')}</td>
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
            <button className={item} disabled={!NEXT[menu.row.status]} onClick={() => pick((row) => setStatusBox({ row, status: '' }))}>Update Status</button>
            <button className={`${item} text-red-700`} disabled={!['Draft', 'Cancelled'].includes(menu.row.status)} onClick={() => pick(remove)}>Delete</button>
          </div>
        </>,
        document.body
      )}

      {view && (
        <Dialog title="Material Requisition Details" wide>
          {[['Requisition No', view.docNo], ['Date', day(view.date)], ['Sales Order', view.salesOrderNo], ['Requested By', view.requestedBy], ['Status', view.status], ['Remarks', view.remarks]].map(([label, value]) => (
            <div key={label} className="flex justify-between gap-6 py-3 border-b border-gray-200 text-sm">
              <span className="text-gray-500">{label}</span><span className="font-semibold text-right break-words min-w-0">{value || '-'}</span>
            </div>
          ))}
          <h3 className="font-bold mt-5 mb-2">Materials</h3>
          {view.items.map((i) => (
            <div key={i.itemName} className="flex justify-between py-2 border-b border-gray-100 text-sm"><span>{i.itemName}</span><span>{i.qty}</span></div>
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
        <Dialog title={form.docNo ? `Edit ${form.docNo}` : 'New Material Requisition'} wide>
          <form onSubmit={save}>
            {alert}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Field label="Date *"><input type="date" required className={input} value={day(form.date)} onChange={(e) => set({ date: e.target.value })} /></Field>
              <Field label="Requested by *"><input required className={input} value={form.requestedBy || ''} onChange={(e) => set({ requestedBy: e.target.value })} /></Field>
              <Field label="Sales order">
                <select className={input} value={form.salesOrderId || ''} onChange={(e) => chooseOrder(e.target.value)}>
                  <option value="">None</option>
                  {form.salesOrderId && !order && <option value={form.salesOrderId}>{form.salesOrderNo}</option>}
                  {options.salesOrders.map((o) => <option key={o._id} value={o._id}>{o.docNo}</option>)}
                </select>
              </Field>
            </div>

            {noBom.length > 0 && <p className="mt-2 text-sm text-amber-700">No active BOM for: {noBom.join(', ')}. Add its materials yourself.</p>}
            {short.length > 0 && <p className="mt-2 text-sm text-amber-700">Not enough stock: {short.map((r) => `${r.itemName} (need ${r.qty}, available ${available(r.itemName)})`).join(', ')}</p>}

            <div className="flex gap-3 text-sm text-gray-500 mt-5 mb-1"><span className="flex-1">Raw material</span><span className="w-24">Available</span><span className="w-28">Required qty</span><span className="w-5" /></div>
            {form.items.map((r, n) => (
              <div key={n} className="flex gap-3 items-center mb-2 text-sm">
                <select required aria-label="Raw material" className={`${input} flex-1`} value={r.itemName} onChange={(e) => setItem(n, { itemName: e.target.value })}>
                  <option value="">Select</option>
                  {r.itemName && !options.materials.some((m) => m.itemName === r.itemName) && <option value={r.itemName}>{r.itemName}</option>}
                  {options.materials.map((m) => (
                    <option key={m.itemName} value={m.itemName} disabled={form.items.some((x, i) => i !== n && x.itemName === m.itemName)}>{m.itemName}</option>
                  ))}
                </select>
                <span className="w-24">{r.itemName ? available(r.itemName) : '-'}</span>
                <input type="number" required min="0.001" step="any" aria-label="Required quantity" className={`${input} !w-28`} value={r.qty} onChange={(e) => setItem(n, { qty: e.target.value })} />
                <button type="button" aria-label="Remove row" className="w-5" onClick={() => set({ items: form.items.filter((_, i) => i !== n) })}>×</button>
              </div>
            ))}
            {!options.materials.length && <p className="text-sm text-red-700 mb-2">No stock found. Confirm a Raw Material Receipt first.</p>}
            <button type="button" className={`${plain} mb-4`} onClick={() => set({ items: [...form.items, { itemName: '', qty: '' }] })}>+ Add material</button>
            <Field label="Remarks"><textarea className={input} value={form.remarks || ''} onChange={(e) => set({ remarks: e.target.value })} /></Field>

            <div className="flex justify-end gap-3 mt-5">
              <button type="button" className={plain} onClick={close}>Close</button>
              <button type="submit" value="Draft" disabled={busy} className={plain}>Save as draft</button>
              <button type="submit" value="Approved" disabled={busy} className={primary}>Approve</button>
            </div>
          </form>
        </Dialog>
      )}
    </div>
  );
}







// import React, { useState, useEffect, useCallback, useRef } from 'react';
// import { createPortal } from 'react-dom';
// import axios from 'axios';
// import BASE_URL from '../../../config/Config';

// const API = `${BASE_URL}/api/order-flow/tx/material-requisition`;
// const api = async (path = '', method = 'GET', data, params) =>
//   (await axios({ url: API + path, method, data, params, headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } })).data;
// const msg = (e) => e.response?.data?.message || e.message;
// const day = (d) => (d ? String(d).slice(0, 10) : '');

// const NEXT = { Draft: ['Approved', 'Cancelled'], Approved: ['Partly Issued', 'Issued', 'Cancelled'], 'Partly Issued': ['Issued', 'Cancelled'] };
// const STATUSES = ['Draft', 'Approved', 'Partly Issued', 'Issued', 'Cancelled'];
// const BADGE = { Draft: 'bg-yellow-100 text-yellow-700', Approved: 'bg-blue-100 text-blue-700', 'Partly Issued': 'bg-orange-100 text-orange-700', Issued: 'bg-green-100 text-green-700', Cancelled: 'bg-red-100 text-red-700' };
// const input = 'w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:border-[#0A5C60]';
// const primary = 'bg-[#063C3F] text-white rounded-lg text-sm font-semibold px-5 py-2.5 hover:bg-[#0A5C60] disabled:opacity-50';
// const plain = 'border border-gray-300 rounded-lg text-sm px-4 py-2 text-gray-600 hover:bg-gray-50 disabled:opacity-40';
// const item = 'block w-full text-left px-3 py-2 text-sm rounded hover:bg-gray-100 disabled:opacity-40 disabled:hover:bg-transparent';
// const font = { fontFamily: 'Roboto, Helvetica, Arial, sans-serif' };

// const PAGE_SIZES = [5, 10, 25, 50];
// // Table columns and their widths (total 100%)
// const COLUMNS = [['Requisition No', '14%'], ['Date', '11%'], ['Sales Order', '12%'], ['Requested By', '24%'], ['Materials', '18%'], ['Status', '12%'], ['Actions', '9%']];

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

// export default function MaterialRequisition() {
//   const [query, setQuery] = useState({ search: '', status: '', page: 1, limit: 10 });
//   const [searchText, setSearchText] = useState('');
//   const [loading, setLoading] = useState(true);
//   const latest = useRef(0);
//   const [list, setList] = useState({ data: [], total: 0, totalPages: 1 });
//   const [options, setOptions] = useState({ materials: [], salesOrders: [], boms: [], rawMaterials: [] });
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
//       setForm(row ? { ...row } : { date: new Date().toLocaleDateString('en-CA'), items: [{ itemName: '', qty: '' }] });
//     } catch (e) { setError(msg(e)); }
//   };
//   const set = (patch) => setForm((f) => ({ ...f, ...patch }));
//   const setItem = (n, patch) => set({ items: form.items.map((r, i) => (i === n ? { ...r, ...patch } : r)) });
//   const close = () => { setForm(null); setStatusBox(null); setError(''); };
//   const available = (name) => options.materials.find((m) => m.itemName === name)?.available || 0;

//   const bomFor = (productId) => (options.boms || []).find((b) => b.product === productId);
//   const order = options.salesOrders.find((o) => o._id === form?.salesOrderId);
//   const noBom = order ? (order.items || []).filter((i) => !bomFor(i.itemId)).map((i) => i.itemName) : [];
//   const short = (form?.items || []).filter((r) => r.itemName && Number(r.qty) > available(r.itemName));

//   // Raw materials needed = BOM quantity x ordered quantity, added up across products
//   const chooseOrder = (salesOrderId) => {
//     const selected = options.salesOrders.find((o) => o._id === salesOrderId);
//     if (!selected) return set({ salesOrderId });
//     const need = {};
//     (selected.items || []).forEach((i) => (bomFor(i.itemId)?.components || []).forEach((c) => {
//       const name = (options.rawMaterials || []).find((m) => m._id === c.rawMaterial)?.name;
//       if (name) need[name] = (need[name] || 0) + c.quantity * i.qty;
//     }));
//     const items = Object.entries(need).map(([itemName, qty]) => ({ itemName, qty: Number(qty.toFixed(3)) }));
//     set({ salesOrderId, items: items.length ? items : [{ itemName: '', qty: '' }] });
//   };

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
//   const alert = error && <p role="alert" className="mb-4 p-3 rounded-lg bg-red-50 text-red-800 text-sm">{error}</p>;

//   return (
//     <div className="p-6 bg-[#F8FFFC] min-h-screen" style={font}>
//       <h1 className="text-2xl font-bold text-[#151C26]">Material Requisition</h1>
//       <p className="text-sm text-gray-600 mt-1 mb-6">Request raw material from available stock.</p>

//       <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6 flex flex-wrap gap-4">
//         <input className={`${input} flex-1 min-w-[240px] max-w-xl`} placeholder="Search by requisition no., requester, sales order or material..."
//           value={searchText} onChange={(e) => setSearchText(e.target.value)} />
//         <select className={`${input} !w-auto`} aria-label="Filter by status" value={query.status}
//           onChange={(e) => setQuery({ ...query, status: e.target.value, page: 1 })}>
//           <option value="">All Status</option>
//           {STATUSES.map((s) => <option key={s}>{s}</option>)}
//         </select>
//         <button className={`${primary} ml-auto`} onClick={() => open()}>+ Add Requisition</button>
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
//                 <td className="px-4">{r.salesOrderNo || '-'}</td>
//                 <td className="px-4 break-words">{r.requestedBy}</td>
//                 <td className="px-4 break-words">{r.items.map((i) => i.itemName).join(', ')}</td>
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
//             <button className={item} disabled={!NEXT[menu.row.status]} onClick={() => pick((row) => setStatusBox({ row, status: '' }))}>Update Status</button>
//             <button className={`${item} text-red-700`} disabled={!['Draft', 'Cancelled'].includes(menu.row.status)} onClick={() => pick(remove)}>Delete</button>
//           </div>
//         </>,
//         document.body
//       )}

//       {view && (
//         <Dialog title="Material Requisition Details" wide>
//           {[['Requisition No', view.docNo], ['Date', day(view.date)], ['Sales Order', view.salesOrderNo], ['Requested By', view.requestedBy], ['Status', view.status], ['Remarks', view.remarks]].map(([label, value]) => (
//             <div key={label} className="flex justify-between gap-6 py-3 border-b border-gray-200 text-sm">
//               <span className="text-gray-500">{label}</span><span className="font-semibold text-right break-words min-w-0">{value || '-'}</span>
//             </div>
//           ))}
//           <h3 className="font-bold mt-5 mb-2">Materials</h3>
//           {view.items.map((i) => (
//             <div key={i.itemName} className="flex justify-between py-2 border-b border-gray-100 text-sm"><span>{i.itemName}</span><span>{i.qty}</span></div>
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
//         <Dialog title={form.docNo ? `Edit ${form.docNo}` : 'New Material Requisition'} wide>
//           <form onSubmit={save}>
//             {alert}
//             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
//               <Field label="Date *"><input type="date" required className={input} value={day(form.date)} onChange={(e) => set({ date: e.target.value })} /></Field>
//               <Field label="Requested by *"><input required className={input} value={form.requestedBy || ''} onChange={(e) => set({ requestedBy: e.target.value })} /></Field>
//               <Field label="Sales order">
//                 <select className={input} value={form.salesOrderId || ''} onChange={(e) => chooseOrder(e.target.value)}>
//                   <option value="">None</option>
//                   {form.salesOrderId && !order && <option value={form.salesOrderId}>{form.salesOrderNo}</option>}
//                   {options.salesOrders.map((o) => <option key={o._id} value={o._id}>{o.docNo}</option>)}
//                 </select>
//               </Field>
//             </div>

//             {noBom.length > 0 && <p className="mt-2 text-sm text-amber-700">No active BOM for: {noBom.join(', ')}. Add its materials yourself.</p>}
//             {short.length > 0 && <p className="mt-2 text-sm text-amber-700">Not enough stock: {short.map((r) => `${r.itemName} (need ${r.qty}, available ${available(r.itemName)})`).join(', ')}</p>}

//             <div className="flex gap-3 text-sm text-gray-500 mt-5 mb-1"><span className="flex-1">Raw material</span><span className="w-24">Available</span><span className="w-28">Required qty</span><span className="w-5" /></div>
//             {form.items.map((r, n) => (
//               <div key={n} className="flex gap-3 items-center mb-2 text-sm">
//                 <select required aria-label="Raw material" className={`${input} flex-1`} value={r.itemName} onChange={(e) => setItem(n, { itemName: e.target.value })}>
//                   <option value="">Select</option>
//                   {r.itemName && !options.materials.some((m) => m.itemName === r.itemName) && <option value={r.itemName}>{r.itemName}</option>}
//                   {options.materials.map((m) => (
//                     <option key={m.itemName} value={m.itemName} disabled={form.items.some((x, i) => i !== n && x.itemName === m.itemName)}>{m.itemName}</option>
//                   ))}
//                 </select>
//                 <span className="w-24">{r.itemName ? available(r.itemName) : '-'}</span>
//                 <input type="number" required min="0.001" step="any" aria-label="Required quantity" className={`${input} !w-28`} value={r.qty} onChange={(e) => setItem(n, { qty: e.target.value })} />
//                 <button type="button" aria-label="Remove row" className="w-5" onClick={() => set({ items: form.items.filter((_, i) => i !== n) })}>×</button>
//               </div>
//             ))}
//             {!options.materials.length && <p className="text-sm text-red-700 mb-2">No stock found. Confirm a Raw Material Receipt first.</p>}
//             <button type="button" className={`${plain} mb-4`} onClick={() => set({ items: [...form.items, { itemName: '', qty: '' }] })}>+ Add material</button>
//             <Field label="Remarks"><textarea className={input} value={form.remarks || ''} onChange={(e) => set({ remarks: e.target.value })} /></Field>

//             <div className="flex justify-end gap-3 mt-5">
//               <button type="button" className={plain} onClick={close}>Close</button>
//               <button type="submit" value="Draft" disabled={busy} className={plain}>Save as draft</button>
//               <button type="submit" value="Approved" disabled={busy} className={primary}>Approve</button>
//             </div>
//           </form>
//         </Dialog>
//       )}
//     </div>
//   );
// }