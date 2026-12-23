import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import axios from 'axios';
import BASE_URL from '../../../config/Config';

const FONT = { fontFamily: 'Roboto, Helvetica, Arial, sans-serif' };
const today = () => new Date().toLocaleDateString('en-CA');
const EMPTY = { date: '', source: '', product: '', qty: '', remarks: '' };
const fieldClass = 'w-full h-[46px] px-3 text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:border-[#0A5C60]';
const filterClass = 'h-[45px] px-3 text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:border-[#0A5C60]';
const primaryBtn = 'bg-[#063C3F] text-white rounded-lg text-sm font-semibold hover:bg-[#0A5C60] px-6 h-[45px] disabled:opacity-50';
const STATUS_CLASS = { Draft: 'bg-yellow-100 text-yellow-700', Posted: 'bg-green-100 text-green-700', Cancelled: 'bg-red-100 text-red-700' };

const Field = ({ label, children }) => (
  <label className="block text-sm font-medium text-gray-700">
    <span className="block mb-1.5">{label}</span>
    {children}
  </label>
);

const ConvertToFg = () => {
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [sources, setSources] = useState([]);
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [editId, setEditId] = useState(null);
  const [showModal, setShowModal] = useState(false);

  const config = { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } };
  const api = `${BASE_URL}/api/order-flow`;
  const url = `${api}/convert-to-fg`;
  const totalPages = Math.max(1, Math.ceil(total / 10));
  const showError = (err) => alert(err.response?.data?.message || err.message);
  const keyOf = (materialIn, goods) => `${materialIn}_${goods}`;
  const source = sources.find((s) => keyOf(s.materialIn, s.goods._id) === form.source);

  const fetchData = async () => {
    try {
      const res = await axios.get(url, { ...config, params: { page, limit: 10, search, status } });
      setRows(res.data.data || []);
      setTotal(res.data.total || 0);
    } catch (err) {
      showError(err);
    }
  };

  useEffect(() => { fetchData(); }, [page, search, status]);

  const openModal = async (row) => {
    try {
      const [a, b] = await Promise.all([
        axios.get(`${url}/eligible`, config),
        axios.get(`${api}/product`, { ...config, params: { limit: 500 } })
      ]);
      setSources(a.data.data || []);
      setProducts(b.data.data || []);
      setEditId(row?._id || null);
      setForm(row ? {
        date: row.date.slice(0, 10),
        source: keyOf(row.materialIn?._id, row.goods?._id),
        product: row.product?._id || '',
        qty: row.qty,
        remarks: row.remarks || ''
      } : { ...EMPTY, date: today() });
      setShowModal(true);
    } catch (err) {
      showError(err);
    }
  };

  const setValue = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    const [materialIn, goods] = form.source.split('_');
    const body = { date: form.date, materialIn, goods, product: form.product, qty: Number(form.qty), remarks: form.remarks };
    try {
      if (editId) await axios.put(`${url}/${editId}`, body, config);
      else await axios.post(url, body, config);
      setShowModal(false);
      fetchData();
    } catch (err) {
      showError(err);
    }
  };

  const action = async (id, type) => {
    if (!window.confirm(`${type === 'post' ? 'Post' : 'Cancel'} this conversion?`)) return;
    try {
      await axios.patch(`${url}/${id}/${type}`, {}, config);
      fetchData();
    } catch (err) {
      showError(err);
    }
  };

  const link = 'mr-3 text-sm font-semibold text-[#0A5C60]';

  return (
    <div className="p-6 bg-[#F8FFFC] min-h-screen" style={FONT}>
      <h1 className="text-2xl font-bold text-[#151C26]">Convert to FG</h1>
      <p className="text-sm text-gray-600 mt-1 mb-6">Convert returned job work material into Finished Goods</p>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6 flex flex-wrap items-center gap-4">
        <input placeholder="Search by conversion number..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} className={`${filterClass} flex-1 max-w-xl`} />
        <select aria-label="Status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className={filterClass}>
          <option value="">All Status</option>
          {Object.keys(STATUS_CLASS).map((s) => <option key={s}>{s}</option>)}
        </select>
        <button onClick={() => openModal()} className={`${primaryBtn} ml-auto`}>+ Add Conversion</button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead>
            <tr className="bg-[#063C3F] text-white">
              {['Conversion No.', 'Date', 'Material In', 'Challan', 'SFG', 'FG Product', 'Qty', 'Status', 'Actions'].map((h) => <th key={h} className="px-4 py-5 font-bold">{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={9} className="p-10 text-center text-gray-400">No records found</td></tr>}
            {rows.map((row) => (
              <tr key={row._id} className="border-b border-gray-200">
                <td className="px-4 py-4 font-bold">{row.conversionNo}</td>
                <td className="px-4 py-4">{new Date(row.date).toLocaleDateString('en-IN')}</td>
                <td className="px-4 py-4">{row.materialIn?.inwardNo}</td>
                <td className="px-4 py-4">{row.materialIn?.jobWorkOut?.challanNo}</td>
                <td className="px-4 py-4">{row.goods?.product?.name}</td>
                <td className="px-4 py-4">{row.product?.name}</td>
                <td className="px-4 py-4">{row.qty}</td>
                <td className="px-4 py-4"><span className={`px-3 py-1 rounded-full text-xs ${STATUS_CLASS[row.status]}`}>{row.status}</span></td>
                <td className="px-4 py-4 whitespace-nowrap">
                  {row.status === 'Draft' && (
                    <>
                      <button className={link} onClick={() => openModal(row)}>Edit</button>
                      <button className={link} onClick={() => action(row._id, 'post')}>Post</button>
                    </>
                  )}
                  {row.status !== 'Cancelled' && <button className="text-sm font-semibold text-red-600" onClick={() => action(row._id, 'cancel')}>Cancel</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="flex justify-end items-center gap-3 px-6 py-3 text-xs text-gray-500">
          <span>Total: {total}, Page {page} of {totalPages}</span>
          <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="px-2 text-lg disabled:opacity-40">‹</button>
          <button disabled={page >= totalPages} onClick={() => setPage(page + 1)} className="px-2 text-lg disabled:opacity-40">›</button>
        </div>
      </div>

      {showModal && createPortal(
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center" style={{ ...FONT, zIndex: 9999, padding: '88px 16px 16px' }}>
          <form onSubmit={handleSubmit} className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-full overflow-y-auto">
            <h2 className="text-xl font-bold px-6 py-4 border-b">{editId ? 'Edit Conversion' : 'Add Conversion'}</h2>
            <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Conversion Date *">
                <input type="date" required value={form.date} onChange={(e) => setValue('date', e.target.value)} className={fieldClass} />
              </Field>
              <Field label="Material In / SFG *">
                <select required value={form.source} onChange={(e) => setValue('source', e.target.value)} className={fieldClass}>
                  <option value="">Select</option>
                  {sources.map((s) => (
                    <option key={keyOf(s.materialIn, s.goods._id)} value={keyOf(s.materialIn, s.goods._id)}>
                      {s.inwardNo} - {s.goods.product?.name} (Available: {s.availableQty})
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Finished Good Product *">
                <select required value={form.product} onChange={(e) => setValue('product', e.target.value)} className={fieldClass}>
                  <option value="">Select</option>
                  {products.map((p) => <option key={p._id} value={p._id}>{p.code} - {p.name}</option>)}
                </select>
              </Field>
              <Field label="Quantity *">
                <input type="number" required min="0.001" step="any" max={source?.availableQty} value={form.qty} onChange={(e) => setValue('qty', e.target.value)} className={fieldClass} />
              </Field>
              <div className="sm:col-span-2">
                <Field label="Remarks">
                  <input value={form.remarks} onChange={(e) => setValue('remarks', e.target.value)} className={fieldClass} />
                </Field>
              </div>
              {sources.length === 0 && <p className="sm:col-span-2 text-sm text-yellow-800">Nothing to convert. Post a Material In first.</p>}
            </div>
            <div className="flex justify-end gap-3 px-6 py-4 bg-gray-50 border-t">
              <button type="button" onClick={() => setShowModal(false)} className="h-[45px] px-6 text-sm border border-gray-300 rounded-lg bg-white">Cancel</button>
              <button type="submit" className={primaryBtn}>{editId ? 'Update' : 'Save Draft'}</button>
            </div>
          </form>
        </div>,
        document.body
      )}
    </div>
  );
};

export default ConvertToFg;