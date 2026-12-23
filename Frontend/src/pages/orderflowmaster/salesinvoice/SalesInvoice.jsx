import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import axios from 'axios';
import BASE_URL from '../../../config/Config';

const FONT = { fontFamily: 'Roboto, Helvetica, Arial, sans-serif' };
const today = () => new Date().toLocaleDateString('en-CA');
const idOf = (v) => v?._id || v || '';

const inputClass = 'w-full h-[46px] border border-gray-300 rounded-lg px-3 text-sm text-gray-800 bg-white transition focus:outline-none focus:border-[#0A5C60] focus:ring-2 focus:ring-[#0A5C60]/15 disabled:bg-gray-100 disabled:text-gray-600';
const filterClass = 'h-[45px] px-3 text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:border-[#0A5C60]';
const primaryBtn = 'bg-[#063C3F] text-white rounded-lg text-sm font-semibold hover:bg-[#0A5C60] transition disabled:opacity-50';
const STATUS_CLASS = {
  Draft: 'bg-yellow-100 text-yellow-700',
  Posted: 'bg-green-100 text-green-700',
  Cancelled: 'bg-red-100 text-red-700'
};

const Field = ({ label, children }) => (
  <label className="block text-sm font-medium text-gray-700">
    <span className="block mb-1.5">{label}</span>
    {children}
  </label>
);

const Select = ({ children, ...props }) => (
  <div className="relative">
    <select {...props} className={`${inputClass} appearance-none pr-10`}>{children}</select>
    <svg className="w-4 h-4 text-gray-500 absolute right-3 top-[15px] pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
    </svg>
  </div>
);

const SectionTitle = ({ children }) => (
  <h3 className="text-xs font-bold uppercase tracking-wide text-[#0A5C60] mb-3">{children}</h3>
);

const DetailRow = ({ label, value }) => (
  <div className="flex items-center justify-between gap-6 py-4 border-b border-gray-100">
    <span className="text-sm text-gray-500">{label}</span>
    <span className="text-sm font-bold text-[#151C26] text-right">{value ?? '-'}</span>
  </div>
);

const fmtDate = (d) => (d ? new Date(d).toLocaleDateString('en-IN') : '-');
const money = (n) => Number(n || 0).toFixed(2);

const EMPTY_FORM = { date: '', salesOrder: '', customer: '', remarks: '', items: [] };

