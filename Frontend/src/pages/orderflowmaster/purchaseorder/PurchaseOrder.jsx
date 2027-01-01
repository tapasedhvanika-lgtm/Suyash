import React, { useState, useEffect, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import axios from 'axios';
import BASE_URL from '../../../config/Config';

const API = `${BASE_URL}/api/order-flow/tx/purchase-order`;
const SUPPLIER_API = `${BASE_URL}/api/order-flow/supplier`;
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
const COLUMNS = [['PO No', '10%'], ['Date', '11%'], ['Requisition', '12%'], ['Supplier', '22%'], ['Delivery Date', '13%'], ['Total', '11%'], ['Status', '12%'], ['Actions', '9%']];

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

// ===== Add new supplier (inside the Purchase Order form) =====
// [key, label, max length]
const SUPPLIER_FIELDS = [
  ['code', 'Supplier code *', 30],
  ['name', 'Supplier name *', 100],
  ['address', 'Address *', 250],
  ['contactPerson', 'Contact person', 50],
  ['contactNumber', 'Mobile number', 10],
  ['email', 'Email', 100],
  ['gstin', 'GSTIN', 15],
  ['pan', 'PAN', 10],
  ['pincode', 'Pincode', 6],
  ['city', 'City', 50],
  ['state', 'State', 50]
];

// A <form> cannot be inside another <form>, so this uses a div and a button
const SupplierQuickAdd = ({ onSaved, onClose }) => {
  const [data, setData] = useState({});
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (saving) return;
    if (!data.code?.trim() || !data.name?.trim() || !data.address?.trim()) {
      setError('Enter supplier code, name and address');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const res = await axios.post(
        SUPPLIER_API,
        { ...data, stateCode: data.gstin?.trim().slice(0, 2) || '', type: 'Supplier', status: 'Active' },
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
      );
      onSaved(res.data.data);
    } catch (e) {
      setError(msg(e));
      setSaving(false);
    }
  };

  // Enter saves the supplier, not the purchase order
  const onKeyDown = (e) => {
    if (e.key === 'Enter' && e.target.tagName === 'INPUT') {
      e.preventDefault();
      save();
    }
  };

  return (
    <div className="border border-gray-200 rounded-lg p-4 bg-gray-50" onKeyDown={onKeyDown}>
      <h3 className="font-bold text-[#151C26] mb-3">New Supplier</h3>
      {error && <p role="alert" className="mb-3 p-3 rounded-lg bg-red-50 text-red-800 text-sm">{error}</p>}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {SUPPLIER_FIELDS.map(([key, label, max]) => (
          <Field key={key} label={label}>
            <input className={input} maxLength={max} value={data[key] || ''}
              onChange={(e) => setData((d) => ({ ...d, [key]: e.target.value }))} />
          </Field>
        ))}
      </div>
      <div className="flex justify-end gap-3 mt-4">
        <button type="button" className={plain} onClick={onClose}>Cancel</button>
        <button type="button" className={primary} disabled={saving} onClick={save}>{saving ? 'Saving...' : 'Save supplier'}</button>
      </div>
    </div>
  );
};

const Dialog = ({ title, wide, extraWide, children }) => createPortal(
  <div className="fixed inset-0 z-[9999] bg-black/50 flex items-center justify-center p-4" style={font}>
    <div role="dialog" aria-modal="true" aria-label={title} className={`bg-white rounded-2xl shadow-2xl w-full ${extraWide ? 'max-w-5xl' : wide ? 'max-w-3xl' : 'max-w-md'} max-h-full flex flex-col overflow-hidden`}>
      <h2 className="bg-[#063C3F] text-white text-xl font-bold px-8 py-5 shrink-0">{title}</h2>
      <div className="px-8 py-5 overflow-y-auto">{children}</div>
    </div>
  </div>,
  document.body
);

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

