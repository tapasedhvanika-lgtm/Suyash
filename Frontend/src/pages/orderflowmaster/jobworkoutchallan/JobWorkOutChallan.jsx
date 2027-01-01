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
// Available quantity, 3 decimals tak
const availableOf = (g) => Math.max(0, Math.round(Number(g?.availableQty || 0) * 1000) / 1000);

const formatDate = (d) => (d ? new Date(d).toLocaleDateString('en-GB') : '-');
// ===== Print format =====
const COMPANY = {
  name: 'Suyash Enterprises- Nashik',
  lines: ['Plant 1-W-222,Plant II - E-112,', 'MIDC,Ambad,', 'Nashik-422010'],
  email: 'suyashents@gmail.com',
  gstin: '27AAJFS0232P1ZW',
  state: 'Maharashtra, Code : 27',
  pan: 'AAJFS0232P'
};

const esc = (v) => String(v ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const num = (v, d = 2) => Number(v || 0).toLocaleString('en-IN', { minimumFractionDigits: d, maximumFractionDigits: d });
const qtyText = (q, unit) => `${num(q, /^kg/i.test(unit || '') ? 3 : 1)} ${esc(unit)}`;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const fmtDate = (d) => {
  if (!d) return '';
  const x = new Date(d);
  return `${x.getDate()}-${MONTHS[x.getMonth()]}-${String(x.getFullYear()).slice(-2)}`;
};

const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
const words = (n) => {
  if (n < 20) return ONES[n];
  if (n < 100) return `${TENS[Math.floor(n / 10)]} ${ONES[n % 10]}`.trim();
  for (const [size, name] of [[10000000, 'Crore'], [100000, 'Lakh'], [1000, 'Thousand'], [100, 'Hundred']]) {
    if (n >= size) return `${words(Math.floor(n / size))} ${name} ${words(n % size)}`.trim();
  }
  return '';
};
const amountInWords = (amount) => {
  const total = Math.round(Number(amount || 0) * 100);
  const rs = Math.floor(total / 100);
  const p = total % 100;
  return `INR ${words(rs) || 'Zero'}${p ? ` and ${words(p)} Paise` : ''} Only`;
};

const companyBlock = (title, withEmail) => `
  ${title ? `<div>${title}</div>` : ''}
  <b>${COMPANY.name}</b><br>${COMPANY.lines.join('<br>')}<br>
  ${withEmail ? `e-mail : ${COMPANY.email}<br>` : ''}
  GSTIN/UIN: ${COMPANY.gstin}<br>State Name : ${COMPANY.state}`;

// party = { name, address, gstin, state }
const partyBlock = (title, p = {}) => `
  <div>${title}</div><b>${esc(p.name)}</b><br>
  ${p.address ? `${esc(p.address)}<br>` : ''}
  GSTIN/UIN : ${esc(p.gstin)}<br>State Name : ${esc(p.state)}`;

const cell = (label, value, span = 1) =>
  `<td colspan="${span}">${label}<br><b>${esc(value) || '&nbsp;'}</b></td>`;

const itemsTable = (columns, items, totals, tax = 0) => `
  <table class="items">
    <colgroup>${columns.map((c) => `<col style="width:${c.width}">`).join('')}</colgroup>
    <thead><tr>${columns.map((c) => `<th>${c.head}</th>`).join('')}</tr></thead>
    <tbody>
      ${items.map((it, i) => `<tr class="item">${columns.map((c) => `<td style="text-align:${c.align || 'left'}">${c.value(it, i)}</td>`).join('')}</tr>`).join('')}
      ${tax > 0 ? `<tr class="item">${columns.map((c) => `<td style="text-align:right">${c.head === 'Description of Goods' ? 'Tax' : c.head === 'Amount' ? `<b>${num(tax)}</b>` : ''}</td>`).join('')}</tr>` : ''}
      <tr class="filler">${columns.map(() => '<td></td>').join('')}</tr>
      <tr class="total">${columns.map((c) => `<td style="text-align:right">${totals[c.head] || ''}</td>`).join('')}</tr>
    </tbody>
  </table>`;

// Items ki unit alag ho toh total quantity khali rahegi
const hasRate = (it) => it.rate !== undefined && it.rate !== '';

const totalsFor = (items, tax = 0) => {
  const amount = items.some(hasRate)
    ? items.reduce((s, it) => s + Number(it.qty || 0) * Number(it.rate || 0), 0) + tax
    : null;
  const qty = items.reduce((s, it) => s + Number(it.qty || 0), 0);
  const sameUnit = items.length && items.every((it) => it.unit === items[0].unit);
  return {
    amount,
    cells: {
      'Description of Goods': 'Total',
      Quantity: sameUnit ? `<b>${qtyText(qty, items[0].unit)}</b>` : '',
      Amount: amount === null ? '' : `<b style="font-size:13px">Rs. ${num(amount)}</b>`
    }
  };
};

const slCol = { head: 'Sl No.', width: '5%', align: 'center', value: (it, i) => i + 1 };
const descCol = (width) => ({
  head: 'Description of Goods', width,
  value: (it) => `<b>${esc(it.name)}</b>${it.note ? `<br><i class="note">${esc(it.note)}</i>` : ''}`
});
const hsnCol = { head: 'HSN/SAC', width: '10%', value: (it) => esc(it.hsn) };
const qtyCol = {
  head: 'Quantity', width: '14%', align: 'right',
  value: (it) => `<b>${qtyText(it.qty, it.unit)}</b>${it.weightKg ? `<br><i>(${num(it.weightKg, 3)} kgs)</i>` : ''}`
};
const rateCols = [
  { head: 'Rate', width: '11%', align: 'right', value: (it) => (hasRate(it) ? num(it.rate) : '') },
  { head: 'per', width: '6%', value: (it) => esc(it.unit) },
  { head: 'Amount', width: '17%', align: 'right', value: (it) => (hasRate(it) ? `<b>${num(Number(it.qty || 0) * Number(it.rate || 0))}</b>` : '') }
];

const buildPage = (title, header, table, amount, jurisdiction) => `<!doctype html>
<html><head><meta charset="utf-8"><title>${title}</title>
<style>
  @page { size: A4; margin: 10mm; }
  body { font-family: Arial, Helvetica, sans-serif; font-size: 11px; margin: 0; color: #000; }
  h1 { text-align: center; font-size: 14px; margin: 0 0 6px; }
  table { width: 100%; border-collapse: collapse; table-layout: fixed; }
  td, th { border: 1px solid #555; padding: 3px 5px; vertical-align: top; overflow-wrap: break-word; }
  th { font-weight: normal; }
  .head td.wrap { padding: 0; }
  .head td.wrap > div { padding: 4px 6px; border-bottom: 1px solid #555; }
  .head td.wrap > div:last-child { border-bottom: 0; }
  .meta td { height: 26px; border-width: 0 0 1px 1px; }
  .meta td:first-child { border-left: 0; }
  .items { height: 130mm; }
  .items tbody td { border-top: 0; border-bottom: 0; }
  .items tr.item { height: 1px; }
  .items tbody tr.total td { border-top: 1px solid #555; border-bottom: 1px solid #555; height: 20px; }
  .note { display: inline-block; padding-left: 12px; white-space: pre-line; }
  .foot { border: 1px solid #555; border-top: 0; padding: 4px 6px; }
  .sign { width: 50%; margin-left: auto; border-left: 1px solid #555; text-align: right; padding: 4px; height: 55px; position: relative; }
  .sign span { position: absolute; right: 4px; bottom: 4px; }
  .center { text-align: center; margin-top: 4px; }
</style></head><body>
  <h1>${title}</h1>
  ${header}
  ${table}
  <div class="foot">
    <div style="float:right">E. &amp; O.E</div>
    Amount Chargeable (in words)<br><b>${amount === null ? '' : amountInWords(amount)}</b><br><br><br>
    Company's PAN : <b>${COMPANY.pan}</b>
  </div>
  <div class="foot" style="padding:0">
    <div class="sign"><b>for ${COMPANY.name}</b><span>Authorised Signatory</span></div>
  </div>
  ${jurisdiction ? '<div class="center">SUBJECT TO NASHIK JURISDICTION</div>' : ''}
  <div class="center">This is a Computer Generated Document</div>
</body></html>`;

const header = (leftBlocks, metaRows) => `
  <table class="head"><tr>
    <td class="wrap" style="width:55%">${leftBlocks.map((b) => `<div>${b}</div>`).join('')}</td>
    <td class="wrap"><table class="meta">${metaRows.map((r) => `<tr>${r}</tr>`).join('')}</table></td>
  </tr></table>`;

// data = { challanNo, date, ewayBillNo, referenceNo, orderNo, orderDate, dispatchedThrough,
//          destination, vehicleNo, processType, party, items: [{ name, note, hsn, qty, unit, weightKg, rate }] }
const deliveryChallanHtml = (d) => {
  const items = d.items || [];
  const t = totalsFor(items);
  return buildPage('Delivery Challan', header(
    [companyBlock(), partyBlock('Dispatch To', d.party), partyBlock('Party', d.party)],
    [
      cell('Challan No.', d.challanNo) + cell('e-Way Bill No.', d.ewayBillNo) + cell('Dated', fmtDate(d.date)),
      cell('Reference No. &amp; Date', d.referenceNo, 2) + cell('Mode/Terms of Payment', d.paymentTerms),
      cell("Buyer's Order No.", d.orderNo, 2) + cell('Dated', fmtDate(d.orderDate)),
      cell('Dispatch Doc No.', d.dispatchDocNo, 2) + cell('Other References', d.otherRef),
      cell('Dispatched through', d.dispatchedThrough, 2) + cell('Destination', d.destination),
      cell('Date &amp; Time of Issue', d.issueDateTime, 2) + cell('Motor Vehicle No.', d.vehicleNo),
      cell('Nature of Processing', d.processType, 2) + cell('Duration of Process', d.duration)
    ]
  ), itemsTable([slCol, descCol('37%'), hsnCol, qtyCol, ...rateCols], items, t.cells), t.amount, true);
};

// Hidden frame se print, taaki pop-up blocker na roke
const openPrint = (html) => {
  const frame = document.createElement('iframe');
  frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
  frame.onload = () => {
    frame.contentWindow.onafterprint = () => frame.remove();
    frame.contentWindow.focus();
    frame.contentWindow.print();
  };
  frame.srcdoc = html;
  document.body.appendChild(frame);
};

// Supplier / job worker record se party details
const toParty = (s, name) => ({
  name: name || s?.name || '',
  address: typeof s?.address === 'string' ? s.address : '',
  gstin: s?.gstin || s?.gstNo || s?.gstNumber || '',
  state: typeof s?.state === 'string' ? s.state : ''
});

const printDeliveryChallan = (d) => openPrint(deliveryChallanHtml(d));

const printChallan = (row) => {
  printDeliveryChallan({
    challanNo: row.challanNo,
    date: row.date,
    vehicleNo: row.vehicleNo,
    processType: nameOf(row.processType),
    party: toParty(row.jobWorker, nameOf(row.jobWorker)),
    items: (row.items || []).map((i) => ({
      name: [goodsName(i.goods), i.goods?.goodsNo].filter(Boolean).join(' / '),
      note: [nameOf(row.processType), row.remarks].filter(Boolean).join('\n'),
      qty: i.qty,
      unit: uomOf(i.goods?.uom)
    }))
  });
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
  const setItem = (index, patch) =>
    setForm((prev) => ({
      ...prev,
      items: prev.items.map((x, n) => (n === index ? { ...x, ...patch } : x))
    }));

  // SFG select karte hi available quantity bhar do (user change kar sakta hai)
  const pickGoods = (index, goodsId) => {
    const qty = availableOf(sfg.find((g) => g._id === goodsId));
    setItem(index, { goods: goodsId, qty: qty > 0 ? qty : '' });
  };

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

  const handleDelete = async (row) => {
    setOpenActionId(null);
    if (!window.confirm(`Are you sure you want to delete ${row.challanNo}?`)) return;
    try {
      await axios.delete(`${url}/${row._id}`, config);
      // If this was the only row on the page, go to the previous page
      if (rows.length === 1 && page > 1) setPage(page - 1);
      else fetchData();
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
                      {['Draft', 'Cancelled'].includes(row.status) && (
                        <button className={`${menuItem} text-red-600`} onClick={() => handleDelete(row)}>Delete</button>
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
                    <div key={index}>
                      <div className="flex flex-wrap items-end gap-3">
                        <div className="flex-1 min-w-[220px]">
                          <Field label="SFG *">
                            <select required value={item.goods} onChange={(e) => pickGoods(index, e.target.value)} className={inputClass}>
                              <option value="">Select</option>
                              {sfg.map((g) => (
                                <option key={g._id} value={g._id}>{g.goodsNo} - {goodsName(g)} (Available: {availableOf(g)})</option>
                              ))}
                            </select>
                          </Field>
                        </div>
                        <div className="w-36">
                          <Field label="Quantity *">
                            <input type="number" required min="0.001" step="any" max={readOnly || !picked ? undefined : availableOf(picked)} value={item.qty} onChange={(e) => setItem(index, { qty: e.target.value })} className={inputClass} />
                          </Field>
                        </div>
                        {!readOnly && form.items.length > 1 && (
                          <button type="button" onClick={() => setValue('items', form.items.filter((_, n) => n !== index))} className="h-[46px] px-3 text-red-600 text-sm">Remove</button>
                        )}
                      </div>
                      {!readOnly && picked && availableOf(picked) === 0 && (
                        <p className="mt-1 text-xs text-red-600">No quantity is available in {picked.goodsNo}. Select another SFG.</p>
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




// import React, { useState, useEffect } from 'react';
// import { createPortal } from 'react-dom';
// import axios from 'axios';
// import BASE_URL from '../../../config/Config';

// const FONT = { fontFamily: 'Roboto, Helvetica, Arial, sans-serif' };
// const today = () => new Date().toLocaleDateString('en-CA');
// const idOf = (v) => v?._id || v || '';
// const EMPTY_ITEM = { goods: '', qty: '' };
// const EMPTY_FORM = {
//   date: '', jobWorker: '', processType: '', vehicleNo: '',
//   expectedReturnDate: '', remarks: '', items: [EMPTY_ITEM]
// };

// const inputClass = 'w-full h-[46px] border border-gray-300 rounded-lg px-3 text-sm bg-white focus:outline-none focus:border-[#0A5C60] focus:ring-2 focus:ring-[#0A5C60]/15 disabled:bg-gray-100';
// const filterClass = 'h-[45px] px-3 text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:border-[#0A5C60]';
// const primaryBtn = 'bg-[#063C3F] text-white rounded-lg text-sm font-semibold hover:bg-[#0A5C60] transition';
// const STATUS_CLASS = {
//   Draft: 'bg-yellow-100 text-yellow-700',
//   Posted: 'bg-green-100 text-green-700',
//   Cancelled: 'bg-red-100 text-red-700'
// };

// // Alag-alag models mein naam alag field mein ho sakta hai
// const nameOf = (o) =>
//   o?.processName || o?.name || o?.productName || o?.itemName || o?.title || '';
// const uomOf = (u) =>
//   u?.code || u?.symbol || u?.shortName || u?.unitCode || u?.name || '';
// const goodsName = (g) => nameOf(g?.product) || nameOf(g) || g?.goodsNo || '-';

// const formatDate = (d) => (d ? new Date(d).toLocaleDateString('en-GB') : '-');
// // ===== Print format =====
// const COMPANY = {
//   name: 'Suyash Enterprises- Nashik',
//   lines: ['Plant 1-W-222,Plant II - E-112,', 'MIDC,Ambad,', 'Nashik-422010'],
//   email: 'suyashents@gmail.com',
//   gstin: '27AAJFS0232P1ZW',
//   state: 'Maharashtra, Code : 27',
//   pan: 'AAJFS0232P'
// };

// const esc = (v) => String(v ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// const num = (v, d = 2) => Number(v || 0).toLocaleString('en-IN', { minimumFractionDigits: d, maximumFractionDigits: d });
// const qtyText = (q, unit) => `${num(q, /^kg/i.test(unit || '') ? 3 : 1)} ${esc(unit)}`;
// const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
// const fmtDate = (d) => {
//   if (!d) return '';
//   const x = new Date(d);
//   return `${x.getDate()}-${MONTHS[x.getMonth()]}-${String(x.getFullYear()).slice(-2)}`;
// };

// const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
// const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
// const words = (n) => {
//   if (n < 20) return ONES[n];
//   if (n < 100) return `${TENS[Math.floor(n / 10)]} ${ONES[n % 10]}`.trim();
//   for (const [size, name] of [[10000000, 'Crore'], [100000, 'Lakh'], [1000, 'Thousand'], [100, 'Hundred']]) {
//     if (n >= size) return `${words(Math.floor(n / size))} ${name} ${words(n % size)}`.trim();
//   }
//   return '';
// };
// const amountInWords = (amount) => {
//   const total = Math.round(Number(amount || 0) * 100);
//   const rs = Math.floor(total / 100);
//   const p = total % 100;
//   return `INR ${words(rs) || 'Zero'}${p ? ` and ${words(p)} Paise` : ''} Only`;
// };

// const companyBlock = (title, withEmail) => `
//   ${title ? `<div>${title}</div>` : ''}
//   <b>${COMPANY.name}</b><br>${COMPANY.lines.join('<br>')}<br>
//   ${withEmail ? `e-mail : ${COMPANY.email}<br>` : ''}
//   GSTIN/UIN: ${COMPANY.gstin}<br>State Name : ${COMPANY.state}`;

// // party = { name, address, gstin, state }
// const partyBlock = (title, p = {}) => `
//   <div>${title}</div><b>${esc(p.name)}</b><br>
//   ${p.address ? `${esc(p.address)}<br>` : ''}
//   GSTIN/UIN : ${esc(p.gstin)}<br>State Name : ${esc(p.state)}`;

// const cell = (label, value, span = 1) =>
//   `<td colspan="${span}">${label}<br><b>${esc(value) || '&nbsp;'}</b></td>`;

// const itemsTable = (columns, items, totals, tax = 0) => `
//   <table class="items">
//     <colgroup>${columns.map((c) => `<col style="width:${c.width}">`).join('')}</colgroup>
//     <thead><tr>${columns.map((c) => `<th>${c.head}</th>`).join('')}</tr></thead>
//     <tbody>
//       ${items.map((it, i) => `<tr class="item">${columns.map((c) => `<td style="text-align:${c.align || 'left'}">${c.value(it, i)}</td>`).join('')}</tr>`).join('')}
//       ${tax > 0 ? `<tr class="item">${columns.map((c) => `<td style="text-align:right">${c.head === 'Description of Goods' ? 'Tax' : c.head === 'Amount' ? `<b>${num(tax)}</b>` : ''}</td>`).join('')}</tr>` : ''}
//       <tr class="filler">${columns.map(() => '<td></td>').join('')}</tr>
//       <tr class="total">${columns.map((c) => `<td style="text-align:right">${totals[c.head] || ''}</td>`).join('')}</tr>
//     </tbody>
//   </table>`;

// // Items ki unit alag ho toh total quantity khali rahegi
// const hasRate = (it) => it.rate !== undefined && it.rate !== '';

// const totalsFor = (items, tax = 0) => {
//   const amount = items.some(hasRate)
//     ? items.reduce((s, it) => s + Number(it.qty || 0) * Number(it.rate || 0), 0) + tax
//     : null;
//   const qty = items.reduce((s, it) => s + Number(it.qty || 0), 0);
//   const sameUnit = items.length && items.every((it) => it.unit === items[0].unit);
//   return {
//     amount,
//     cells: {
//       'Description of Goods': 'Total',
//       Quantity: sameUnit ? `<b>${qtyText(qty, items[0].unit)}</b>` : '',
//       Amount: amount === null ? '' : `<b style="font-size:13px">Rs. ${num(amount)}</b>`
//     }
//   };
// };

// const slCol = { head: 'Sl No.', width: '5%', align: 'center', value: (it, i) => i + 1 };
// const descCol = (width) => ({
//   head: 'Description of Goods', width,
//   value: (it) => `<b>${esc(it.name)}</b>${it.note ? `<br><i class="note">${esc(it.note)}</i>` : ''}`
// });
// const hsnCol = { head: 'HSN/SAC', width: '10%', value: (it) => esc(it.hsn) };
// const qtyCol = {
//   head: 'Quantity', width: '14%', align: 'right',
//   value: (it) => `<b>${qtyText(it.qty, it.unit)}</b>${it.weightKg ? `<br><i>(${num(it.weightKg, 3)} kgs)</i>` : ''}`
// };
// const rateCols = [
//   { head: 'Rate', width: '11%', align: 'right', value: (it) => (hasRate(it) ? num(it.rate) : '') },
//   { head: 'per', width: '6%', value: (it) => esc(it.unit) },
//   { head: 'Amount', width: '17%', align: 'right', value: (it) => (hasRate(it) ? `<b>${num(Number(it.qty || 0) * Number(it.rate || 0))}</b>` : '') }
// ];

// const buildPage = (title, header, table, amount, jurisdiction) => `<!doctype html>
// <html><head><meta charset="utf-8"><title>${title}</title>
// <style>
//   @page { size: A4; margin: 10mm; }
//   body { font-family: Arial, Helvetica, sans-serif; font-size: 11px; margin: 0; color: #000; }
//   h1 { text-align: center; font-size: 14px; margin: 0 0 6px; }
//   table { width: 100%; border-collapse: collapse; table-layout: fixed; }
//   td, th { border: 1px solid #555; padding: 3px 5px; vertical-align: top; overflow-wrap: break-word; }
//   th { font-weight: normal; }
//   .head td.wrap { padding: 0; }
//   .head td.wrap > div { padding: 4px 6px; border-bottom: 1px solid #555; }
//   .head td.wrap > div:last-child { border-bottom: 0; }
//   .meta td { height: 26px; border-width: 0 0 1px 1px; }
//   .meta td:first-child { border-left: 0; }
//   .items { height: 130mm; }
//   .items tbody td { border-top: 0; border-bottom: 0; }
//   .items tr.item { height: 1px; }
//   .items tbody tr.total td { border-top: 1px solid #555; border-bottom: 1px solid #555; height: 20px; }
//   .note { display: inline-block; padding-left: 12px; white-space: pre-line; }
//   .foot { border: 1px solid #555; border-top: 0; padding: 4px 6px; }
//   .sign { width: 50%; margin-left: auto; border-left: 1px solid #555; text-align: right; padding: 4px; height: 55px; position: relative; }
//   .sign span { position: absolute; right: 4px; bottom: 4px; }
//   .center { text-align: center; margin-top: 4px; }
// </style></head><body>
//   <h1>${title}</h1>
//   ${header}
//   ${table}
//   <div class="foot">
//     <div style="float:right">E. &amp; O.E</div>
//     Amount Chargeable (in words)<br><b>${amount === null ? '' : amountInWords(amount)}</b><br><br><br>
//     Company's PAN : <b>${COMPANY.pan}</b>
//   </div>
//   <div class="foot" style="padding:0">
//     <div class="sign"><b>for ${COMPANY.name}</b><span>Authorised Signatory</span></div>
//   </div>
//   ${jurisdiction ? '<div class="center">SUBJECT TO NASHIK JURISDICTION</div>' : ''}
//   <div class="center">This is a Computer Generated Document</div>
// </body></html>`;

// const header = (leftBlocks, metaRows) => `
//   <table class="head"><tr>
//     <td class="wrap" style="width:55%">${leftBlocks.map((b) => `<div>${b}</div>`).join('')}</td>
//     <td class="wrap"><table class="meta">${metaRows.map((r) => `<tr>${r}</tr>`).join('')}</table></td>
//   </tr></table>`;

// // data = { challanNo, date, ewayBillNo, referenceNo, orderNo, orderDate, dispatchedThrough,
// //          destination, vehicleNo, processType, party, items: [{ name, note, hsn, qty, unit, weightKg, rate }] }
// const deliveryChallanHtml = (d) => {
//   const items = d.items || [];
//   const t = totalsFor(items);
//   return buildPage('Delivery Challan', header(
//     [companyBlock(), partyBlock('Dispatch To', d.party), partyBlock('Party', d.party)],
//     [
//       cell('Challan No.', d.challanNo) + cell('e-Way Bill No.', d.ewayBillNo) + cell('Dated', fmtDate(d.date)),
//       cell('Reference No. &amp; Date', d.referenceNo, 2) + cell('Mode/Terms of Payment', d.paymentTerms),
//       cell("Buyer's Order No.", d.orderNo, 2) + cell('Dated', fmtDate(d.orderDate)),
//       cell('Dispatch Doc No.', d.dispatchDocNo, 2) + cell('Other References', d.otherRef),
//       cell('Dispatched through', d.dispatchedThrough, 2) + cell('Destination', d.destination),
//       cell('Date &amp; Time of Issue', d.issueDateTime, 2) + cell('Motor Vehicle No.', d.vehicleNo),
//       cell('Nature of Processing', d.processType, 2) + cell('Duration of Process', d.duration)
//     ]
//   ), itemsTable([slCol, descCol('37%'), hsnCol, qtyCol, ...rateCols], items, t.cells), t.amount, true);
// };

// // Hidden frame se print, taaki pop-up blocker na roke
// const openPrint = (html) => {
//   const frame = document.createElement('iframe');
//   frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
//   frame.onload = () => {
//     frame.contentWindow.onafterprint = () => frame.remove();
//     frame.contentWindow.focus();
//     frame.contentWindow.print();
//   };
//   frame.srcdoc = html;
//   document.body.appendChild(frame);
// };

// // Supplier / job worker record se party details
// const toParty = (s, name) => ({
//   name: name || s?.name || '',
//   address: typeof s?.address === 'string' ? s.address : '',
//   gstin: s?.gstin || s?.gstNo || s?.gstNumber || '',
//   state: typeof s?.state === 'string' ? s.state : ''
// });

// const printDeliveryChallan = (d) => openPrint(deliveryChallanHtml(d));

// const printChallan = (row) => {
//   printDeliveryChallan({
//     challanNo: row.challanNo,
//     date: row.date,
//     vehicleNo: row.vehicleNo,
//     processType: nameOf(row.processType),
//     party: toParty(row.jobWorker, nameOf(row.jobWorker)),
//     items: (row.items || []).map((i) => ({
//       name: [goodsName(i.goods), i.goods?.goodsNo].filter(Boolean).join(' / '),
//       note: [nameOf(row.processType), row.remarks].filter(Boolean).join('\n'),
//       qty: i.qty,
//       unit: uomOf(i.goods?.uom)
//     }))
//   });
// };

// const Field = ({ label, children }) => (
//   <label className="block text-sm font-medium text-gray-700">
//     <span className="block mb-1.5">{label}</span>
//     {children}
//   </label>
// );

// const JobWorkOutChallan = () => {
//   const [rows, setRows] = useState([]);
//   const [total, setTotal] = useState(0);
//   const [search, setSearch] = useState('');
//   const [status, setStatus] = useState('');
//   const [page, setPage] = useState(1);
//   const [limit, setLimit] = useState(5);
//   const [refs, setRefs] = useState({ workers: [], processes: [] });
//   const [sfg, setSfg] = useState([]);
//   const [form, setForm] = useState(EMPTY_FORM);
//   const [showModal, setShowModal] = useState(false);
//   const [editId, setEditId] = useState(null);
//   const [readOnly, setReadOnly] = useState(false);
//   const [openActionId, setOpenActionId] = useState(null);

//   const config = { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } };
//   const api = `${BASE_URL}/api/order-flow`;
//   const url = `${api}/job-work-out`;
//   const totalPages = Math.max(1, Math.ceil(total / limit));
//   const showError = (err) => alert(err.response?.data?.message || err.message);

//   const getList = async (path, params) => {
//     try {
//       const res = await axios.get(`${api}/${path}`, { ...config, params });
//       return res.data.data || [];
//     } catch (err) {
//       console.error(path, err.response?.data?.message || err.message);
//       return [];
//     }
//   };

//   const fetchData = async () => {
//     try {
//       const res = await axios.get(url, { ...config, params: { page, limit, search, status } });
//       setRows(res.data.data || []);
//       setTotal(res.data.total || 0);
//     } catch (err) {
//       showError(err);
//     }
//   };

//   useEffect(() => { fetchData(); }, [page, limit, search, status]);

//   useEffect(() => {
//     Promise.all([getList('supplier', { limit: 500 }), getList('process-type', { limit: 500 })])
//       .then(([workers, processes]) => setRefs({ workers, processes }));
//   }, []);

//   const openModal = async (row, view = false) => {
//     setOpenActionId(null);
//     setEditId(row?._id || null);
//     setReadOnly(view);
//     setSfg(await getList('job-work-out/sfg', row ? { exclude: row._id } : {}));
//     setForm(row ? {
//       date: row.date?.slice(0, 10) || today(),
//       jobWorker: idOf(row.jobWorker),
//       processType: idOf(row.processType),
//       vehicleNo: row.vehicleNo || '',
//       expectedReturnDate: row.expectedReturnDate?.slice(0, 10) || '',
//       remarks: row.remarks || '',
//       items: (row.items || []).map((i) => ({ goods: idOf(i.goods), qty: i.qty }))
//     } : { ...EMPTY_FORM, date: today() });
//     setShowModal(true);
//   };

//   const setValue = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));
//   const setItem = (index, key, value) =>
//     setValue('items', form.items.map((x, n) => (n === index ? { ...x, [key]: value } : x)));

//   const handleSubmit = async (e) => {
//     e.preventDefault();
//     const body = {
//       ...form,
//       expectedReturnDate: form.expectedReturnDate || null,
//       items: form.items.map((i) => ({ goods: i.goods, qty: Number(i.qty) }))
//     };
//     try {
//       if (editId) await axios.put(`${url}/${editId}`, body, config);
//       else await axios.post(url, body, config);
//       setShowModal(false);
//       fetchData();
//     } catch (err) {
//       showError(err);
//     }
//   };

//   const runAction = async (id, action, message) => {
//     setOpenActionId(null);
//     if (!window.confirm(message)) return;
//     try {
//       await axios.patch(`${url}/${id}/${action}`, {}, config);
//       fetchData();
//     } catch (err) {
//       showError(err);
//     }
//   };

//   const handleDelete = async (row) => {
//     setOpenActionId(null);
//     if (!window.confirm(`Are you sure you want to delete ${row.challanNo}?`)) return;
//     try {
//       await axios.delete(`${url}/${row._id}`, config);
//       // If this was the only row on the page, go to the previous page
//       if (rows.length === 1 && page > 1) setPage(page - 1);
//       else fetchData();
//     } catch (err) {
//       showError(err);
//     }
//   };

//   const menuItem = 'w-full text-left px-4 py-2.5 text-sm hover:bg-gray-50';

//   return (
//     <div className="p-6 bg-[#F8FFFC] min-h-screen" style={FONT}>
//       <h1 className="text-2xl font-bold text-[#151C26]">Job Work Out Challan</h1>
//       <p className="text-sm text-gray-600 mt-1 mb-6">Send Semi-Finished Goods outside for processing</p>

//       <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6 flex flex-wrap items-center gap-4">
//         <input
//           placeholder="Search by challan number..." value={search}
//           onChange={(e) => { setSearch(e.target.value); setPage(1); }}
//           className={`${filterClass} flex-1 max-w-xl`}
//         />
//         <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className={filterClass}>
//           <option value="">All Status</option>
//           {Object.keys(STATUS_CLASS).map((s) => <option key={s}>{s}</option>)}
//         </select>
//         <button onClick={() => openModal()} className={`${primaryBtn} px-6 h-[45px] ml-auto`}>+ Add Challan</button>
//       </div>

//       <div className="bg-white rounded-xl shadow-sm border border-gray-200">
//         <table className="w-full text-sm text-left">
//           <thead>
//             <tr className="bg-[#063C3F] text-white">
//               {['Challan No.', 'Date', 'Job Worker', 'Process', 'SFG Items', 'Status', 'Actions'].map((h) => (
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
//                 <td className="px-4 py-5 font-bold">{row.challanNo}</td>
//                 <td className="px-4 py-5">{new Date(row.date).toLocaleDateString('en-IN')}</td>
//                 <td className="px-4 py-5">{nameOf(row.jobWorker) || '-'}</td>
//                 <td className="px-4 py-5">{nameOf(row.processType) || '-'}</td>
//                 <td className="px-4 py-5">
//                   {(row.items || []).map((i) => (
//                     <div key={i._id}>{goodsName(i.goods)} - {i.qty} {uomOf(i.goods?.uom)}</div>
//                   ))}
//                 </td>
//                 <td className="px-4 py-5">
//                   <span className={`px-3 py-1 rounded-full text-xs font-medium ${STATUS_CLASS[row.status]}`}>{row.status}</span>
//                 </td>
//                 <td className="px-4 py-5 relative">
//                   <button aria-label="Actions" className="px-2 text-xl font-bold" onClick={() => setOpenActionId(openActionId === row._id ? null : row._id)}>⋮</button>
//                   {openActionId === row._id && (
//                     <div className="absolute right-4 top-14 w-40 bg-white rounded-lg shadow-lg border border-gray-200 z-50 py-1">
//                       <button className={menuItem} onClick={() => openModal(row, true)}>View Details</button>
//                       {row.status === 'Draft' && (
//                         <>
//                           <button className={menuItem} onClick={() => openModal(row)}>Edit</button>
//                           <button className={menuItem} onClick={() => runAction(row._id, 'post', 'Post this challan?')}>Post</button>
//                           <button className={`${menuItem} text-red-600`} onClick={() => runAction(row._id, 'cancel', 'Cancel this challan?')}>Cancel</button>
//                         </>
//                       )}
//                       {['Draft', 'Cancelled'].includes(row.status) && (
//                         <button className={`${menuItem} text-red-600`} onClick={() => handleDelete(row)}>Delete</button>
//                       )}
//                       {row.status === 'Posted' && (
//                         <button className={menuItem} onClick={() => { setOpenActionId(null); printChallan(row); }}>Print</button>
//                       )}
//                       {row.status === 'Posted' && !row.linked && (
//                         <button className={`${menuItem} text-red-600`} onClick={() => runAction(row._id, 'cancel', 'Cancel this challan?')}>Cancel</button>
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
//           <form onSubmit={handleSubmit} className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-full overflow-y-auto">
//             <div className="flex items-center justify-between px-6 py-4 border-b">
//               <h2 className="text-xl font-bold">{readOnly ? 'Challan Details' : editId ? 'Edit Challan' : 'Add New Challan'}</h2>
//               <button type="button" onClick={() => setShowModal(false)} className="text-2xl text-gray-400">×</button>
//             </div>

//             <fieldset disabled={readOnly} className="p-6 space-y-5">
//               <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
//                 <Field label="Date *">
//                   <input type="date" required value={form.date} onChange={(e) => setValue('date', e.target.value)} className={inputClass} />
//                 </Field>
//                 <Field label="Job Worker *">
//                   <select required value={form.jobWorker} onChange={(e) => setValue('jobWorker', e.target.value)} className={inputClass}>
//                     <option value="">Select</option>
//                     {refs.workers.map((w) => <option key={w._id} value={w._id}>{nameOf(w)}</option>)}
//                   </select>
//                 </Field>
//                 <Field label="Process Type *">
//                   <select required value={form.processType} onChange={(e) => setValue('processType', e.target.value)} className={inputClass}>
//                     <option value="">Select</option>
//                     {refs.processes
//                       .filter((p) => p.status !== 'Inactive' || p._id === form.processType)
//                       .map((p) => <option key={p._id} value={p._id}>{nameOf(p)}</option>)}
//                   </select>
//                 </Field>
//               </div>

//               <div className="space-y-3">
//                 <h3 className="text-sm font-bold text-[#0A5C60]">SFG Items</h3>
//                 {!readOnly && sfg.length === 0 && (
//                   <p className="text-sm text-gray-400">No posted SFG goods available</p>
//                 )}
//                 {form.items.map((item, index) => {
//                   const picked = sfg.find((g) => g._id === item.goods);
//                   return (
//                     <div key={index} className="flex flex-wrap items-end gap-3">
//                       <div className="flex-1 min-w-[220px]">
//                         <Field label="SFG *">
//                           <select required value={item.goods} onChange={(e) => setItem(index, 'goods', e.target.value)} className={inputClass}>
//                             <option value="">Select</option>
//                             {sfg.map((g) => (
//                               <option key={g._id} value={g._id}>{g.goodsNo} - {goodsName(g)} (Available: {g.availableQty})</option>
//                             ))}
//                           </select>
//                         </Field>
//                       </div>
//                       <div className="w-36">
//                         <Field label="Quantity *">
//                           <input type="number" required min="0.001" step="any" max={readOnly ? undefined : picked?.availableQty} value={item.qty} onChange={(e) => setItem(index, 'qty', e.target.value)} className={inputClass} />
//                         </Field>
//                       </div>
//                       {!readOnly && form.items.length > 1 && (
//                         <button type="button" onClick={() => setValue('items', form.items.filter((_, n) => n !== index))} className="h-[46px] px-3 text-red-600 text-sm">Remove</button>
//                       )}
//                     </div>
//                   );
//                 })}
//                 {!readOnly && (
//                   <button type="button" onClick={() => setValue('items', [...form.items, EMPTY_ITEM])} className="text-sm font-semibold text-[#0A5C60]">+ Add Item</button>
//                 )}
//               </div>

//               <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
//                 <Field label="Vehicle No.">
//                   <input value={form.vehicleNo} onChange={(e) => setValue('vehicleNo', e.target.value)} className={inputClass} />
//                 </Field>
//                 <Field label="Expected Return Date">
//                   <input type="date" min={form.date} value={form.expectedReturnDate} onChange={(e) => setValue('expectedReturnDate', e.target.value)} className={inputClass} />
//                 </Field>
//                 <Field label="Remarks">
//                   <input value={form.remarks} onChange={(e) => setValue('remarks', e.target.value)} className={inputClass} />
//                 </Field>
//               </div>
//             </fieldset>

//             <div className="flex justify-end gap-3 px-6 py-4 bg-gray-50 border-t">
//               <button type="button" onClick={() => setShowModal(false)} className="h-[44px] px-6 text-sm border border-gray-300 rounded-lg bg-white">
//                 {readOnly ? 'Close' : 'Cancel'}
//               </button>
//               {!readOnly && <button type="submit" className={`${primaryBtn} h-[44px] px-8`}>{editId ? 'Update' : 'Save'}</button>}
//             </div>
//           </form>
//         </div>,
//         document.body
//       )}
//     </div>
//   );
// };

// export default JobWorkOutChallan;