import React, { useState, useEffect, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import axios from 'axios';
import BASE_URL from '../../../config/Config';

const API = `${BASE_URL}/api/order-flow/tx/material-issue`;
const api = async (path = '', method = 'GET', data, params) =>
  (await axios({ url: API + path, method, data, params, headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } })).data;
const msg = (e) => e.response?.data?.message || e.message;
const day = (d) => (d ? String(d).slice(0, 10) : '');

const STATUSES = ['Draft', 'Confirmed', 'Cancelled'];
const NEXT = { Draft: ['Confirmed', 'Cancelled'], Confirmed: ['Cancelled'] };
const BADGE = { Draft: 'bg-yellow-100 text-yellow-700', Confirmed: 'bg-blue-100 text-blue-700', Cancelled: 'bg-red-100 text-red-700' };
const input = 'w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:border-[#0A5C60]';
const primary = 'bg-[#063C3F] text-white rounded-lg text-sm font-semibold px-5 py-2.5 hover:bg-[#0A5C60] disabled:opacity-50';
const plain = 'border border-gray-300 rounded-lg text-sm px-4 py-2 text-gray-600 hover:bg-gray-50 disabled:opacity-40';
const item = 'block w-full text-left px-3 py-2 text-sm rounded hover:bg-gray-100 disabled:opacity-40 disabled:hover:bg-transparent';
const font = { fontFamily: 'Roboto, Helvetica, Arial, sans-serif' };

const PAGE_SIZES = [5, 10, 25, 50];
// Table columns and their widths (total 100%)
const COLUMNS = [['Slip No', '12%'], ['Date', '12%'], ['Requisition', '12%'], ['Issued To', '28%'], ['Materials', '16%'], ['Status', '11%'], ['Actions', '9%']];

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

