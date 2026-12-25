import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import axios from 'axios';
import BASE_URL from '../../../config/Config';

const FONT = { fontFamily: 'Roboto, Helvetica, Arial, sans-serif' };
const today = () => new Date().toLocaleDateString('en-CA');
const show = (d) => new Date(d).toLocaleDateString('en-IN');
const idOf = (v) => v?._id || v || '';
const itemName = (g) => {
  const no = g?.goodsNo || '';
  const name = g?.product?.name || g?.product?.productName || g?.product?.itemName || '';
  return [no, name].filter(Boolean).join(' - ') || '-';
};
const QTY = [['receivedQty', 'Received'], ['rejectedQty', 'Rejected'], ['damagedQty', 'Damaged'], ['shortQty', 'Short']];
const EMPTY = { date: '', jobWorkOut: '', remarks: '', qty: {} };
const fieldClass = 'w-full h-[46px] px-3 text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:border-[#0A5C60] focus:ring-2 focus:ring-[#0A5C60]/15 disabled:bg-gray-100';
const inputClass = 'h-[45px] px-3 text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:border-[#0A5C60] disabled:bg-gray-100';
const primaryBtn = 'bg-[#063C3F] text-white rounded-lg text-sm font-semibold hover:bg-[#0A5C60] px-6 h-[45px] disabled:opacity-50';
const STATUS_CLASS = { Draft: 'bg-yellow-100 text-yellow-700', Posted: 'bg-green-100 text-green-700', Cancelled: 'bg-red-100 text-red-700' };

