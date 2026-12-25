import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import axios from 'axios';
import BASE_URL from '../../../config/Config';

const FONT = { fontFamily: 'Roboto, Helvetica, Arial, sans-serif' };
const today = () => new Date().toLocaleDateString('en-CA');
const idOf = (v) => v?._id || v || '';
const EMPTY_ITEM = { goods: '', qty: '' };
const EMPTY_FORM = {
  date: '', jobWorker: '', processType: '', vehicleNo: '',
  expectedReturnDate: '', remarks: '', items: [EMPTY_ITEM]
};

const inputClass = 'w-full h-[46px] border border-gray-300 rounded-lg px-3 text-sm bg-white focus:outline-none focus:border-[#0A5C60] focus:ring-2 focus:ring-[#0A5C60]/15 disabled:bg-gray-100';
const filterClass = 'h-[45px] px-3 text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:border-[#0A5C60]';
const primaryBtn = 'bg-[#063C3F] text-white rounded-lg text-sm font-semibold hover:bg-[#0A5C60] transition';
const STATUS_CLASS = {
  Draft: 'bg-yellow-100 text-yellow-700',
  Posted: 'bg-green-100 text-green-700',
  Cancelled: 'bg-red-100 text-red-700'
};

// Alag-alag models mein naam alag field mein ho sakta hai
const nameOf = (o) =>
  o?.processName || o?.name || o?.productName || o?.itemName || o?.title || '';
const uomOf = (u) =>
  u?.code || u?.symbol || u?.shortName || u?.unitCode || u?.name || '';
const goodsName = (g) => nameOf(g?.product) || nameOf(g) || g?.goodsNo || '-';

const formatDate = (d) => (d ? new Date(d).toLocaleDateString('en-GB') : '-');
const escapeHtml = (v) =>
  String(v ?? '').replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Challan ko nayi window mein print karo
const printChallan = (row) => {
  const win = window.open('', '_blank', 'width=900,height=700');
  if (!win) return alert('Allow pop-ups to print the challan');

  const lines = (row.items || []).map((i, n) => `
    <tr>
      <td>${n + 1}</td>
      <td>${escapeHtml(i.goods?.goodsNo)}</td>
      <td>${escapeHtml(goodsName(i.goods))}</td>
      <td class="right">${escapeHtml(i.qty)}</td>
      <td>${escapeHtml(uomOf(i.goods?.uom))}</td>
    </tr>`).join('');

  const info = [
    ['Challan No', row.challanNo],
    ['Date', formatDate(row.date)],
    ['Job Worker', nameOf(row.jobWorker) || '-'],
    ['Process', nameOf(row.processType) || '-'],
    ['Vehicle No', row.vehicleNo || '-'],
    ['Expected Return', formatDate(row.expectedReturnDate)]
  ].map(([label, value]) => `<div><b>${label}:</b> ${escapeHtml(value)}</div>`).join('');

  win.document.write(`<!DOCTYPE html>
    <html>
    <head>
      <title>${escapeHtml(row.challanNo)}</title>
      <style>
        body { font-family: Arial, sans-serif; margin: 32px; font-size: 13px; color: #000; }
        h1, h2 { text-align: center; margin: 0 0 4px; }
        h2 { font-size: 15px; border-bottom: 2px solid #000; padding-bottom: 12px; }
        .info { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin: 16px 0; }
        table { width: 100%; border-collapse: collapse; }
        th, td { border: 1px solid #000; padding: 6px 8px; text-align: left; }
        .right { text-align: right; }
        .sign { display: flex; justify-content: space-between; margin-top: 80px; }
        .sign div { width: 28%; border-top: 1px solid #000; text-align: center; padding-top: 6px; }
      </style>
    </head>
    <body>
      <h1>Suyash Enterprises</h1>
      <h2>Delivery Challan - Job Work Out</h2>
      <div class="info">${info}</div>
      <table>
        <thead>
          <tr><th>Sr</th><th>Goods No</th><th>Item</th><th class="right">Qty</th><th>Unit</th></tr>
        </thead>
        <tbody>${lines}</tbody>
      </table>
      <p><b>Remarks:</b> ${escapeHtml(row.remarks || '-')}</p>
      <div class="sign"><div>Prepared By</div><div>Received By</div><div>Authorised By</div></div>
    </body>
    </html>`);
  win.document.close();
  win.focus();
  win.print();
};

const Field = ({ label, children }) => (
  <label className="block text-sm font-medium text-gray-700">
    <span className="block mb-1.5">{label}</span>
    {children}
  </label>
);