// ---------- Print (A4) ----------
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function printIssueSlip(slip) {
  const rows = (slip.items || [])
    .map((it, i) => `<tr><td>${i + 1}</td><td>${esc(it.itemName)}</td><td class="num">${esc(it.qty)}</td></tr>`)
    .join('');
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>${esc(slip.docNo)}</title><style>
  @page { size: A4; margin: 14mm; }
  body { font-family: Arial, sans-serif; font-size: 12px; color: #000; margin: 0; }
  h1 { font-size: 20px; margin: 0; text-align: center; }
  h2 { font-size: 14px; margin: 4px 0 14px; text-align: center; border-bottom: 2px solid #000; padding-bottom: 8px; }
  .info { display: grid; grid-template-columns: 1fr 1fr; gap: 6px 24px; margin-bottom: 14px; }
  table { width: 100%; border-collapse: collapse; }
  th, td { border: 1px solid #000; padding: 6px; text-align: left; }
  .num { text-align: right; }
  tr { break-inside: avoid; }
  .sign { display: flex; justify-content: space-between; margin-top: 70px; break-inside: avoid; }
  .sign div { width: 28%; border-top: 1px solid #000; text-align: center; padding-top: 4px; }
</style></head><body>
  <h1>Suyash Enterprises</h1><h2>Material Issue Slip</h2>
  <div class="info">
    <div><b>Slip No:</b> ${esc(slip.docNo)}</div>
    <div><b>Date:</b> ${esc(day(slip.date))}</div>
    <div><b>Requisition:</b> ${esc(slip.sourceNo)}</div>
    <div><b>Sales Order:</b> ${esc(slip.salesOrderNo || '-')}</div>
    <div><b>Issued To:</b> ${esc(slip.issuedTo)}</div>
    <div><b>Status:</b> ${esc(slip.status)}</div>
  </div>
  <table><thead><tr><th>Sr</th><th>Raw Material</th><th class="num">Issued Qty</th></tr></thead><tbody>${rows}</tbody></table>
  ${slip.remarks ? `<p><b>Remarks:</b> ${esc(slip.remarks)}</p>` : ''}
  <div class="sign"><div>Issued By</div><div>Received By</div><div>Authorised By</div></div>
</body></html>`;

  // Hidden iframe: avoids popup blockers and your app's CSS
  const frame = document.createElement('iframe');
  frame.style.cssText = 'position:fixed;width:0;height:0;border:0;';
  frame.onload = () => {
    const win = frame.contentWindow;
    win.onafterprint = () => frame.remove();
    win.focus();
    win.print();
  };
  frame.srcdoc = html;
  document.body.appendChild(frame);
}

// ---------- Page ----------
export default function MaterialIssueSlip() {
  const [query, setQuery] = useState({ search: '', status: '', page: 1, limit: 10 });
  const [searchText, setSearchText] = useState('');
  const [loading, setLoading] = useState(true);
  const latest = useRef(0);
  const [list, setList] = useState({ data: [], total: 0, totalPages: 1 });
  const [options, setOptions] = useState({ requisitions: [] });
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
  const reqn = options.requisitions.find((r) => r._id === form?.sourceId);
  const line = (name) => reqn?.items.find((l) => l.itemName === name);
  // Selecting a requisition copies the materials still to be issued
  const pickRequisition = (id) => {
    const found = options.requisitions.find((r) => r._id === id);
    set({
      sourceId: id,
      items: (found?.items || []).filter((l) => l.balance > 0).map((l) => ({ itemName: l.itemName, qty: Math.max(0, Math.min(l.balance, l.available)) }))
    });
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
      <h1 className="text-2xl font-bold text-[#151C26]">Material Issue Slip</h1>
      <p className="text-sm text-gray-600 mt-1 mb-6">Issue raw material against an approved requisition.</p>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6 flex flex-wrap gap-4">
        <input className={`${input} flex-1 min-w-[240px] max-w-xl`} placeholder="Search by slip no., requisition, sales order, person or material..."
          value={searchText} onChange={(e) => setSearchText(e.target.value)} />
        <select className={`${input} !w-auto`} aria-label="Filter by status" value={query.status}
          onChange={(e) => setQuery({ ...query, status: e.target.value, page: 1 })}>
          <option value="">All Status</option>
          {STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <button className={`${primary} ml-auto`} onClick={() => open()}>+ Add Issue Slip</button>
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
                <td className="px-4 break-words">{r.issuedTo}</td>
                <td className="px-4 break-words">{r.items.map((i) => i.itemName).join(', ')}</td>
                <td className="px-4"><span className={`px-3 py-1 rounded-full text-xs font-medium ${BADGE[r.status]}`}>{r.status}</span></td>
                <td className="px-4">
                  <button aria-label={`Actions for ${r.docNo}`} className="px-3 text-xl font-bold text-gray-600 rounded-md hover:bg-gray-100"
                    onClick={(e) => {
                      const box = e.currentTarget.getBoundingClientRect();
                      setMenu({ row: r, top: Math.min(box.bottom + 4, window.innerHeight - 260), left: box.right - 170 });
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
            <button className={item} onClick={() => pick(printIssueSlip)}>Print</button>
            <button className={item} disabled={menu.row.status !== 'Draft'} onClick={() => pick(open)}>Edit</button>
            <button className={item} disabled={!NEXT[menu.row.status]} onClick={() => pick((row) => setStatusBox({ row, status: '' }))}>Update Status</button>
            <button className={`${item} text-red-700`} disabled={menu.row.status === 'Confirmed'} onClick={() => pick(remove)}>Delete</button>
          </div>
        </>,
        document.body
      )}

      {view && (
        <Dialog title="Material Issue Slip Details" wide>
          {[['Slip No', view.docNo], ['Date', day(view.date)], ['Requisition', view.sourceNo], ['Sales Order', view.salesOrderNo], ['Issued To', view.issuedTo], ['Status', view.status], ['Remarks', view.remarks]].map(([label, value]) => (
            <div key={label} className="flex justify-between gap-6 py-3 border-b border-gray-200 text-sm">
              <span className="text-gray-500">{label}</span><span className="font-semibold text-right break-words min-w-0">{value || '-'}</span>
            </div>
          ))}
          <h3 className="font-bold mt-5 mb-2">Materials</h3>
          {view.items.map((i) => (
            <div key={i.itemName} className="flex justify-between py-2 border-b border-gray-100 text-sm"><span>{i.itemName}</span><span>{i.qty}</span></div>
          ))}
          <div className="flex justify-end gap-3 mt-5"><button className={plain} onClick={() => setView(null)}>Close</button><button className={primary} onClick={() => printIssueSlip(view)}>Print</button></div>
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
        <Dialog title={form.docNo ? `Edit ${form.docNo}` : 'New Material Issue Slip'} wide>
          <form onSubmit={save}>
            {alert}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Field label="Date *"><input type="date" required className={input} value={day(form.date)} onChange={(e) => set({ date: e.target.value })} /></Field>
              <Field label="Material requisition *">
                <select required className={input} value={form.sourceId || ''} onChange={(e) => pickRequisition(e.target.value)}>
                  <option value="">Select</option>
                  {form.sourceId && !reqn && <option value={form.sourceId}>{form.sourceNo}</option>}
                  {options.requisitions.map((r) => <option key={r._id} value={r._id}>{r.docNo}{r.salesOrderNo ? ` - ${r.salesOrderNo}` : ''}</option>)}
                </select>
              </Field>
              <Field label="Issued to *"><input required className={input} value={form.issuedTo || ''} onChange={(e) => set({ issuedTo: e.target.value })} /></Field>
            </div>

            <div className="mt-5 mb-4 border border-gray-200 rounded-lg overflow-x-auto">
              {form.items.length > 0 ? (
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 text-gray-500">
                    <tr>
                      <th className="px-3 py-2 text-left font-medium">Raw material</th>
                      {['Requested', 'Balance', 'In stock', 'Issue qty'].map((h) => <th key={h} className="px-3 py-2 text-right font-medium whitespace-nowrap">{h}</th>)}
                      <th className="w-10" />
                    </tr>
                  </thead>
                  <tbody>
                    {form.items.map((r, n) => (
                      <tr key={r.itemName} className="border-t border-gray-200">
                        <td className="px-3 py-2">{r.itemName}</td>
                        <td className="px-3 text-right">{line(r.itemName)?.requested ?? '-'}</td>
                        <td className="px-3 text-right">{line(r.itemName)?.balance ?? '-'}</td>
                        <td className="px-3 text-right">{line(r.itemName)?.available ?? '-'}</td>
                        <td className="px-3 py-2 w-36"><input type="number" required min="0.001" step="any" aria-label="Issue quantity" className={`${input} text-right`} value={r.qty} onChange={(e) => setItem(n, { qty: e.target.value })} /></td>
                        <td className="text-center"><button type="button" aria-label="Remove row" className="text-lg text-gray-500 hover:text-red-700" onClick={() => set({ items: form.items.filter((_, i) => i !== n) })}>×</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p className="p-5 text-center text-sm text-gray-500">
                  {options.requisitions.length ? 'Select a material requisition to see its materials.' : 'No open requisition. Approve a Material Requisition first.'}
                </p>
              )}
            </div>
            <Field label="Remarks"><textarea className={input} value={form.remarks || ''} onChange={(e) => set({ remarks: e.target.value })} /></Field>

            <div className="flex justify-end gap-3 mt-5">
              <button type="button" className={plain} onClick={close}>Close</button>
              <button type="submit" value="Draft" disabled={busy} className={plain}>Save as draft</button>
              <button type="submit" value="Confirmed" disabled={busy} className={primary}>Confirm issue</button>
            </div>
          </form>
        </Dialog>
      )}
    </div>
  );
}