const printDoc = (row) => {
  const esc = (v) => String(v ?? '').replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
  const lines = row.items.map((i) => `<tr><td>${esc(itemName(i.goods))}</td>${QTY.map(([k]) => `<td>${esc(i[k])}</td>`).join('')}<td>${esc(i.goods?.uom?.name)}</td></tr>`).join('');
  const w = window.open('', '_blank');
  if (!w) return alert('Allow pop-ups to print');
  w.document.write(`<title>${esc(row.inwardNo)}</title>
    <style>body{font-family:Arial;padding:24px}h2{text-align:center}table{width:100%;border-collapse:collapse}td,th{border:1px solid #444;padding:6px;text-align:left}.sign{display:flex;justify-content:space-between;margin-top:80px}.sign div{width:28%;border-top:1px solid #000;text-align:center;padding-top:6px}</style>
    <h2>Suyash Enterprises - Material In</h2>
    <p>No: ${esc(row.inwardNo)} | Date: ${show(row.date)} | Status: ${esc(row.status)}</p>
    <p>Challan: ${esc(row.jobWorkOut?.challanNo)} | Job Worker: ${esc(row.jobWorkOut?.jobWorker?.name)}</p>
    <table><tr><th>Item</th>${QTY.map(([, l]) => `<th>${l}</th>`).join('')}<th>Unit</th></tr>${lines}</table>
    <p>Remarks: ${esc(row.remarks || '-')}</p>
    <div class="sign"><div>Received By</div><div>Checked By</div><div>Authorised By</div></div>`);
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

const MaterialIn = () => {
  const [limit, setLimit] = useState(5);
  const [openActionId, setOpenActionId] = useState(null);
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState({ search: '', status: '', from: '', to: '' });
  const [challans, setChallans] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [doc, setDoc] = useState(null);
  const [readOnly, setReadOnly] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [busy, setBusy] = useState(false);

  const config = { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } };
  const url = `${BASE_URL}/api/order-flow/material-in`;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const showError = (err) => alert(err.response?.data?.message || err.message);

  const fetchData = async () => {
    try {
      const res = await axios.get(url, { ...config, params: { page, limit, ...filters } });
      setRows(res.data.data || []);
      setTotal(res.data.total || 0);
    } catch (err) {
      showError(err);
    }
  };

  useEffect(() => { fetchData(); }, [page, limit, filters]);

  const setFilter = (key, value) => { setFilters((f) => ({ ...f, [key]: value })); setPage(1); };

  const openModal = async (row, view = false) => {
    setOpenActionId(null);
    try {
      if (!view) {
        const res = await axios.get(`${url}/pending-challans`, config);
        setChallans(res.data.data || []);
      }
      setDoc(row || null);
      setReadOnly(view);
      setForm(row ? {
        date: row.date.slice(0, 10),
        jobWorkOut: idOf(row.jobWorkOut),
        remarks: row.remarks || '',
        qty: Object.fromEntries(row.items.map((i) => [idOf(i.goods), i]))
      } : { ...EMPTY, date: today() });
      setShowModal(true);
    } catch (err) {
      showError(err);
    }
  };

  const challan = readOnly ? doc?.jobWorkOut : challans.find((c) => c._id === form.jobWorkOut);
  const lines = readOnly ? doc?.items || [] : challan?.items || [];
  const setQty = (id, key, value) =>
    setForm((f) => ({ ...f, qty: { ...f.qty, [id]: { ...f.qty[id], [key]: value } } }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    const items = lines
      .map((l) => {
        const id = idOf(l.goods);
        return { goods: id, ...Object.fromEntries(QTY.map(([k]) => [k, Number(form.qty[id]?.[k] || 0)])) };
      })
      .filter((i) => QTY.some(([k]) => i[k] > 0));
    const body = { date: form.date, jobWorkOut: form.jobWorkOut, remarks: form.remarks, items };
    setBusy(true);
    try {
      if (doc) await axios.put(`${url}/${doc._id}`, body, config);
      else await axios.post(url, body, config);
      setShowModal(false);
      fetchData();
    } catch (err) {
      showError(err);
    } finally {
      setBusy(false);
    }
  };

  const action = async (id, type) => {
    setOpenActionId(null);
    if (!window.confirm(`${type === 'post' ? 'Post' : 'Cancel'} this entry?`)) return;
    try {
      await axios.patch(`${url}/${id}/${type}`, {}, config);
      fetchData();
    } catch (err) {
      showError(err);
    }
  };

  const menuItem = 'w-full text-left px-4 py-2.5 text-sm hover:bg-gray-50';

  return (
    <div className="p-6 bg-[#F8FFFC] min-h-screen" style={FONT}>
      <h1 className="text-2xl font-bold text-[#151C26]">Material In</h1>
      <p className="text-sm text-gray-600 mt-1 mb-6">Receive goods back from job work</p>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6 flex flex-wrap items-center gap-4">
        <input placeholder="Search by inward number..." value={filters.search} onChange={(e) => setFilter('search', e.target.value)} className={`${inputClass} flex-1 max-w-xl`} />
        <select aria-label="Status" value={filters.status} onChange={(e) => setFilter('status', e.target.value)} className={inputClass}>
          <option value="">All Status</option>
          {Object.keys(STATUS_CLASS).map((s) => <option key={s}>{s}</option>)}
        </select>
        <label className="flex items-center gap-2 text-sm text-gray-600">From
          <input aria-label="From date" type="date" value={filters.from} onChange={(e) => setFilter('from', e.target.value)} className={inputClass} />
        </label>
        <label className="flex items-center gap-2 text-sm text-gray-600">To
          <input aria-label="To date" type="date" value={filters.to} onChange={(e) => setFilter('to', e.target.value)} className={inputClass} />
        </label>
        <button onClick={() => openModal()} className={`${primaryBtn} ml-auto`}>+ Add Material In</button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        <table className="w-full text-sm text-left">
          <thead>
            <tr className="bg-[#063C3F] text-white">
              {['Inward No.', 'Date', 'Challan No.', 'Job Worker', 'Items (received)', 'Status', 'Actions'].map((h) => <th key={h} className="px-4 py-5 font-bold">{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={7} className="p-10 text-center text-gray-400">No records found</td></tr>}
            {rows.map((row) => (
              <tr key={row._id} className="border-b border-gray-200">
                <td className="px-4 py-4 font-bold">{row.inwardNo}</td>
                <td className="px-4 py-4">{show(row.date)}</td>
                <td className="px-4 py-4">{row.jobWorkOut?.challanNo}</td>
                <td className="px-4 py-4">{row.jobWorkOut?.jobWorker?.name || '-'}</td>
                <td className="px-4 py-4">{row.items.map((i) => <div key={i._id}>{itemName(i.goods)} - {i.receivedQty}</div>)}</td>
                <td className="px-4 py-4"><span className={`px-3 py-1 rounded-full text-xs ${STATUS_CLASS[row.status]}`}>{row.status}</span></td>
                <td className="px-4 py-4 relative">
                  <button aria-label="Actions" className="px-2 text-xl font-bold" onClick={() => setOpenActionId(openActionId === row._id ? null : row._id)}>⋮</button>
                  {openActionId === row._id && (
                    <div className="absolute right-4 top-12 w-40 bg-white rounded-lg shadow-lg border border-gray-200 z-50 py-1">
                      <button className={menuItem} onClick={() => openModal(row, true)}>View Details</button>
                      {row.status === 'Posted' && (
                        <button className={menuItem} onClick={() => { setOpenActionId(null); printDoc(row); }}>Print</button>
                      )}
                      {row.status === 'Draft' && (
                        <>
                          <button className={menuItem} onClick={() => openModal(row)}>Edit</button>
                          <button className={menuItem} onClick={() => action(row._id, 'post')}>Post</button>
                        </>
                      )}
                      {row.status !== 'Cancelled' && !row.linked && (
                        <button className={`${menuItem} text-red-600`} onClick={() => action(row._id, 'cancel')}>Cancel</button>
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
          <form onSubmit={handleSubmit} className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-full overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b">
              <h2 className="text-xl font-bold">{readOnly ? `Material In ${doc.inwardNo}` : doc ? 'Edit Material In' : 'Add Material In'}</h2>
              <button type="button" aria-label="Close" onClick={() => setShowModal(false)} className="text-2xl text-gray-400">×</button>
            </div>
            <div className="p-6 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Field label="Date *">
                  <input type="date" required disabled={readOnly} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className={fieldClass} />
                </Field>
                <div className="sm:col-span-2">
                  <Field label="Job Work Out Challan *">
                    {readOnly ? <input disabled value={challan?.challanNo || ''} className={fieldClass} /> : (
                      <select required value={form.jobWorkOut} onChange={(e) => setForm({ ...form, jobWorkOut: e.target.value, qty: {} })} className={fieldClass}>
                        <option value="">Select</option>
                        {challans.map((c) => <option key={c._id} value={c._id}>{c.challanNo} - {c.jobWorker?.name}</option>)}
                      </select>
                    )}
                  </Field>
                </div>
              </div>
              {!readOnly && challans.length === 0 && (
                <div className="rounded-lg border border-yellow-300 bg-yellow-50 p-4 text-sm text-yellow-800">
                  No pending challan. Create a Job Work Out Challan and post it first.{' '}
                  <a href="/order-flow/job-work-out" className="font-semibold underline">Open challan page</a>
                </div>
              )}
              {!readOnly && challans.length > 0 && !challan && <p className="text-sm text-gray-500">Select a challan to see its items.</p>}
              {challan && <p className="text-sm">Job Worker: <b>{challan.jobWorker?.name}</b>, Process: <b>{challan.processType?.processName || challan.processType?.name}</b></p>}
              {challan && (
                <>
                  <h3 className="text-sm font-bold text-[#0A5C60]">SFG Items</h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead>
                        <tr className="border-b">
                          <th className="p-2">Item</th>
                          {!readOnly && <><th className="p-2">Sent</th><th className="p-2">Pending</th></>}
                          {QTY.map(([k, l]) => <th key={k} className="p-2">{l}</th>)}
                        </tr>
                      </thead>
                      <tbody>
                        {lines.map((l) => {
                          const id = idOf(l.goods);
                          return (
                            <tr key={id} className="border-b">
                              <td className="p-2">{itemName(l.goods)}</td>
                              {!readOnly && <><td className="p-2">{l.sentQty}</td><td className="p-2">{l.pendingQty}</td></>}
                              {QTY.map(([k, label]) => (
                                <td key={k} className="p-2">
                                  <input aria-label={`${label} ${itemName(l.goods)}`} type="number" min="0" step="any" disabled={readOnly} value={form.qty[id]?.[k] ?? ''} onChange={(e) => setQty(id, k, e.target.value)} className={`${inputClass} w-24`} />
                                </td>
                              ))}
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  <p className="text-xs text-gray-500">Rejected and damaged are part of Received. Short means quantity that will not come back.</p>
                </>
              )}
              <Field label="Remarks">
                <input disabled={readOnly} value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} className={fieldClass} />
              </Field>
              {readOnly && doc.history?.map((h, n) => <p key={n} className="text-xs text-gray-500">{h.action}: {new Date(h.at).toLocaleString('en-IN')}</p>)}
            </div>
            <div className="flex justify-end gap-3 px-6 py-4 bg-gray-50 border-t">
              <button type="button" onClick={() => setShowModal(false)} className="h-[45px] px-6 text-sm border border-gray-300 rounded-lg bg-white">{readOnly ? 'Close' : 'Cancel'}</button>
              {!readOnly && <button type="submit" disabled={busy || !challan} className={primaryBtn}>{doc ? 'Update' : 'Save Draft'}</button>}
            </div>
          </form>
        </div>,
        document.body
      )}
    </div>
  );
};

export default MaterialIn;