// data = { voucherNo, date, paymentTerms, referenceNo, dispatchedThrough, destination,
//          deliveryTerms, supplier, items: [{ name, note, hsn, dueOn, qty, unit, rate }] }
const purchaseOrderHtml = (d) => {
  const items = d.items || [];
  const tax = Number(d.tax || 0);
  const t = totalsFor(items, tax);
  return buildPage('PURCHASE ORDER', header(
    [companyBlock('Invoice To'), companyBlock('Consignee (Ship to)', true), partyBlock('Supplier (Bill from)', d.supplier)],
    [
      cell('Voucher No.', d.voucherNo) + cell('Dated', fmtDate(d.date)),
      cell('', '') + cell('Mode/Terms of Payment', d.paymentTerms),
      cell('Reference No. &amp; Date', d.referenceNo) + cell('Other References', d.otherRef),
      cell('Dispatched through', d.dispatchedThrough) + cell('Destination', d.destination),
      cell('Terms of Delivery', d.deliveryTerms, 2)
    ]
  ), itemsTable([
    slCol, descCol('32%'), { ...hsnCol, width: '9%' },
    { head: 'Due on', width: '8%', value: (it) => esc(it.dueOn) },
    qtyCol, ...rateCols.map((c, i) => ({ ...c, width: ['10%', '5%', '17%'][i] }))
  ], items, t.cells, tax), t.amount, false);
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

const printPurchaseOrder = (d) => openPrint(purchaseOrderHtml(d));

// Client wale format mein purchase order print
const printOrder = (po, units, supplier) => {
  const sub = po.items.reduce((t, i) => t + i.qty * i.rate, 0);
  printPurchaseOrder({
    voucherNo: po.docNo,
    referenceNo: po.docNo,
    date: po.date,
    supplier: { ...toParty(supplier, po.supplierName), address: po.supplierAddress || supplier?.address || '' },
    tax: Math.round((po.total - sub) * 100) / 100,
    items: po.items.map((i) => ({
      name: i.itemName,
      dueOn: fmtDate(po.deliveryDate),
      qty: i.qty,
      unit: units?.[i.itemId] || '',
      rate: i.rate
    }))
  });
};

export default function PurchaseOrder() {
  const [query, setQuery] = useState({ search: '', status: '', page: 1, limit: PAGE_SIZES[0] });
  const [searchText, setSearchText] = useState('');
  const [loading, setLoading] = useState(true);
  const latest = useRef(0);
  const [list, setList] = useState({ data: [], total: 0, totalPages: 1 });
  const [options, setOptions] = useState({ requisitions: [], suppliers: [], taxes: [], units: {} });
  const [form, setForm] = useState(null);
  const [view, setView] = useState(null);
  const [menu, setMenu] = useState(null);
  const [statusBox, setStatusBox] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [addSupplier, setAddSupplier] = useState(false);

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
    setAddSupplier(false);
    try {
      // poId keeps this order's own quantity available while editing
      setOptions(await api('/lookups', 'GET', undefined, row ? { poId: row._id } : undefined));
      setForm(row ? { ...row } : { date: new Date().toLocaleDateString('en-CA'), items: [] });
    } catch (e) { setError(msg(e)); }
  };
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const setItem = (n, patch) => set({ items: form.items.map((r, i) => (i === n ? { ...r, ...patch } : r)) });
  const close = () => { setForm(null); setStatusBox(null); setError(''); setAddSupplier(false); };

  // Select the supplier that was just added
  const supplierSaved = (s) => {
    setAddSupplier(false);
    setOptions((o) => ({ ...o, suppliers: [...o.suppliers, s] }));
    set({ supplierId: s._id });
  };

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
    if (window.confirm(`Post ${row.docNo}?`)) send(() => api(`/${row._id}/status`, 'PATCH', { status: 'Confirmed' }));
  };
  const print = async (row) => {
    try {
      const { units, suppliers } = await api('/lookups');
      printOrder(row, units, suppliers?.find((s) => s._id === row.supplierId));
    } catch (e) { setError(msg(e)); }
  };
  const cannotEdit = (row) => row.status === 'Cancelled' || (row.status === 'Confirmed' && row.locked);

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
          value={searchText} onChange={(e) => setSearchText(e.target.value)} />
        <select className={`${input} !w-auto`} aria-label="Filter by status" value={query.status}
          onChange={(e) => setQuery({ ...query, status: e.target.value, page: 1 })}>
          <option value="">All Status</option>
          {Object.keys(NEXT).map((s) => <option key={s}>{s}</option>)}
        </select>
        <button className={`${primary} ml-auto`} onClick={() => open()}>+ Add Purchase Order</button>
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
                <td className="px-4">{day(r.deliveryDate)}</td>
                <td className="px-4">{(r.total || 0).toFixed(2)}</td>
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
            <button className={item} disabled={cannotEdit(menu.row)}
              title={menu.row.status === 'Confirmed' && menu.row.locked ? 'A receipt exists for this order' : undefined}
              onClick={() => pick(open)}>Edit</button>
            <button className={item} disabled={menu.row.status !== 'Draft'} onClick={() => pick(post)}>Post</button>
            <button className={item} disabled={!NEXT[menu.row.status].length} onClick={() => pick((row) => setStatusBox({ row, status: '' }))}>Update Status</button>
            <button className={item} onClick={() => pick(print)}>Print</button>
            <button className={`${item} text-red-700`} disabled={menu.row.status === 'Confirmed'} onClick={() => pick(remove)}>Delete</button>
          </div>
        </>,
        document.body
      )}

      {view && (
        <Dialog title="Purchase Order Details" wide>
          {[['PO No', view.docNo], ['Date', day(view.date)], ['Requisition', view.sourceNo], ['Sales Order', view.salesOrderNo], ['Supplier', view.supplierName], ['Address', view.supplierAddress],
            ['Delivery Date', day(view.deliveryDate)], ['Status', view.status], ['Remarks', view.remarks]].map(([label, value]) => (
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
        <Dialog title={form.docNo ? `Edit ${form.docNo}` : 'New Purchase Order'} extraWide>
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
              <div className="flex items-end gap-2">
                <div className="flex-1 min-w-0">
                  <Field label="Supplier *">
                    <select required className={input} value={form.supplierId || ''} onChange={(e) => set({ supplierId: e.target.value })}>
                      <option value="">Select</option>
                      {form.supplierId && !supplier && <option value={form.supplierId}>{form.supplierName}</option>}
                      {options.suppliers.map((x) => <option key={x._id} value={x._id}>{x.name}</option>)}
                    </select>
                  </Field>
                </div>
                <button type="button" className={`${plain} whitespace-nowrap`} onClick={() => { setError(''); setAddSupplier(!addSupplier); }}>
                  {addSupplier ? '× Cancel' : '+ Add New'}
                </button>
              </div>
              <Field label="Supplier address"><input readOnly className={input} value={supplier?.address || (form.supplierId ? form.supplierAddress : '') || ''} /></Field>
              {addSupplier && (
                <div className="md:col-span-2">
                  <SupplierQuickAdd onSaved={supplierSaved} onClose={() => setAddSupplier(false)} />
                </div>
              )}
            </div>

            <h3 className="font-bold text-[#151C26] mt-6 mb-2">Items</h3>
            <div className="overflow-x-auto border border-gray-200 rounded-lg">
              <table className="w-full min-w-[820px] table-fixed text-sm">
                <colgroup>{['22%', '13%', '13%', '7%', '12%', '12%', '15%', '6%'].map((width, n) => <col key={n} style={{ width }} />)}</colgroup>
                <thead className="bg-gray-50 text-gray-500">
                  <tr>
                    {['Raw material', 'Quantity', 'Rate', 'Unit', 'Tax %'].map((h) => <th key={h} className="px-2 py-2.5 font-medium text-left">{h}</th>)}
                    <th className="px-2 py-2.5 font-medium text-right">Tax Amt</th>
                    <th className="px-2 py-2.5 font-medium text-right">Amount</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {form.items.length === 0 && <tr><td colSpan={8} className="p-5 text-center text-gray-400">Select a requisition to add materials</td></tr>}
                  {form.items.map((r, n) => (
                    <tr key={n} className="border-t border-gray-200">
                      <td className="p-2 break-words">{r.itemName}</td>
                      {[['qty', 0.001], ['rate', 0]].map(([key, min]) => (
                        <td key={key} className="p-2"><input type="number" required min={min} step="any" aria-label={key} className={input} value={r[key]} onChange={(e) => setItem(n, { [key]: e.target.value })} /></td>
                      ))}
                      <td className="p-2 text-gray-500">{options.units?.[r.itemId] || '-'}</td>
                      <td className="p-2">
                        <select required aria-label="Tax %" className={input} value={r.taxPercent} onChange={(e) => setItem(n, { taxPercent: e.target.value })}>
                          <option value="">Select</option>
                          {[...new Set([...(options.taxes || []).map((t) => t.rate), ...(r.taxPercent === '' ? [] : [Number(r.taxPercent)])])].map((rate) => (
                            <option key={rate} value={rate}>{rate}%</option>
                          ))}
                        </select>
                      </td>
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
              {form.status !== 'Confirmed' && <>
                <button type="submit" value="Draft" disabled={busy || addSupplier} className={plain}>Save as draft</button>
                <button type="submit" value="Confirmed" disabled={busy || addSupplier} className={primary}>Post</button>
              </>}
              {form.status === 'Confirmed' && <button type="submit" value="Confirmed" disabled={busy || addSupplier} className={primary}>Save changes</button>}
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

// const API = `${BASE_URL}/api/order-flow/tx/purchase-order`;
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
// const COLUMNS = [['PO No', '10%'], ['Date', '11%'], ['Requisition', '12%'], ['Supplier', '22%'], ['Delivery Date', '13%'], ['Total', '11%'], ['Status', '12%'], ['Actions', '9%']];

// // Rate, sub total, tax aur grand total
// const Totals = ({ items, total }) => {
//   const subTotal = items.reduce((t, i) => t + i.qty * i.rate, 0);
//   return (
//     <div className="ml-auto max-w-xs mt-4 mb-4 text-sm space-y-1.5">
//       {items.map((i, n) => (
//         <p key={n} className="flex justify-between gap-4">
//           <span className="text-gray-500">{items.length > 1 ? `Rate (item ${n + 1})` : 'Rate'}</span>
//           <span>{Number(i.rate).toFixed(2)} × {Number(i.qty)}</span>
//         </p>
//       ))}
//       <p className="flex justify-between"><span className="text-gray-500">Sub total</span><span>{subTotal.toFixed(2)}</span></p>
//       <p className="flex justify-between"><span className="text-gray-500">Tax</span><span>{(total - subTotal).toFixed(2)}</span></p>
//       <p className="flex justify-between font-bold text-base border-t border-gray-200 pt-2"><span>Grand total</span><span>{total.toFixed(2)}</span></p>
//     </div>
//   );
// };

// const Field = ({ label, children }) => (
//   <label className="block text-sm font-medium text-gray-700"><span className="block mb-1">{label}</span>{children}</label>
// );

// const Dialog = ({ title, wide, extraWide, children }) => createPortal(
//   <div className="fixed inset-0 z-[9999] bg-black/50 flex items-center justify-center p-4" style={font}>
//     <div role="dialog" aria-modal="true" aria-label={title} className={`bg-white rounded-2xl shadow-2xl w-full ${extraWide ? 'max-w-5xl' : wide ? 'max-w-3xl' : 'max-w-md'} max-h-full flex flex-col overflow-hidden`}>
//       <h2 className="bg-[#063C3F] text-white text-xl font-bold px-8 py-5 shrink-0">{title}</h2>
//       <div className="px-8 py-5 overflow-y-auto">{children}</div>
//     </div>
//   </div>,
//   document.body
// );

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

// // data = { voucherNo, date, paymentTerms, referenceNo, dispatchedThrough, destination,
// //          deliveryTerms, supplier, items: [{ name, note, hsn, dueOn, qty, unit, rate }] }
// const purchaseOrderHtml = (d) => {
//   const items = d.items || [];
//   const tax = Number(d.tax || 0);
//   const t = totalsFor(items, tax);
//   return buildPage('PURCHASE ORDER', header(
//     [companyBlock('Invoice To'), companyBlock('Consignee (Ship to)', true), partyBlock('Supplier (Bill from)', d.supplier)],
//     [
//       cell('Voucher No.', d.voucherNo) + cell('Dated', fmtDate(d.date)),
//       cell('', '') + cell('Mode/Terms of Payment', d.paymentTerms),
//       cell('Reference No. &amp; Date', d.referenceNo) + cell('Other References', d.otherRef),
//       cell('Dispatched through', d.dispatchedThrough) + cell('Destination', d.destination),
//       cell('Terms of Delivery', d.deliveryTerms, 2)
//     ]
//   ), itemsTable([
//     slCol, descCol('32%'), { ...hsnCol, width: '9%' },
//     { head: 'Due on', width: '8%', value: (it) => esc(it.dueOn) },
//     qtyCol, ...rateCols.map((c, i) => ({ ...c, width: ['10%', '5%', '17%'][i] }))
//   ], items, t.cells, tax), t.amount, false);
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

// const printPurchaseOrder = (d) => openPrint(purchaseOrderHtml(d));

// // Client wale format mein purchase order print
// const printOrder = (po, units, supplier) => {
//   const sub = po.items.reduce((t, i) => t + i.qty * i.rate, 0);
//   printPurchaseOrder({
//     voucherNo: po.docNo,
//     referenceNo: po.docNo,
//     date: po.date,
//     supplier: { ...toParty(supplier, po.supplierName), address: po.supplierAddress || supplier?.address || '' },
//     tax: Math.round((po.total - sub) * 100) / 100,
//     items: po.items.map((i) => ({
//       name: i.itemName,
//       dueOn: fmtDate(po.deliveryDate),
//       qty: i.qty,
//       unit: units?.[i.itemId] || '',
//       rate: i.rate
//     }))
//   });
// };

// export default function PurchaseOrder() {
//   const [query, setQuery] = useState({ search: '', status: '', page: 1, limit: PAGE_SIZES[0] });
//   const [searchText, setSearchText] = useState('');
//   const [loading, setLoading] = useState(true);
//   const latest = useRef(0);
//   const [list, setList] = useState({ data: [], total: 0, totalPages: 1 });
//   const [options, setOptions] = useState({ requisitions: [], suppliers: [], taxes: [], units: {} });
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
//       // poId keeps this order's own quantity available while editing
//       setOptions(await api('/lookups', 'GET', undefined, row ? { poId: row._id } : undefined));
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
//   const post = (row) => {
//     if (window.confirm(`Post ${row.docNo}?`)) send(() => api(`/${row._id}/status`, 'PATCH', { status: 'Confirmed' }));
//   };
//   const print = async (row) => {
//     try {
//       const { units, suppliers } = await api('/lookups');
//       printOrder(row, units, suppliers?.find((s) => s._id === row.supplierId));
//     } catch (e) { setError(msg(e)); }
//   };
//   const cannotEdit = (row) => row.status === 'Cancelled' || (row.status === 'Confirmed' && row.locked);

//   const supplier = options.suppliers.find((s) => s._id === form?.supplierId);
//   const total = (form?.items || []).reduce((t, r) => t + r.qty * r.rate * (1 + r.taxPercent / 100), 0);
//   // Selecting a requisition copies its remaining materials
//   const pickRequisition = (id) => {
//     const found = options.requisitions.find((r) => r._id === id);
//     set({ sourceId: id, items: (found?.items || []).map((i) => ({ ...i, rate: '', taxPercent: '' })) });
//   };
//   const alert = error && <p role="alert" className="mb-4 p-3 rounded-lg bg-red-50 text-red-800 text-sm">{error}</p>;

//   return (
//     <div className="p-6 bg-[#F8FFFC] min-h-screen" style={font}>
//       <h1 className="text-2xl font-bold text-[#151C26]">Purchase Order</h1>
//       <p className="text-sm text-gray-600 mt-1 mb-6">Order raw materials from a supplier against a requisition.</p>

//       <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6 flex flex-wrap gap-4">
//         <input className={`${input} flex-1 min-w-[240px] max-w-xl`} placeholder="Search by PO no., PR no. or supplier..."
//           value={searchText} onChange={(e) => setSearchText(e.target.value)} />
//         <select className={`${input} !w-auto`} aria-label="Filter by status" value={query.status}
//           onChange={(e) => setQuery({ ...query, status: e.target.value, page: 1 })}>
//           <option value="">All Status</option>
//           {Object.keys(NEXT).map((s) => <option key={s}>{s}</option>)}
//         </select>
//         <button className={`${primary} ml-auto`} onClick={() => open()}>+ Add Purchase Order</button>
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
//                 <td className="px-4">{day(r.deliveryDate)}</td>
//                 <td className="px-4">{(r.total || 0).toFixed(2)}</td>
//                 <td className="px-4"><span className={`px-3 py-1 rounded-full text-xs font-medium ${BADGE[r.status]}`}>{r.status}</span></td>
//                 <td className="px-4">
//                   <button aria-label={`Actions for ${r.docNo}`} className="px-3 text-xl font-bold text-gray-600 rounded-md hover:bg-gray-100"
//                     onClick={(e) => {
//                       const box = e.currentTarget.getBoundingClientRect();
//                       setMenu({ row: r, top: Math.min(box.bottom + 4, window.innerHeight - 260), left: box.right - 170 });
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
//               title={menu.row.status === 'Confirmed' && menu.row.locked ? 'A receipt exists for this order' : undefined}
//               onClick={() => pick(open)}>Edit</button>
//             <button className={item} disabled={menu.row.status !== 'Draft'} onClick={() => pick(post)}>Post</button>
//             <button className={item} disabled={!NEXT[menu.row.status].length} onClick={() => pick((row) => setStatusBox({ row, status: '' }))}>Update Status</button>
//             <button className={item} onClick={() => pick(print)}>Print</button>
//             <button className={`${item} text-red-700`} disabled={menu.row.status === 'Confirmed'} onClick={() => pick(remove)}>Delete</button>
//           </div>
//         </>,
//         document.body
//       )}

//       {view && (
//         <Dialog title="Purchase Order Details" wide>
//           {[['PO No', view.docNo], ['Date', day(view.date)], ['Requisition', view.sourceNo], ['Sales Order', view.salesOrderNo], ['Supplier', view.supplierName], ['Address', view.supplierAddress],
//             ['Delivery Date', day(view.deliveryDate)], ['Status', view.status], ['Remarks', view.remarks]].map(([label, value]) => (
//             <div key={label} className="flex justify-between gap-6 py-3 border-b border-gray-200 text-sm">
//               <span className="text-gray-500">{label}</span><span className="font-semibold text-right break-words min-w-0">{value || '-'}</span>
//             </div>
//           ))}
//           <h3 className="font-bold text-[#151C26] mt-5 mb-2">Items</h3>
//           <div className="overflow-x-auto border border-gray-200 rounded-lg">
//             <table className="w-full text-sm">
//               <thead className="bg-gray-50 text-gray-500">
//                 <tr>{['Raw material', 'Quantity', 'Rate', 'Tax %', 'Tax Amt', 'Amount'].map((h, n) => <th key={h} className={`px-3 py-2.5 font-medium ${n ? 'text-right' : 'text-left'}`}>{h}</th>)}</tr>
//               </thead>
//               <tbody>
//                 {view.items.map((i, n) => (
//                   <tr key={n} className="border-t border-gray-200 text-right">
//                     <td className="px-3 py-2.5 text-left">{i.itemName}</td>
//                     <td className="px-3">{i.qty}</td>
//                     <td className="px-3">{Number(i.rate).toFixed(2)}</td>
//                     <td className="px-3">{i.taxPercent}</td>
//                     <td className="px-3">{(i.qty * i.rate * i.taxPercent / 100).toFixed(2)}</td>
//                     <td className="px-3 font-semibold">{amount(i).toFixed(2)}</td>
//                   </tr>
//                 ))}
//               </tbody>
//             </table>
//           </div>
//           <Totals items={view.items} total={view.total} />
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
//         <Dialog title={form.docNo ? `Edit ${form.docNo}` : 'New Purchase Order'} extraWide>
//           <form onSubmit={save}>
//             {alert}
//             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
//               <Field label="Date *"><input type="date" required className={input} value={day(form.date)} onChange={(e) => set({ date: e.target.value })} /></Field>
//               <Field label="Delivery date *"><input type="date" required min={day(form.date)} className={input} value={day(form.deliveryDate)} onChange={(e) => set({ deliveryDate: e.target.value })} /></Field>
//               <Field label="Requisition *">
//                 <select required className={input} value={form.sourceId || ''} onChange={(e) => pickRequisition(e.target.value)}>
//                   <option value="">Select</option>
//                   {options.requisitions.map((r) => <option key={r._id} value={r._id}>{r.docNo} - {r.sourceNo}</option>)}
//                 </select>
//               </Field>
//               <Field label="Sales order"><input readOnly className={input} value={options.requisitions.find((r) => r._id === form.sourceId)?.sourceNo || form.salesOrderNo || ''} /></Field>
//               <Field label="Supplier *">
//                 <select required className={input} value={form.supplierId || ''} onChange={(e) => set({ supplierId: e.target.value })}>
//                   <option value="">Select</option>
//                   {form.supplierId && !supplier && <option value={form.supplierId}>{form.supplierName}</option>}
//                   {options.suppliers.map((x) => <option key={x._id} value={x._id}>{x.name}</option>)}
//                 </select>
//               </Field>
//               <Field label="Supplier address"><input readOnly className={input} value={supplier?.address || (form.supplierId ? form.supplierAddress : '') || ''} /></Field>
//             </div>

//             <h3 className="font-bold text-[#151C26] mt-6 mb-2">Items</h3>
//             <div className="overflow-x-auto border border-gray-200 rounded-lg">
//               <table className="w-full min-w-[820px] table-fixed text-sm">
//                 <colgroup>{['22%', '13%', '13%', '7%', '12%', '12%', '15%', '6%'].map((width, n) => <col key={n} style={{ width }} />)}</colgroup>
//                 <thead className="bg-gray-50 text-gray-500">
//                   <tr>
//                     {['Raw material', 'Quantity', 'Rate', 'Unit', 'Tax %'].map((h) => <th key={h} className="px-2 py-2.5 font-medium text-left">{h}</th>)}
//                     <th className="px-2 py-2.5 font-medium text-right">Tax Amt</th>
//                     <th className="px-2 py-2.5 font-medium text-right">Amount</th>
//                     <th />
//                   </tr>
//                 </thead>
//                 <tbody>
//                   {form.items.length === 0 && <tr><td colSpan={8} className="p-5 text-center text-gray-400">Select a requisition to add materials</td></tr>}
//                   {form.items.map((r, n) => (
//                     <tr key={n} className="border-t border-gray-200">
//                       <td className="p-2 break-words">{r.itemName}</td>
//                       {[['qty', 0.001], ['rate', 0]].map(([key, min]) => (
//                         <td key={key} className="p-2"><input type="number" required min={min} step="any" aria-label={key} className={input} value={r[key]} onChange={(e) => setItem(n, { [key]: e.target.value })} /></td>
//                       ))}
//                       <td className="p-2 text-gray-500">{options.units?.[r.itemId] || '-'}</td>
//                       <td className="p-2">
//                         <select required aria-label="Tax %" className={input} value={r.taxPercent} onChange={(e) => setItem(n, { taxPercent: e.target.value })}>
//                           <option value="">Select</option>
//                           {[...new Set([...(options.taxes || []).map((t) => t.rate), ...(r.taxPercent === '' ? [] : [Number(r.taxPercent)])])].map((rate) => (
//                             <option key={rate} value={rate}>{rate}%</option>
//                           ))}
//                         </select>
//                       </td>
//                       <td className="p-2 text-right break-words">{(r.qty * r.rate * r.taxPercent / 100).toFixed(2)}</td>
//                       <td className="p-2 text-right font-semibold break-words">{amount(r).toFixed(2)}</td>
//                       <td className="p-2 text-center"><button type="button" aria-label="Remove row" className="w-8 h-8 rounded-lg text-lg text-gray-500 hover:bg-red-50 hover:text-red-700" onClick={() => set({ items: form.items.filter((_, i) => i !== n) })}>×</button></td>
//                     </tr>
//                   ))}
//                 </tbody>
//               </table>
//             </div>

//             <Totals items={form.items} total={total} />
//             <Field label="Remarks"><textarea className={input} value={form.remarks || ''} onChange={(e) => set({ remarks: e.target.value })} /></Field>

//             <div className="flex justify-end gap-3 mt-5">
//               <button type="button" className={plain} onClick={close}>Close</button>
//               {form.status !== 'Confirmed' && <>
//                 <button type="submit" value="Draft" disabled={busy} className={plain}>Save as draft</button>
//                 <button type="submit" value="Confirmed" disabled={busy} className={primary}>Post</button>
//               </>}
//               {form.status === 'Confirmed' && <button type="submit" value="Confirmed" disabled={busy} className={primary}>Save changes</button>}
//             </div>
//           </form>
//         </Dialog>
//       )}
//     </div>
//   );
// }