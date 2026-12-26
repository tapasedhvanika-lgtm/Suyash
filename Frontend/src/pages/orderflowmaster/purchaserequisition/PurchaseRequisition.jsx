import React, { useState, useEffect, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import axios from 'axios';
import BASE_URL from '../../../config/Config';

const API = `${BASE_URL}/api/order-flow/tx/purchase-requisition`;
const api = async (path = '', method = 'GET', data, params) =>
  (await axios({ url: API + path, method, data, params, headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } })).data;
const msg = (e) => e.response?.data?.message || e.message;
const day = (d) => (d ? String(d).slice(0, 10) : '');

const ROW = { itemId: '', qty: 1 };
const NEXT = { Draft: ['Confirmed', 'Cancelled'], Confirmed: ['Cancelled'], Cancelled: [] };
const BADGE = { Draft: 'bg-yellow-100 text-yellow-700', Confirmed: 'bg-blue-100 text-blue-700', Cancelled: 'bg-red-100 text-red-700' };
const input = 'w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:border-[#0A5C60]';
const primary = 'bg-[#063C3F] text-white rounded-lg text-sm font-semibold px-5 py-2.5 hover:bg-[#0A5C60] disabled:opacity-50';
const plain = 'border border-gray-300 rounded-lg text-sm px-4 py-2 text-gray-600 hover:bg-gray-50 disabled:opacity-40';
const item = 'block w-full text-left px-3 py-2 text-sm rounded hover:bg-gray-100 disabled:opacity-40 disabled:hover:bg-transparent';
const font = { fontFamily: 'Roboto, Helvetica, Arial, sans-serif' };

const PAGE_SIZES = [5, 10, 25, 50];
// Table columns and their widths (total 100%)
const COLUMNS = [['PR No', '11%'], ['Date', '12%'], ['Sales Order', '13%'], ['Customer', '26%'], ['Required Date', '14%'], ['Status', '14%'], ['Actions', '10%']];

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

const ROOT = `${BASE_URL}/api/order-flow`;
const auth = () => ({ headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } });
const saveMsg = (e) => e.response?.data?.message?.replace(/^.*?[Vv]alidation failed: /, '') || e.message;
const EMPTY = { code: '', name: '', category: '', uom: '', description: '', status: 'Active', stockTracking: true };