const JobWorkOutChallan = () => {
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(5);
  const [refs, setRefs] = useState({ workers: [], processes: [] });
  const [sfg, setSfg] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState(null);
  const [readOnly, setReadOnly] = useState(false);
  const [openActionId, setOpenActionId] = useState(null);

  const config = { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } };
  const api = `${BASE_URL}/api/order-flow`;
  const url = `${api}/job-work-out`;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const showError = (err) => alert(err.response?.data?.message || err.message);

  const getList = async (path, params) => {
    try {
      const res = await axios.get(`${api}/${path}`, { ...config, params });
      return res.data.data || [];
    } catch (err) {
      console.error(path, err.response?.data?.message || err.message);
      return [];
    }
  };

  const fetchData = async () => {
    try {
      const res = await axios.get(url, { ...config, params: { page, limit, search, status } });
      setRows(res.data.data || []);
      setTotal(res.data.total || 0);
    } catch (err) {
      showError(err);
    }
  };

  useEffect(() => { fetchData(); }, [page, limit, search, status]);

  useEffect(() => {
    Promise.all([getList('supplier', { limit: 500 }), getList('process-type', { limit: 500 })])
      .then(([workers, processes]) => setRefs({ workers, processes }));
  }, []);

  const openModal = async (row, view = false) => {
    setOpenActionId(null);
    setEditId(row?._id || null);
    setReadOnly(view);
    setSfg(await getList('job-work-out/sfg', row ? { exclude: row._id } : {}));
    setForm(row ? {
      date: row.date?.slice(0, 10) || today(),
      jobWorker: idOf(row.jobWorker),
      processType: idOf(row.processType),
      vehicleNo: row.vehicleNo || '',
      expectedReturnDate: row.expectedReturnDate?.slice(0, 10) || '',
      remarks: row.remarks || '',
      items: (row.items || []).map((i) => ({ goods: idOf(i.goods), qty: i.qty }))
    } : { ...EMPTY_FORM, date: today() });
    setShowModal(true);
  };

  const setValue = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));
  const setItem = (index, key, value) =>
    setValue('items', form.items.map((x, n) => (n === index ? { ...x, [key]: value } : x)));

  const handleSubmit = async (e) => {
    e.preventDefault();
    const body = {
      ...form,
      expectedReturnDate: form.expectedReturnDate || null,
      items: form.items.map((i) => ({ goods: i.goods, qty: Number(i.qty) }))
    };
    try {
      if (editId) await axios.put(`${url}/${editId}`, body, config);
      else await axios.post(url, body, config);
      setShowModal(false);
      fetchData();
    } catch (err) {
      showError(err);
    }
  };

  const runAction = async (id, action, message) => {
    setOpenActionId(null);
    if (!window.confirm(message)) return;
    try {
      await axios.patch(`${url}/${id}/${action}`, {}, config);
      fetchData();
    } catch (err) {
      showError(err);
    }
  };

  const menuItem = 'w-full text-left px-4 py-2.5 text-sm hover:bg-gray-50';

  return (
    <div className="p-6 bg-[#F8FFFC] min-h-screen" style={FONT}>
      <h1 className="text-2xl font-bold text-[#151C26]">Job Work Out Challan</h1>
      <p className="text-sm text-gray-600 mt-1 mb-6">Send Semi-Finished Goods outside for processing</p>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6 flex flex-wrap items-center gap-4">
        <input
          placeholder="Search by challan number..." value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          className={`${filterClass} flex-1 max-w-xl`}
        />
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className={filterClass}>
          <option value="">All Status</option>
          {Object.keys(STATUS_CLASS).map((s) => <option key={s}>{s}</option>)}
        </select>
        <button onClick={() => openModal()} className={`${primaryBtn} px-6 h-[45px] ml-auto`}>+ Add Challan</button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        <table className="w-full text-sm text-left">
          <thead>
            <tr className="bg-[#063C3F] text-white">
              {['Challan No.', 'Date', 'Job Worker', 'Process', 'SFG Items', 'Status', 'Actions'].map((h) => (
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
                <td className="px-4 py-5 font-bold">{row.challanNo}</td>
                <td className="px-4 py-5">{new Date(row.date).toLocaleDateString('en-IN')}</td>
                <td className="px-4 py-5">{nameOf(row.jobWorker) || '-'}</td>
                <td className="px-4 py-5">{nameOf(row.processType) || '-'}</td>
                <td className="px-4 py-5">
                  {(row.items || []).map((i) => (
                    <div key={i._id}>{goodsName(i.goods)} - {i.qty} {uomOf(i.goods?.uom)}</div>
                  ))}
                </td>
                <td className="px-4 py-5">
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${STATUS_CLASS[row.status]}`}>{row.status}</span>
                </td>
                <td className="px-4 py-5 relative">
                  <button aria-label="Actions" className="px-2 text-xl font-bold" onClick={() => setOpenActionId(openActionId === row._id ? null : row._id)}>⋮</button>
                  {openActionId === row._id && (
                    <div className="absolute right-4 top-14 w-40 bg-white rounded-lg shadow-lg border border-gray-200 z-50 py-1">
                      <button className={menuItem} onClick={() => openModal(row, true)}>View Details</button>
                      {row.status === 'Draft' && (
                        <>
                          <button className={menuItem} onClick={() => openModal(row)}>Edit</button>
                          <button className={menuItem} onClick={() => runAction(row._id, 'post', 'Post this challan?')}>Post</button>
                          <button className={`${menuItem} text-red-600`} onClick={() => runAction(row._id, 'cancel', 'Cancel this challan?')}>Cancel</button>
                        </>
                      )}
                      {row.status === 'Posted' && (
                        <button className={menuItem} onClick={() => { setOpenActionId(null); printChallan(row); }}>Print</button>
                      )}
                      {row.status === 'Posted' && !row.linked && (
                        <button className={`${menuItem} text-red-600`} onClick={() => runAction(row._id, 'cancel', 'Cancel this challan?')}>Cancel</button>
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
          <form onSubmit={handleSubmit} className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-full overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b">
              <h2 className="text-xl font-bold">{readOnly ? 'Challan Details' : editId ? 'Edit Challan' : 'Add New Challan'}</h2>
              <button type="button" onClick={() => setShowModal(false)} className="text-2xl text-gray-400">×</button>
            </div>

            <fieldset disabled={readOnly} className="p-6 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Field label="Date *">
                  <input type="date" required value={form.date} onChange={(e) => setValue('date', e.target.value)} className={inputClass} />
                </Field>
                <Field label="Job Worker *">
                  <select required value={form.jobWorker} onChange={(e) => setValue('jobWorker', e.target.value)} className={inputClass}>
                    <option value="">Select</option>
                    {refs.workers.map((w) => <option key={w._id} value={w._id}>{nameOf(w)}</option>)}
                  </select>
                </Field>
                <Field label="Process Type *">
                  <select required value={form.processType} onChange={(e) => setValue('processType', e.target.value)} className={inputClass}>
                    <option value="">Select</option>
                    {refs.processes
                      .filter((p) => p.status !== 'Inactive' || p._id === form.processType)
                      .map((p) => <option key={p._id} value={p._id}>{nameOf(p)}</option>)}
                  </select>
                </Field>
              </div>

              <div className="space-y-3">
                <h3 className="text-sm font-bold text-[#0A5C60]">SFG Items</h3>
                {!readOnly && sfg.length === 0 && (
                  <p className="text-sm text-gray-400">No posted SFG goods available</p>
                )}
                {form.items.map((item, index) => {
                  const picked = sfg.find((g) => g._id === item.goods);
                  return (
                    <div key={index} className="flex flex-wrap items-end gap-3">
                      <div className="flex-1 min-w-[220px]">
                        <Field label="SFG *">
                          <select required value={item.goods} onChange={(e) => setItem(index, 'goods', e.target.value)} className={inputClass}>
                            <option value="">Select</option>
                            {sfg.map((g) => (
                              <option key={g._id} value={g._id}>{g.goodsNo} - {goodsName(g)} (Available: {g.availableQty})</option>
                            ))}
                          </select>
                        </Field>
                      </div>
                      <div className="w-36">
                        <Field label="Quantity *">
                          <input type="number" required min="0.001" step="any" max={readOnly ? undefined : picked?.availableQty} value={item.qty} onChange={(e) => setItem(index, 'qty', e.target.value)} className={inputClass} />
                        </Field>
                      </div>
                      {!readOnly && form.items.length > 1 && (
                        <button type="button" onClick={() => setValue('items', form.items.filter((_, n) => n !== index))} className="h-[46px] px-3 text-red-600 text-sm">Remove</button>
                      )}
                    </div>
                  );
                })}
                {!readOnly && (
                  <button type="button" onClick={() => setValue('items', [...form.items, EMPTY_ITEM])} className="text-sm font-semibold text-[#0A5C60]">+ Add Item</button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Field label="Vehicle No.">
                  <input value={form.vehicleNo} onChange={(e) => setValue('vehicleNo', e.target.value)} className={inputClass} />
                </Field>
                <Field label="Expected Return Date">
                  <input type="date" min={form.date} value={form.expectedReturnDate} onChange={(e) => setValue('expectedReturnDate', e.target.value)} className={inputClass} />
                </Field>
                <Field label="Remarks">
                  <input value={form.remarks} onChange={(e) => setValue('remarks', e.target.value)} className={inputClass} />
                </Field>
              </div>
            </fieldset>

            <div className="flex justify-end gap-3 px-6 py-4 bg-gray-50 border-t">
              <button type="button" onClick={() => setShowModal(false)} className="h-[44px] px-6 text-sm border border-gray-300 rounded-lg bg-white">
                {readOnly ? 'Close' : 'Cancel'}
              </button>
              {!readOnly && <button type="submit" className={`${primaryBtn} h-[44px] px-8`}>{editId ? 'Update' : 'Save'}</button>}
            </div>
          </form>
        </div>,
        document.body
      )}
    </div>
  );
};

export default JobWorkOutChallan;