const SalesInvoice = () => {
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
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
  const api = `${BASE_URL}/api/order-flow`;
  const url = `${api}/tx/sales-invoice`;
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
      const res = await axios.get(url, { ...config, params: { page, limit, search, status } });
      setRows(res.data.data || []);
      setTotal(res.data.total || 0);
    } catch (err) {
      showError(err);
    }
  };

  const fetchOrders = async () => {
    try {
      const res = await axios.get(`${api}/tx/sales-invoice/lookups`, config);
      setOrders(res.data.data || []);
    } catch (err) {
      console.error(err.response?.data?.message || err.message);
    }
  };

  useEffect(() => { fetchData(); }, [page, limit, search, status]);
  useEffect(() => { fetchOrders(); }, []);

  const buildItems = (so, saved = []) =>
    (so?.items || []).map((it) => {
      const product = it.product || it.item || it.rawMaterial;
      const itemId = idOf(product);
      const old = saved.find((s) => idOf(s.item) === itemId);
      const ordered = Number(it.orderedQty ?? it.qty ?? it.quantity ?? it.requiredQty ?? 0);
      const pending = Math.max(0, ordered - Number(it.invoicedQty || 0));
      return {
        item: itemId,
        name: product?.name || it.itemName || it.name || itemId,
        ordered,
        pending,
        qty: old?.qty ?? '',
        rate: old?.rate ?? Number(it.rate || it.price || 0),
        tax: old?.tax ?? Number(it.tax || it.taxPercent || 0)
      };
    });

  const onSelectOrder = async (orderId) => {
    const so = orders.find((o) => o._id === orderId);
    setForm((prev) => ({
      ...prev,
      salesOrder: orderId,
      customer: so?.customer?.name || '',
      items: buildItems(so)
    }));

    // Agar items populated nahi hain to linked endpoint se laao
    if (orderId && (!so?.items || so.items.length === 0 || !so.items[0].product)) {
      try {
        const res = await axios.get(`${api}/tx/sales-order/${orderId}/linked`, config);
        const linked = res.data.data || res.data;
        setForm((prev) => ({ ...prev, items: buildItems(linked) }));
      } catch (e) {
        console.error('linked SO fetch failed', e.response?.data?.message || e.message);
      }
    }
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
      customer: row.customer?.name || so?.customer?.name || row.salesOrder?.customer?.name || '',
      remarks: row.remarks || '',
      items: buildItems(so || row.salesOrder, row.items || [])
    } : { ...EMPTY_FORM, date: today() });
    setShowModal(true);
  };

  const setValue = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));
  const setItem = (idx, key, val) =>
    setValue('items', form.items.map((x, i) => (i === idx ? { ...x, [key]: val } : x)));

  const lineTotal = (it) => Number(it.qty || 0) * Number(it.rate || 0) * (1 + Number(it.tax || 0) / 100);
  const grandTotal = form.items.reduce((sum, it) => sum + lineTotal(it), 0);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const used = form.items.filter((it) => Number(it.qty) > 0);
    if (!used.length) return alert('Enter invoice quantity for at least one item');

    for (const it of used) {
      if (Number(it.qty) > Number(it.pending) + 1e-6) {
        return alert(`${it.name}: only ${it.pending} is pending to invoice`);
      }
    }

    const body = {
      date: form.date,
      salesOrder: form.salesOrder,
      remarks: form.remarks,
      items: used.map((it) => ({
        item: it.item,
        qty: Number(it.qty),
        rate: Number(it.rate || 0),
        tax: Number(it.tax || 0)
      }))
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

  const handlePost = async (id) => {
    setOpenActionId(null);
    if (!window.confirm('Post this invoice?')) return;
    try {
      await axios.patch(`${url}/${id}/post`, {}, config);
      fetchData();
      fetchOrders();
    } catch (err) {
      showError(err);
    }
  };

  const handleCancel = async (id) => {
    setOpenActionId(null);
    if (!window.confirm('Cancel this invoice?')) return;
    try {
      await axios.patch(`${url}/${id}/cancel`, {}, config);
      fetchData();
      fetchOrders();
    } catch (err) {
      showError(err);
    }
  };

  const menuItem = 'w-full text-left px-4 py-2.5 text-sm hover:bg-gray-50';
  const currentRow = rows.find((r) => r._id === editId) || {};

  return (
    <div className="p-6 bg-[#F8FFFC] min-h-screen" style={FONT}>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-[#151C26]">Sales Invoice</h1>
        <p className="text-sm text-gray-600 mt-1">Create invoice against a confirmed Sales Order</p>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6 flex flex-wrap items-center gap-4">
        <input
          placeholder="Search by invoice number..." value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          className={`${filterClass} flex-1 max-w-xl`}
        />
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className={filterClass}>
          <option value="">All Status</option>
          {Object.keys(STATUS_CLASS).map((s) => <option key={s}>{s}</option>)}
        </select>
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
              <tr key={row._id} className="border-b border-gray-200 hover:bg-gray-50 transition">
                <td className="px-4 py-5 font-bold text-[#151C26]">{row.invoiceNo}</td>
                <td className="px-4 py-5">{fmtDate(row.date)}</td>
                <td className="px-4 py-5">{row.salesOrder?.orderNo || '-'}</td>
                <td className="px-4 py-5">{row.salesOrder?.customer?.name || row.customer?.name || '-'}</td>
                <td className="px-4 py-5">{money(row.grandTotal)}</td>
                <td className="px-4 py-5">
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${STATUS_CLASS[row.status]}`}>{row.status}</span>
                </td>
                <td className="px-4 py-5 relative">
                  <button
                    aria-label="Actions"
                    className="px-2 text-xl font-bold text-gray-600 rounded-md hover:bg-gray-100"
                    onClick={() => setOpenActionId(openActionId === row._id ? null : row._id)}
                  >⋮</button>
                  {openActionId === row._id && (
                    <div ref={actionMenuRef} className="absolute right-4 top-14 w-40 bg-white rounded-lg shadow-lg border border-gray-200 z-50 py-1">
                      <button className={`${menuItem} text-gray-700`} onClick={() => openModal(row, true)}>View Details</button>
                      {row.status === 'Draft' && (
                        <>
                          <button className={`${menuItem} text-gray-700`} onClick={() => openModal(row)}>Edit</button>
                          <button className={`${menuItem} text-gray-700`} onClick={() => handlePost(row._id)}>Post</button>
                          <button className={`${menuItem} text-red-600`} onClick={() => handleCancel(row._id)}>Cancel</button>
                        </>
                      )}
                      {row.status === 'Posted' && (
                        <button className={`${menuItem} text-red-600`} onClick={() => handleCancel(row._id)}>Cancel</button>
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
              <button type="button" onClick={() => setShowModal(false)} aria-label="Close" className="w-9 h-9 rounded-full text-2xl leading-none text-white/80 hover:bg-white/10 hover:text-white">×</button>
            </div>

            {readOnly ? (
              <div className="flex flex-col min-h-0">
                <div className="px-6 py-2 overflow-y-auto">
                  <DetailRow label="Invoice No" value={currentRow.invoiceNo} />
                  <DetailRow label="Date" value={fmtDate(currentRow.date)} />
                  <DetailRow label="Sales Order" value={currentRow.salesOrder?.orderNo} />
                  <DetailRow label="Customer" value={currentRow.salesOrder?.customer?.name || currentRow.customer?.name} />
                  <DetailRow label="Grand Total" value={money(currentRow.grandTotal)} />
                  <DetailRow label="Status" value={currentRow.status} />
                  <DetailRow label="Remarks" value={currentRow.remarks || '-'} />

                  <div className="pt-5 pb-2">
                    <h3 className="text-base font-bold text-[#151C26] mb-2">Items</h3>
                    {(currentRow.items || []).map((it, i) => (
                      <div key={i} className="flex items-center justify-between py-3 border-b border-gray-100 text-sm">
                        <span className="font-medium text-gray-700">{it.item?.name || it.name || '-'}</span>
                        <span className="text-gray-500">
                          {it.qty} x {money(it.rate)} + {it.tax || 0}% = {money(Number(it.qty) * Number(it.rate) * (1 + Number(it.tax || 0) / 100))}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="flex justify-end px-6 py-4 bg-gray-50 border-t border-gray-200">
                  <button type="button" onClick={() => setShowModal(false)} className="h-[44px] px-6 text-sm border border-gray-300 rounded-lg bg-white text-gray-600 hover:bg-gray-100">Close</button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="flex flex-col min-h-0">
                <fieldset className="p-6 space-y-6 overflow-y-auto">
                  <div>
                    <SectionTitle>Basic Details</SectionTitle>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <Field label="Date *">
                        <input type="date" required value={form.date} onChange={(e) => setValue('date', e.target.value)} className={inputClass} />
                      </Field>
                      <Field label="Sales Order *">
                        <Select required value={form.salesOrder} onChange={(e) => onSelectOrder(e.target.value)}>
                          <option value="">Select Sales Order</option>
                          {orders.map((o) => (
                            <option key={o._id} value={o._id}>
                              {o.orderNo} - {o.customer?.name || ''}
                            </option>
                          ))}
                        </Select>
                      </Field>
                      <Field label="Customer">
                        <input disabled value={form.customer} className={inputClass} />
                      </Field>
                    </div>
                  </div>

                  <div>
                    <SectionTitle>Invoice Items</SectionTitle>
                    {form.items.length === 0 ? (
                      <div className="border border-dashed border-gray-300 rounded-lg py-6 text-center text-sm text-gray-400">
                        Select a Sales Order to load items
                      </div>
                    ) : (
                      <div className="border border-gray-200 rounded-lg overflow-hidden">
                        <table className="w-full text-sm text-left">
                          <thead className="bg-[#063C3F] text-white">
                            <tr>
                              {['Item', 'Ordered', 'Pending', 'Invoice Qty', 'Rate', 'Tax %', 'Total'].map((h) => (
                                <th key={h} className="px-3 py-3 font-semibold">{h}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {form.items.map((it, idx) => (
                              <tr key={it.item} className="border-t border-gray-200">
                                <td className="px-3 py-2 font-medium text-[#151C26]">{it.name}</td>
                                <td className="px-3 py-2">{it.ordered}</td>
                                <td className="px-3 py-2">{it.pending}</td>
                                <td className="px-3 py-2 w-28">
                                  <input
                                    type="number" min="0" step="any" max={it.pending}
                                    value={it.qty}
                                    onChange={(e) => setItem(idx, 'qty', e.target.value)}
                                    className={inputClass}
                                    aria-label={`Invoice qty of ${it.name}`}
                                  />
                                </td>
                                <td className="px-3 py-2 w-28">
                                  <input type="number" min="0" step="any" value={it.rate}
                                    onChange={(e) => setItem(idx, 'rate', e.target.value)} className={inputClass} />
                                </td>
                                <td className="px-3 py-2 w-24">
                                  <input type="number" min="0" step="any" value={it.tax}
                                    onChange={(e) => setItem(idx, 'tax', e.target.value)} className={inputClass} />
                                </td>
                                <td className="px-3 py-2 font-semibold">{money(lineTotal(it))}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Field label="Remarks">
                      <input value={form.remarks} onChange={(e) => setValue('remarks', e.target.value)} className={inputClass} />
                    </Field>
                    <div className="flex items-end justify-end">
                      <div className="text-right">
                        <div className="text-xs text-gray-500 uppercase font-semibold">Grand Total</div>
                        <div className="text-2xl font-bold text-[#151C26]">{money(grandTotal)}</div>
                      </div>
                    </div>
                  </div>
                </fieldset>

                <div className="flex justify-end gap-3 px-6 py-4 bg-gray-50 border-t border-gray-200">
                  <button type="button" onClick={() => setShowModal(false)} className="h-[44px] px-6 text-sm border border-gray-300 rounded-lg bg-white text-gray-600 hover:bg-gray-100">Cancel</button>
                  <button type="submit" className={`${primaryBtn} h-[44px] px-8`}>{editId ? 'Update' : 'Save'}</button>
                </div>
              </form>
            )}
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

export default SalesInvoice;