// Creates a raw material from inside another form.
// known = materials already in the list, reload = fetches the fresh list,
// onCreated(materials, newId) = puts the new material into the form
function NewMaterial({ known, reload, onCreated }) {
  const [data, setData] = useState(null);
  const [units, setUnits] = useState([]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const open = async () => {
    setData({ ...EMPTY });
    setError('');
    try {
      const res = await axios.get(`${ROOT}/uom`, { ...auth(), params: { limit: 500, status: 'Active' } });
      setUnits([...new Set(res.data.data.map((u) => u.name).filter(Boolean))]);
    } catch (e) { setError(saveMsg(e)); }
  };

  const change = (key, value) => setData((d) => ({ ...d, [key]: value }));

  const save = async () => {
    if (saving) return;
    const clean = { ...data, code: data.code.trim(), name: data.name.trim(), category: data.category.trim(), description: data.description.trim() };
    if (!/^[A-Z]{2,5}-\d{3,}$/.test(clean.code)) return setError('Code must look like RM-001');
    if (clean.name.length < 2) return setError('Name needs at least 2 characters');
    if (clean.category.length < 2) return setError('Category needs at least 2 characters');
    if (!clean.uom) return setError('Select a unit');

    setSaving(true);
    setError('');
    try {
      await axios.post(`${ROOT}/raw-material`, clean, auth());
    } catch (e) {
      setError(saveMsg(e));
      setSaving(false);
      return;
    }

    try {
      const materials = await reload();
      const added = materials.find((m) => m.name === clean.name && !known.some((k) => k._id === m._id));
      // An inactive material cannot be requested, so it is not selected
      const inactive = clean.status === 'Inactive';
      onCreated(materials, inactive ? undefined : added?._id);
      if (inactive) {
        setData({ ...EMPTY });
        setError('Material saved as Inactive, so it was not added to the requisition.');
      } else if (added) setData(null);
      else setError('Material saved. Please select it from the list.');
    } catch (e) {
      setError('Material saved, but the list did not reload. Close the form and open it again.');
    }
    setSaving(false);
  };

  if (!data) return <button type="button" className={plain} onClick={open}>+ New raw material</button>;

  // This sits inside the requisition form, so Enter must not submit that form
  const onKeyDown = (e) => {
    if (e.key === 'Enter' && !['BUTTON', 'TEXTAREA'].includes(e.target.tagName)) {
      e.preventDefault();
      save();
    }
  };

  return (
    <div className="w-full border border-gray-200 rounded-xl bg-[#F8FFFC] p-4" onKeyDown={onKeyDown}>
      <h3 className="text-sm font-bold text-[#063C3F] mb-3">New raw material</h3>
      {error && <p role="alert" className="mb-3 p-2 rounded-lg bg-red-50 text-red-800 text-sm">{error}</p>}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <input autoFocus aria-label="Code" placeholder="Code, e.g. RM-001" maxLength={12} className={input}
          value={data.code} onChange={(e) => change('code', e.target.value.toUpperCase())} />
        <input aria-label="Name" placeholder="Name, e.g. MS Rod" maxLength={100} className={input}
          value={data.name} onChange={(e) => change('name', e.target.value)} />
        <input aria-label="Category" placeholder="Category, e.g. Steel" maxLength={50} className={input}
          value={data.category} onChange={(e) => change('category', e.target.value)} />
        <select aria-label="Unit" className={input} value={data.uom} onChange={(e) => change('uom', e.target.value)}>
          <option value="">Select unit</option>
          {units.map((u) => <option key={u}>{u}</option>)}
        </select>
        <textarea aria-label="Description" placeholder="Description (optional)" rows="2" maxLength={250} className={`${input} sm:col-span-2`}
          value={data.description} onChange={(e) => change('description', e.target.value)} />
        <select aria-label="Status" className={input} value={data.status} onChange={(e) => change('status', e.target.value)}>
          <option>Active</option>
          <option>Inactive</option>
        </select>
        <label className="flex items-center gap-3 text-sm font-medium text-gray-700">
          <input type="checkbox" className="w-[18px] h-[18px] cursor-pointer accent-[#0A5C60]"
            checked={data.stockTracking} onChange={(e) => change('stockTracking', e.target.checked)} />
          Track stock for this material
        </label>
      </div>
      <div className="flex justify-end gap-3 mt-3">
        <button type="button" className={plain} disabled={saving} onClick={() => setData(null)}>Cancel</button>
        <button type="button" className={primary} disabled={saving} onClick={save}>{saving ? 'Saving...' : 'Save material'}</button>
      </div>
    </div>
  );
}

export default function PurchaseRequisition() {
  const [query, setQuery] = useState({ search: '', status: '', page: 1, limit: PAGE_SIZES[0] });
  const [searchText, setSearchText] = useState('');
  const [loading, setLoading] = useState(true);
  const latest = useRef(0);
  const [list, setList] = useState({ data: [], total: 0, totalPages: 1 });
  const [options, setOptions] = useState({ orders: [], materials: [], boms: [] });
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
      setForm(row ? { ...row } : { date: new Date().toLocaleDateString('en-CA'), items: [{ ...ROW }] });
    } catch (e) { setError(msg(e)); }
  };
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const setItem = (n, patch) => set({ items: form.items.map((r, i) => (i === n ? { ...r, ...patch } : r)) });
  // Selects the new material in the first empty row, or adds a row for it
  const addMaterial = (materials, id) => {
    setOptions((o) => ({ ...o, materials }));
    if (!id) return;
    setForm((f) => {
      if (!f) return f;
      const n = f.items.findIndex((r) => !r.itemId);
      const items = n < 0
        ? [...f.items, { ...ROW, itemId: id }]
        : f.items.map((r, i) => (i === n ? { ...r, itemId: id } : r));
      return { ...f, items };
    });
  };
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
  const cannotEdit = (row) => row.status === 'Cancelled' || (row.status === 'Confirmed' && row.locked);

  const order = options.orders.find((o) => o._id === form?.sourceId);
  const material = (id) => options.materials.find((m) => m._id === id);
  const bomFor = (productId) => (options.boms || []).find((b) => b.product === productId);
  const noBom = order ? order.items.filter((i) => !bomFor(i.itemId)).map((i) => i.itemName) : [];

  // Raw materials needed = ordered quantity x BOM quantity / pieces the BOM makes
  const chooseOrder = (sourceId) => {
    const selected = options.orders.find((o) => o._id === sourceId);
    const need = {};
    (selected?.items || []).forEach((i) => {
      const bom = bomFor(i.itemId);
      (bom?.components || []).forEach((c) => {
        const m = material(c.rawMaterial);
        if (m && m.status !== 'Inactive') {
          need[c.rawMaterial] = (need[c.rawMaterial] || 0) + (c.quantity * i.qty) / (bom.baseQuantity || 1);
        }
      });
    });
    const items = Object.entries(need).map(([itemId, qty]) => ({ itemId, qty: Number(qty.toFixed(3)) }));
    set({ sourceId, items: items.length ? items : [{ ...ROW }] });
  };
  const skipped = order ? [...new Set(order.items.flatMap((i) => bomFor(i.itemId)?.components || [])
    .map((c) => material(c.rawMaterial))
    .filter((m) => m?.status === 'Inactive').map((m) => m.name))] : [];
  const unitMismatch = order ? [...new Set(order.items.flatMap((i) => bomFor(i.itemId)?.components || [])
    .filter((c) => material(c.rawMaterial) && material(c.rawMaterial).uom !== c.uom)
    .map((c) => material(c.rawMaterial).name))] : [];
  const alert = error && <p role="alert" className="mb-4 p-3 rounded-lg bg-red-50 text-red-800 text-sm">{error}</p>;

  return (
    <div className="p-6 bg-[#F8FFFC] min-h-screen" style={font}>
      <h1 className="text-2xl font-bold text-[#151C26]">Purchase Requisition</h1>
      <p className="text-sm text-gray-600 mt-1 mb-6">Request raw materials against a sales order.</p>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6 flex flex-wrap gap-4">
        <input className={`${input} flex-1 min-w-[240px] max-w-xl`} placeholder="Search by PR no., SO no. or customer..."
          value={searchText} onChange={(e) => setSearchText(e.target.value)} />
        <select className={`${input} !w-auto`} aria-label="Filter by status" value={query.status}
          onChange={(e) => setQuery({ ...query, status: e.target.value, page: 1 })}>
          <option value="">All Status</option>
          {Object.keys(NEXT).map((s) => <option key={s}>{s}</option>)}
        </select>
        <button className={`${primary} ml-auto`} onClick={() => open()}>+ Add Requisition</button>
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
                <td className="px-4">{r.sourceNo}</td>
                <td className="px-4 break-words">{r.customerName}</td>
                <td className="px-4">{day(r.requiredDate)}</td>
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
            <button className={item} disabled={cannotEdit(menu.row)}
              title={menu.row.status === 'Confirmed' && menu.row.locked ? 'A purchase order exists for this requisition' : undefined}
              onClick={() => pick(open)}>Edit</button>
            <button className={item} disabled={!NEXT[menu.row.status].length} onClick={() => pick((row) => setStatusBox({ row, status: '' }))}>Update Status</button>
            <button className={`${item} text-red-700`} disabled={menu.row.status === 'Confirmed'} onClick={() => pick(remove)}>Delete</button>
          </div>
        </>,
        document.body
      )}

      {view && (
        <Dialog title="Purchase Requisition Details" wide>
          {[['PR No', view.docNo], ['Date', day(view.date)], ['Sales Order', view.sourceNo], ['Customer', view.customerName],
            ['Required Date', day(view.requiredDate)], ['Status', view.status], ['Remarks', view.remarks]].map(([label, value]) => (
            <div key={label} className="flex justify-between gap-6 py-3 border-b border-gray-200 text-sm">
              <span className="text-gray-500">{label}</span><span className="font-semibold text-right break-words min-w-0">{value || '-'}</span>
            </div>
          ))}
          <h3 className="font-bold mt-5 mb-2">Materials</h3>
          {view.items.map((i, n) => (
            <div key={n} className="flex justify-between py-2 border-b border-gray-100 text-sm"><span>{i.itemName}</span><span>{i.qty}</span></div>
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
        <Dialog title={form.docNo ? `Edit ${form.docNo}` : 'New Purchase Requisition'} wide>
          <form onSubmit={save}>
            {alert}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Field label="Date *"><input type="date" required className={input} value={day(form.date)} onChange={(e) => set({ date: e.target.value })} /></Field>
              <Field label="Required date *"><input type="date" required min={day(form.date)} className={input} value={day(form.requiredDate)} onChange={(e) => set({ requiredDate: e.target.value })} /></Field>
              <Field label="Sales order *">
                <select required className={input} value={form.sourceId || ''} onChange={(e) => chooseOrder(e.target.value)}>
                  <option value="">Select</option>
                  {options.orders.map((o) => <option key={o._id} value={o._id}>{o.docNo} - {o.partyName}</option>)}
                </select>
              </Field>
              <Field label="Customer"><input readOnly className={input} value={order?.partyName || ''} /></Field>
            </div>
            {order && <p className="mt-3 text-sm text-gray-600">Ordered products: {order.items.map((i) => `${i.itemName} (${i.qty})`).join(', ')}</p>}

            {noBom.length > 0 && <p className="mt-2 text-sm text-amber-700">No active BOM for: {noBom.join(', ')}. Add its materials yourself.</p>}
            {skipped.length > 0 && <p className="mt-2 text-sm text-amber-700">Inactive materials left out: {skipped.join(', ')}</p>}
            {unitMismatch.length > 0 && <p className="mt-2 text-sm text-amber-700">BOM unit differs from material unit, check quantity: {unitMismatch.join(', ')}</p>}

            <div className="flex gap-3 text-sm text-gray-500 mt-5 mb-1"><span className="flex-1">Raw material</span><span className="w-32">Quantity</span><span className="w-16">Unit</span><span className="w-5" /></div>
            {form.items.map((r, n) => (
              <div key={n} className="flex gap-3 items-center mb-2">
                <select required aria-label="Raw material" className={`${input} flex-1`} value={r.itemId} onChange={(e) => setItem(n, { itemId: e.target.value })}>
                  <option value="">Select</option>
                  {options.materials.filter((m) => m.status !== 'Inactive' || m._id === r.itemId).map((m) => <option key={m._id} value={m._id}>{m.name}</option>)}
                </select>
                <input type="number" required min="0.001" step="any" aria-label="Quantity" className={`${input} !w-32`} value={r.qty} onChange={(e) => setItem(n, { qty: e.target.value })} />
                <span className="w-16 text-sm text-gray-500">{material(r.itemId)?.uom || '-'}</span>
                <button type="button" aria-label="Remove row" className="w-5" onClick={() => set({ items: form.items.filter((_, i) => i !== n) })}>×</button>
              </div>
            ))}
            <div className="flex flex-wrap items-start gap-3 mb-4">
              <button type="button" className={plain} onClick={() => set({ items: [...form.items, { ...ROW }] })}>+ Add material</button>
              <NewMaterial known={options.materials} reload={async () => (await api('/lookups')).materials} onCreated={addMaterial} />
            </div>
            <Field label="Remarks"><textarea className={input} value={form.remarks || ''} onChange={(e) => set({ remarks: e.target.value })} /></Field>

            <div className="flex justify-end gap-3 mt-5">
              <button type="button" className={plain} onClick={close}>Close</button>
              {form.status !== 'Confirmed' && <>
                <button type="submit" value="Draft" disabled={busy} className={plain}>Save as draft</button>
                <button type="submit" value="Confirmed" disabled={busy} className={primary}>Confirm</button>
              </>}
              {form.status === 'Confirmed' && <button type="submit" value="Confirmed" disabled={busy} className={primary}>Save changes</button>}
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

// const API = `${BASE_URL}/api/order-flow/tx/purchase-requisition`;
// const api = async (path = '', method = 'GET', data, params) =>
//   (await axios({ url: API + path, method, data, params, headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } })).data;
// const msg = (e) => e.response?.data?.message || e.message;
// const day = (d) => (d ? String(d).slice(0, 10) : '');

// const ROW = { itemId: '', qty: 1 };
// const NEXT = { Draft: ['Confirmed', 'Cancelled'], Confirmed: ['Cancelled'], Cancelled: [] };
// const BADGE = { Draft: 'bg-yellow-100 text-yellow-700', Confirmed: 'bg-blue-100 text-blue-700', Cancelled: 'bg-red-100 text-red-700' };
// const input = 'w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:border-[#0A5C60]';
// const primary = 'bg-[#063C3F] text-white rounded-lg text-sm font-semibold px-5 py-2.5 hover:bg-[#0A5C60] disabled:opacity-50';
// const plain = 'border border-gray-300 rounded-lg text-sm px-4 py-2 text-gray-600 hover:bg-gray-50 disabled:opacity-40';
// const item = 'block w-full text-left px-3 py-2 text-sm rounded hover:bg-gray-100 disabled:opacity-40 disabled:hover:bg-transparent';
// const font = { fontFamily: 'Roboto, Helvetica, Arial, sans-serif' };

// const PAGE_SIZES = [5, 10, 25, 50];
// // Table columns and their widths (total 100%)
// const COLUMNS = [['PR No', '11%'], ['Date', '12%'], ['Sales Order', '13%'], ['Customer', '26%'], ['Required Date', '14%'], ['Status', '14%'], ['Actions', '10%']];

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

// const ROOT = `${BASE_URL}/api/order-flow`;
// const auth = () => ({ headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } });
// const saveMsg = (e) => e.response?.data?.message?.replace(/^.*?[Vv]alidation failed: /, '') || e.message;
// const EMPTY = { code: '', name: '', category: '', uom: '', description: '', status: 'Active', stockTracking: true };

// // Creates a raw material from inside another form.
// // known = materials already in the list, reload = fetches the fresh list,
// // onCreated(materials, newId) = puts the new material into the form
// function NewMaterial({ known, reload, onCreated }) {
//   const [data, setData] = useState(null);
//   const [units, setUnits] = useState([]);
//   const [error, setError] = useState('');
//   const [saving, setSaving] = useState(false);

//   const open = async () => {
//     setData({ ...EMPTY });
//     setError('');
//     try {
//       const res = await axios.get(`${ROOT}/uom`, { ...auth(), params: { limit: 500, status: 'Active' } });
//       setUnits([...new Set(res.data.data.map((u) => u.name).filter(Boolean))]);
//     } catch (e) { setError(saveMsg(e)); }
//   };

//   const change = (key, value) => setData((d) => ({ ...d, [key]: value }));

//   const save = async () => {
//     if (saving) return;
//     const clean = { ...data, code: data.code.trim(), name: data.name.trim(), category: data.category.trim(), description: data.description.trim() };
//     if (!/^[A-Z]{2,5}-\d{3,}$/.test(clean.code)) return setError('Code must look like RM-001');
//     if (clean.name.length < 2) return setError('Name needs at least 2 characters');
//     if (clean.category.length < 2) return setError('Category needs at least 2 characters');
//     if (!clean.uom) return setError('Select a unit');

//     setSaving(true);
//     setError('');
//     try {
//       await axios.post(`${ROOT}/raw-material`, clean, auth());
//     } catch (e) {
//       setError(saveMsg(e));
//       setSaving(false);
//       return;
//     }

//     try {
//       const materials = await reload();
//       const added = materials.find((m) => m.name === clean.name && !known.some((k) => k._id === m._id));
//       // An inactive material cannot be requested, so it is not selected
//       const inactive = clean.status === 'Inactive';
//       onCreated(materials, inactive ? undefined : added?._id);
//       if (inactive) {
//         setData({ ...EMPTY });
//         setError('Material saved as Inactive, so it was not added to the requisition.');
//       } else if (added) setData(null);
//       else setError('Material saved. Please select it from the list.');
//     } catch (e) {
//       setError('Material saved, but the list did not reload. Close the form and open it again.');
//     }
//     setSaving(false);
//   };

//   if (!data) return <button type="button" className={plain} onClick={open}>+ New raw material</button>;

//   // This sits inside the requisition form, so Enter must not submit that form
//   const onKeyDown = (e) => {
//     if (e.key === 'Enter' && !['BUTTON', 'TEXTAREA'].includes(e.target.tagName)) {
//       e.preventDefault();
//       save();
//     }
//   };

//   return (
//     <div className="w-full border border-gray-200 rounded-xl bg-[#F8FFFC] p-4" onKeyDown={onKeyDown}>
//       <h3 className="text-sm font-bold text-[#063C3F] mb-3">New raw material</h3>
//       {error && <p role="alert" className="mb-3 p-2 rounded-lg bg-red-50 text-red-800 text-sm">{error}</p>}
//       <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
//         <input autoFocus aria-label="Code" placeholder="Code, e.g. RM-001" maxLength={12} className={input}
//           value={data.code} onChange={(e) => change('code', e.target.value.toUpperCase())} />
//         <input aria-label="Name" placeholder="Name, e.g. MS Rod" maxLength={100} className={input}
//           value={data.name} onChange={(e) => change('name', e.target.value)} />
//         <input aria-label="Category" placeholder="Category, e.g. Steel" maxLength={50} className={input}
//           value={data.category} onChange={(e) => change('category', e.target.value)} />
//         <select aria-label="Unit" className={input} value={data.uom} onChange={(e) => change('uom', e.target.value)}>
//           <option value="">Select unit</option>
//           {units.map((u) => <option key={u}>{u}</option>)}
//         </select>
//         <textarea aria-label="Description" placeholder="Description (optional)" rows="2" maxLength={250} className={`${input} sm:col-span-2`}
//           value={data.description} onChange={(e) => change('description', e.target.value)} />
//         <select aria-label="Status" className={input} value={data.status} onChange={(e) => change('status', e.target.value)}>
//           <option>Active</option>
//           <option>Inactive</option>
//         </select>
//         <label className="flex items-center gap-3 text-sm font-medium text-gray-700">
//           <input type="checkbox" className="w-[18px] h-[18px] cursor-pointer accent-[#0A5C60]"
//             checked={data.stockTracking} onChange={(e) => change('stockTracking', e.target.checked)} />
//           Track stock for this material
//         </label>
//       </div>
//       <div className="flex justify-end gap-3 mt-3">
//         <button type="button" className={plain} disabled={saving} onClick={() => setData(null)}>Cancel</button>
//         <button type="button" className={primary} disabled={saving} onClick={save}>{saving ? 'Saving...' : 'Save material'}</button>
//       </div>
//     </div>
//   );
// }

// export default function PurchaseRequisition() {
//   const [query, setQuery] = useState({ search: '', status: '', page: 1, limit: PAGE_SIZES[0] });
//   const [searchText, setSearchText] = useState('');
//   const [loading, setLoading] = useState(true);
//   const latest = useRef(0);
//   const [list, setList] = useState({ data: [], total: 0, totalPages: 1 });
//   const [options, setOptions] = useState({ orders: [], materials: [], boms: [] });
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
//       setForm(row ? { ...row } : { date: new Date().toLocaleDateString('en-CA'), items: [{ ...ROW }] });
//     } catch (e) { setError(msg(e)); }
//   };
//   const set = (patch) => setForm((f) => ({ ...f, ...patch }));
//   const setItem = (n, patch) => set({ items: form.items.map((r, i) => (i === n ? { ...r, ...patch } : r)) });
//   // Selects the new material in the first empty row, or adds a row for it
//   const addMaterial = (materials, id) => {
//     setOptions((o) => ({ ...o, materials }));
//     if (!id) return;
//     setForm((f) => {
//       if (!f) return f;
//       const n = f.items.findIndex((r) => !r.itemId);
//       const items = n < 0
//         ? [...f.items, { ...ROW, itemId: id }]
//         : f.items.map((r, i) => (i === n ? { ...r, itemId: id } : r));
//       return { ...f, items };
//     });
//   };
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
//   const cannotEdit = (row) => row.status === 'Cancelled' || (row.status === 'Confirmed' && row.locked);

//   const order = options.orders.find((o) => o._id === form?.sourceId);
//   const material = (id) => options.materials.find((m) => m._id === id);
//   const bomFor = (productId) => (options.boms || []).find((b) => b.product === productId);
//   const noBom = order ? order.items.filter((i) => !bomFor(i.itemId)).map((i) => i.itemName) : [];

//   // Raw materials needed = BOM quantity x ordered quantity, added up across products
//   const chooseOrder = (sourceId) => {
//     const selected = options.orders.find((o) => o._id === sourceId);
//     const need = {};
//     (selected?.items || []).forEach((i) => (bomFor(i.itemId)?.components || []).forEach((c) => {
//       const m = material(c.rawMaterial);
//       if (m && m.status !== 'Inactive') need[c.rawMaterial] = (need[c.rawMaterial] || 0) + c.quantity * i.qty;
//     }));
//     const items = Object.entries(need).map(([itemId, qty]) => ({ itemId, qty: Number(qty.toFixed(3)) }));
//     set({ sourceId, items: items.length ? items : [{ ...ROW }] });
//   };
//   const skipped = order ? [...new Set(order.items.flatMap((i) => bomFor(i.itemId)?.components || [])
//     .map((c) => material(c.rawMaterial))
//     .filter((m) => m?.status === 'Inactive').map((m) => m.name))] : [];
//   const unitMismatch = order ? [...new Set(order.items.flatMap((i) => bomFor(i.itemId)?.components || [])
//     .filter((c) => material(c.rawMaterial) && material(c.rawMaterial).uom !== c.uom)
//     .map((c) => material(c.rawMaterial).name))] : [];
//   const alert = error && <p role="alert" className="mb-4 p-3 rounded-lg bg-red-50 text-red-800 text-sm">{error}</p>;

//   return (
//     <div className="p-6 bg-[#F8FFFC] min-h-screen" style={font}>
//       <h1 className="text-2xl font-bold text-[#151C26]">Purchase Requisition</h1>
//       <p className="text-sm text-gray-600 mt-1 mb-6">Request raw materials against a sales order.</p>

//       <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6 flex flex-wrap gap-4">
//         <input className={`${input} flex-1 min-w-[240px] max-w-xl`} placeholder="Search by PR no., SO no. or customer..."
//           value={searchText} onChange={(e) => setSearchText(e.target.value)} />
//         <select className={`${input} !w-auto`} aria-label="Filter by status" value={query.status}
//           onChange={(e) => setQuery({ ...query, status: e.target.value, page: 1 })}>
//           <option value="">All Status</option>
//           {Object.keys(NEXT).map((s) => <option key={s}>{s}</option>)}
//         </select>
//         <button className={`${primary} ml-auto`} onClick={() => open()}>+ Add Requisition</button>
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
//                 <td className="px-4">{r.sourceNo}</td>
//                 <td className="px-4 break-words">{r.customerName}</td>
//                 <td className="px-4">{day(r.requiredDate)}</td>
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
//             <button className={item} disabled={cannotEdit(menu.row)}
//               title={menu.row.status === 'Confirmed' && menu.row.locked ? 'A purchase order exists for this requisition' : undefined}
//               onClick={() => pick(open)}>Edit</button>
//             <button className={item} disabled={!NEXT[menu.row.status].length} onClick={() => pick((row) => setStatusBox({ row, status: '' }))}>Update Status</button>
//             <button className={`${item} text-red-700`} disabled={menu.row.status === 'Confirmed'} onClick={() => pick(remove)}>Delete</button>
//           </div>
//         </>,
//         document.body
//       )}

//       {view && (
//         <Dialog title="Purchase Requisition Details" wide>
//           {[['PR No', view.docNo], ['Date', day(view.date)], ['Sales Order', view.sourceNo], ['Customer', view.customerName],
//             ['Required Date', day(view.requiredDate)], ['Status', view.status], ['Remarks', view.remarks]].map(([label, value]) => (
//             <div key={label} className="flex justify-between gap-6 py-3 border-b border-gray-200 text-sm">
//               <span className="text-gray-500">{label}</span><span className="font-semibold text-right break-words min-w-0">{value || '-'}</span>
//             </div>
//           ))}
//           <h3 className="font-bold mt-5 mb-2">Materials</h3>
//           {view.items.map((i, n) => (
//             <div key={n} className="flex justify-between py-2 border-b border-gray-100 text-sm"><span>{i.itemName}</span><span>{i.qty}</span></div>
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
//         <Dialog title={form.docNo ? `Edit ${form.docNo}` : 'New Purchase Requisition'} wide>
//           <form onSubmit={save}>
//             {alert}
//             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
//               <Field label="Date *"><input type="date" required className={input} value={day(form.date)} onChange={(e) => set({ date: e.target.value })} /></Field>
//               <Field label="Required date *"><input type="date" required min={day(form.date)} className={input} value={day(form.requiredDate)} onChange={(e) => set({ requiredDate: e.target.value })} /></Field>
//               <Field label="Sales order *">
//                 <select required className={input} value={form.sourceId || ''} onChange={(e) => chooseOrder(e.target.value)}>
//                   <option value="">Select</option>
//                   {options.orders.map((o) => <option key={o._id} value={o._id}>{o.docNo} - {o.partyName}</option>)}
//                 </select>
//               </Field>
//               <Field label="Customer"><input readOnly className={input} value={order?.partyName || ''} /></Field>
//             </div>
//             {order && <p className="mt-3 text-sm text-gray-600">Ordered products: {order.items.map((i) => `${i.itemName} (${i.qty})`).join(', ')}</p>}

//             {noBom.length > 0 && <p className="mt-2 text-sm text-amber-700">No active BOM for: {noBom.join(', ')}. Add its materials yourself.</p>}
//             {skipped.length > 0 && <p className="mt-2 text-sm text-amber-700">Inactive materials left out: {skipped.join(', ')}</p>}
//             {unitMismatch.length > 0 && <p className="mt-2 text-sm text-amber-700">BOM unit differs from material unit, check quantity: {unitMismatch.join(', ')}</p>}

//             <div className="flex gap-3 text-sm text-gray-500 mt-5 mb-1"><span className="flex-1">Raw material</span><span className="w-32">Quantity</span><span className="w-16">Unit</span><span className="w-5" /></div>
//             {form.items.map((r, n) => (
//               <div key={n} className="flex gap-3 items-center mb-2">
//                 <select required aria-label="Raw material" className={`${input} flex-1`} value={r.itemId} onChange={(e) => setItem(n, { itemId: e.target.value })}>
//                   <option value="">Select</option>
//                   {options.materials.filter((m) => m.status !== 'Inactive' || m._id === r.itemId).map((m) => <option key={m._id} value={m._id}>{m.name}</option>)}
//                 </select>
//                 <input type="number" required min="0.001" step="any" aria-label="Quantity" className={`${input} !w-32`} value={r.qty} onChange={(e) => setItem(n, { qty: e.target.value })} />
//                 <span className="w-16 text-sm text-gray-500">{material(r.itemId)?.uom || '-'}</span>
//                 <button type="button" aria-label="Remove row" className="w-5" onClick={() => set({ items: form.items.filter((_, i) => i !== n) })}>×</button>
//               </div>
//             ))}
//             <div className="flex flex-wrap items-start gap-3 mb-4">
//               <button type="button" className={plain} onClick={() => set({ items: [...form.items, { ...ROW }] })}>+ Add material</button>
//               <NewMaterial known={options.materials} reload={async () => (await api('/lookups')).materials} onCreated={addMaterial} />
//             </div>
//             <Field label="Remarks"><textarea className={input} value={form.remarks || ''} onChange={(e) => set({ remarks: e.target.value })} /></Field>

//             <div className="flex justify-end gap-3 mt-5">
//               <button type="button" className={plain} onClick={close}>Close</button>
//               {form.status !== 'Confirmed' && <>
//                 <button type="submit" value="Draft" disabled={busy} className={plain}>Save as draft</button>
//                 <button type="submit" value="Confirmed" disabled={busy} className={primary}>Confirm</button>
//               </>}
//               {form.status === 'Confirmed' && <button type="submit" value="Confirmed" disabled={busy} className={primary}>Save changes</button>}
//             </div>
//           </form>
//         </Dialog>
//       )}
//     </div>
//   );
// }