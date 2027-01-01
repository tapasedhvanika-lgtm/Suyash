import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import axios from 'axios';
import BASE_URL from '../../../config/Config';

const FONT = { fontFamily: 'Roboto, Helvetica, Arial, sans-serif' };
const today = () => new Date().toLocaleDateString('en-CA');
const idOf = (v) => v?._id || v || '';
const EMPTY_FORM = { date: '', materialIn: '', goods: '', product: '', qty: '', remarks: '' };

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
  <h3 className="text-sm font-bold text-[#0A5C60] mb-3">{children}</h3>
);

// PO Details jaisa key-value row
const DetailRow = ({ label, value }) => (
  <div className="flex items-center justify-between gap-6 py-4 border-b border-gray-100">
    <span className="text-sm text-gray-500">{label}</span>
    <span className="text-sm font-bold text-[#151C26] text-right">{value ?? '-'}</span>
  </div>
);

const fmtDate = (d) => (d ? new Date(d).toLocaleDateString('en-IN') : '-');
const sfgName = (g) =>
  [g?.goodsNo, g?.product?.name].filter(Boolean).join(' - ') || '-';

const ConvertToFG = () => {
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(5);
  const [refs, setRefs] = useState({ eligible: [], products: [] });
  const [form, setForm] = useState(EMPTY_FORM);
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState(null);
  const [readOnly, setReadOnly] = useState(false);
  const [openActionId, setOpenActionId] = useState(null);
  const actionMenuRef = useRef(null);

  const config = { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } };
  const api = `${BASE_URL}/api/order-flow`;
  const url = `${api}/convert-to-fg`;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const showError = (err) => alert(err.response?.data?.message || err.message);

  useEffect(() => {
    const onDocClick = (e) => {
      if (actionMenuRef.current && !actionMenuRef.current.contains(e.target)) setOpenActionId(null);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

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

  const fetchRefs = async () => {
    // FG aur SFG dono products
    const [eligible, products] = await Promise.all([
      getList('convert-to-fg/eligible'),
      getList('product', { limit: 500 })
    ]);
    setRefs({ eligible, products: products.filter((p) => ['FG', 'SFG'].includes(p.category)) });
  };

  useEffect(() => { fetchData(); }, [page, limit, search, status]);
  useEffect(() => { fetchRefs(); }, []);

  const openModal = (row, view = false) => {
    setOpenActionId(null);
    setEditId(row?._id || null);
    setReadOnly(view);
    setForm(row ? {
      date: row.date?.slice(0, 10) || today(),
      materialIn: idOf(row.materialIn),
      goods: idOf(row.goods),
      product: idOf(row.product),
      qty: row.qty ?? '',
      remarks: row.remarks || ''
    } : { ...EMPTY_FORM, date: today() });
    setShowModal(true);
  };

  const setValue = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    const body = { ...form, qty: Number(form.qty) };
    try {
      if (editId) await axios.put(`${url}/${editId}`, body, config);
      else await axios.post(url, body, config);
      setShowModal(false);
      fetchData();
      fetchRefs();
    } catch (err) {
      showError(err);
    }
  };

  const runAction = async (id, type, message) => {
    setOpenActionId(null);
    if (!window.confirm(message)) return;
    try {
      await axios.patch(`${url}/${id}/${type}`, {}, config);
      fetchData();
      fetchRefs();
    } catch (err) {
      showError(err);
    }
  };

  const handleDelete = async (row) => {
    setOpenActionId(null);
    if (!window.confirm(`Are you sure you want to delete ${row.conversionNo}?`)) return;
    try {
      await axios.delete(`${url}/${row._id}`, config);
      // If this was the only row on the page, go to the previous page
      if (rows.length === 1 && page > 1) setPage(page - 1);
      else fetchData();
      fetchRefs();
    } catch (err) {
      showError(err);
    }
  };

  const menuItem = 'w-full text-left px-4 py-2.5 text-sm hover:bg-gray-50';

  const currentRow = rows.find((r) => r._id === editId) || {};

  const materialInOptions = [...new Map(
    refs.eligible.map((e) => [e.materialIn, { _id: e.materialIn, inwardNo: e.inwardNo }])
  ).values()];
  if (form.materialIn && !materialInOptions.some((m) => m._id === form.materialIn) && currentRow.materialIn) {
    materialInOptions.unshift(currentRow.materialIn);
  }

  // Sirf chune hue Material In ke SFG
  const goodsOptions = refs.eligible
    .filter((e) => e.materialIn === form.materialIn)
    .map((e) => ({ ...e.goods, availableQty: e.availableQty }));
  if (form.goods && form.materialIn === idOf(currentRow.materialIn) &&
      !goodsOptions.some((g) => g._id === form.goods) && currentRow.goods) {
    goodsOptions.unshift(currentRow.goods);
  }
  const picked = goodsOptions.find((g) => g._id === form.goods);

  return (
    <div className="p-6 bg-[#F8FFFC] min-h-screen" style={FONT}>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-[#151C26]">Convert to FG</h1>
        <p className="text-sm text-gray-600 mt-1">Convert returned job work material into Finished Goods</p>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6 flex flex-wrap items-center gap-4">
        <input
          placeholder="Search by conversion number..." value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          className={`${filterClass} flex-1 max-w-xl`}
        />
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className={filterClass}>
          <option value="">All Status</option>
          {Object.keys(STATUS_CLASS).map((s) => <option key={s}>{s}</option>)}
        </select>
        <button onClick={() => openModal()} className={`${primaryBtn} px-6 h-[45px] ml-auto`}>+ Add Conversion</button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        <table className="w-full text-sm text-left">
          <thead>
            <tr className="bg-[#063C3F] text-white">
              {['Conversion No.', 'Date', 'Material In', 'Challan', 'SFG', 'Product', 'Qty', 'Status', 'Actions'].map((h) => (
                <th key={h} className="px-4 py-5 font-bold">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr><td colSpan={9} className="p-10 text-center text-gray-400">No records found</td></tr>
            )}
            {rows.map((row) => (
              <tr key={row._id} className="border-b border-gray-200 hover:bg-gray-50 transition">
                <td className="px-4 py-5 font-bold text-[#151C26]">{row.conversionNo}</td>
                <td className="px-4 py-5">{fmtDate(row.date)}</td>
                <td className="px-4 py-5">{row.materialIn?.inwardNo || '-'}</td>
                <td className="px-4 py-5">{row.materialIn?.jobWorkOut?.challanNo || '-'}</td>
                <td className="px-4 py-5">{sfgName(row.goods)}</td>
                <td className="px-4 py-5">{row.product?.name || '-'}</td>
                <td className="px-4 py-5">{row.qty}</td>
                <td className="px-4 py-5">
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${STATUS_CLASS[row.status]}`}>{row.status}</span>
                </td>
                <td ref={openActionId === row._id ? actionMenuRef : null} className="px-4 py-5 relative">
                  <button
                    aria-label="Actions"
                    className="px-2 text-xl font-bold text-gray-600 rounded-md hover:bg-gray-100"
                    onClick={() => setOpenActionId(openActionId === row._id ? null : row._id)}
                  >⋮</button>
                  {openActionId === row._id && (
                    <div className="absolute right-4 top-14 w-40 bg-white rounded-lg shadow-lg border border-gray-200 z-50 py-1">
                      <button className={`${menuItem} text-gray-700`} onClick={() => openModal(row, true)}>View Details</button>
                      {row.status === 'Draft' && (
                        <>
                          <button className={`${menuItem} text-gray-700`} onClick={() => openModal(row)}>Edit</button>
                          <button className={`${menuItem} text-gray-700`} onClick={() => runAction(row._id, 'post', 'Post this conversion?')}>Post</button>
                        </>
                      )}
                      {row.status !== 'Cancelled' && (
                        <button className={`${menuItem} text-red-600`} onClick={() => runAction(row._id, 'cancel', 'Cancel this conversion?')}>Cancel</button>
                      )}
                      {['Draft', 'Cancelled'].includes(row.status) && (
                        <button className={`${menuItem} text-red-600`} onClick={() => handleDelete(row)}>Delete</button>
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
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-full flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 bg-[#063C3F] text-white">
              <h2 className="text-xl font-bold">{readOnly ? 'Conversion Details' : editId ? 'Edit Conversion' : 'Add New Conversion'}</h2>
              <button type="button" onClick={() => setShowModal(false)} aria-label="Close" className="w-9 h-9 rounded-full text-2xl leading-none text-white/80 hover:bg-white/10 hover:text-white">×</button>
            </div>

            {readOnly ? (
              <div className="flex flex-col min-h-0">
                <div className="px-6 py-2 overflow-y-auto">
                  <DetailRow label="Conversion No" value={currentRow.conversionNo} />
                  <DetailRow label="Date" value={fmtDate(currentRow.date)} />
                  <DetailRow label="Material In" value={currentRow.materialIn?.inwardNo} />
                  <DetailRow label="Challan" value={currentRow.materialIn?.jobWorkOut?.challanNo} />
                  <DetailRow label="SFG" value={sfgName(currentRow.goods)} />
                  <DetailRow label="Product" value={currentRow.product?.name} />
                  <DetailRow label="Quantity" value={currentRow.qty} />
                  <DetailRow label="Status" value={currentRow.status} />
                  <DetailRow label="Remarks" value={currentRow.remarks || '-'} />
                </div>
                <div className="flex justify-end px-6 py-4 bg-gray-50 border-t border-gray-200">
                  <button type="button" onClick={() => setShowModal(false)} className="h-[44px] px-6 text-sm border border-gray-300 rounded-lg bg-white text-gray-600 hover:bg-gray-100">Close</button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="flex flex-col min-h-0">
                <fieldset className="p-6 space-y-6 overflow-y-auto">
                  <div>
                    <SectionTitle>Conversion Details</SectionTitle>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <Field label="Date *">
                        <input type="date" required value={form.date} onChange={(e) => setValue('date', e.target.value)} className={inputClass} />
                      </Field>
                      <Field label="Material In *">
                        <Select required value={form.materialIn} onChange={(e) => setForm((prev) => ({ ...prev, materialIn: e.target.value, goods: '', qty: '' }))}>
                          <option value="">Select</option>
                          {materialInOptions.map((m) => (
                            <option key={m._id} value={m._id}>{m.inwardNo}</option>
                          ))}
                        </Select>
                      </Field>
                      <Field label="SFG *">
                        <Select required value={form.goods} onChange={(e) => setValue('goods', e.target.value)}>
                          <option value="">Select</option>
                          {goodsOptions.map((g) => (
                            <option key={g._id} value={g._id}>
                              {sfgName(g)}{g.availableQty !== undefined ? ` (Available: ${g.availableQty})` : ''}
                            </option>
                          ))}
                        </Select>
                      </Field>
                    </div>
                  </div>

                  <div>
                    <SectionTitle>Output</SectionTitle>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <Field label="Product *">
                        <Select required value={form.product} onChange={(e) => setValue('product', e.target.value)}>
                          <option value="">Select</option>
                          {refs.products.map((p) => (
                            <option key={p._id} value={p._id}>{p.name} ({p.category})</option>
                          ))}
                        </Select>
                      </Field>
                      <Field label="Quantity *">
                        <input type="number" required min="0.001" step="any" max={picked?.availableQty} value={form.qty} onChange={(e) => setValue('qty', e.target.value)} className={inputClass} />
                      </Field>
                      <Field label="Remarks">
                        <input value={form.remarks} onChange={(e) => setValue('remarks', e.target.value)} className={inputClass} />
                      </Field>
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

export default ConvertToFG;

// import React, { useState, useEffect, useRef } from 'react';
// import { createPortal } from 'react-dom';
// import axios from 'axios';
// import BASE_URL from '../../../config/Config';

// const FONT = { fontFamily: 'Roboto, Helvetica, Arial, sans-serif' };
// const today = () => new Date().toLocaleDateString('en-CA');
// const idOf = (v) => v?._id || v || '';
// const EMPTY_FORM = { date: '', materialIn: '', goods: '', product: '', qty: '', remarks: '' };

// const inputClass = 'w-full h-[46px] border border-gray-300 rounded-lg px-3 text-sm text-gray-800 bg-white transition focus:outline-none focus:border-[#0A5C60] focus:ring-2 focus:ring-[#0A5C60]/15 disabled:bg-gray-100 disabled:text-gray-600';
// const filterClass = 'h-[45px] px-3 text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:border-[#0A5C60]';
// const primaryBtn = 'bg-[#063C3F] text-white rounded-lg text-sm font-semibold hover:bg-[#0A5C60] transition disabled:opacity-50';
// const STATUS_CLASS = {
//   Draft: 'bg-yellow-100 text-yellow-700',
//   Posted: 'bg-green-100 text-green-700',
//   Cancelled: 'bg-red-100 text-red-700'
// };

// const Field = ({ label, children }) => (
//   <label className="block text-sm font-medium text-gray-700">
//     <span className="block mb-1.5">{label}</span>
//     {children}
//   </label>
// );

// const Select = ({ children, ...props }) => (
//   <div className="relative">
//     <select {...props} className={`${inputClass} appearance-none pr-10`}>{children}</select>
//     <svg className="w-4 h-4 text-gray-500 absolute right-3 top-[15px] pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//       <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
//     </svg>
//   </div>
// );

// const SectionTitle = ({ children }) => (
//   <h3 className="text-sm font-bold text-[#0A5C60] mb-3">{children}</h3>
// );

// // PO Details jaisa key-value row
// const DetailRow = ({ label, value }) => (
//   <div className="flex items-center justify-between gap-6 py-4 border-b border-gray-100">
//     <span className="text-sm text-gray-500">{label}</span>
//     <span className="text-sm font-bold text-[#151C26] text-right">{value ?? '-'}</span>
//   </div>
// );

// const fmtDate = (d) => (d ? new Date(d).toLocaleDateString('en-IN') : '-');
// const sfgName = (g) =>
//   [g?.goodsNo, g?.product?.name].filter(Boolean).join(' - ') || '-';

// const ConvertToFG = () => {
//   const [rows, setRows] = useState([]);
//   const [total, setTotal] = useState(0);
//   const [search, setSearch] = useState('');
//   const [status, setStatus] = useState('');
//   const [page, setPage] = useState(1);
//   const [limit, setLimit] = useState(5);
//   const [refs, setRefs] = useState({ eligible: [], products: [] });
//   const [form, setForm] = useState(EMPTY_FORM);
//   const [showModal, setShowModal] = useState(false);
//   const [editId, setEditId] = useState(null);
//   const [readOnly, setReadOnly] = useState(false);
//   const [openActionId, setOpenActionId] = useState(null);
//   const actionMenuRef = useRef(null);

//   const config = { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } };
//   const api = `${BASE_URL}/api/order-flow`;
//   const url = `${api}/convert-to-fg`;
//   const totalPages = Math.max(1, Math.ceil(total / limit));
//   const showError = (err) => alert(err.response?.data?.message || err.message);

//   useEffect(() => {
//     const onDocClick = (e) => {
//       if (actionMenuRef.current && !actionMenuRef.current.contains(e.target)) setOpenActionId(null);
//     };
//     document.addEventListener('mousedown', onDocClick);
//     return () => document.removeEventListener('mousedown', onDocClick);
//   }, []);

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

//   const fetchRefs = async () => {
//     const [eligible, products] = await Promise.all([
//       getList('convert-to-fg/eligible'),
//       getList('product', { limit: 500, category: 'FG' })
//     ]);
//     setRefs({ eligible, products });
//   };

//   useEffect(() => { fetchData(); }, [page, limit, search, status]);
//   useEffect(() => { fetchRefs(); }, []);

//   const openModal = (row, view = false) => {
//     setOpenActionId(null);
//     setEditId(row?._id || null);
//     setReadOnly(view);
//     setForm(row ? {
//       date: row.date?.slice(0, 10) || today(),
//       materialIn: idOf(row.materialIn),
//       goods: idOf(row.goods),
//       product: idOf(row.product),
//       qty: row.qty ?? '',
//       remarks: row.remarks || ''
//     } : { ...EMPTY_FORM, date: today() });
//     setShowModal(true);
//   };

//   const setValue = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

//   const handleSubmit = async (e) => {
//     e.preventDefault();
//     const body = { ...form, qty: Number(form.qty) };
//     try {
//       if (editId) await axios.put(`${url}/${editId}`, body, config);
//       else await axios.post(url, body, config);
//       setShowModal(false);
//       fetchData();
//       fetchRefs();
//     } catch (err) {
//       showError(err);
//     }
//   };

//   const runAction = async (id, type, message) => {
//     setOpenActionId(null);
//     if (!window.confirm(message)) return;
//     try {
//       await axios.patch(`${url}/${id}/${type}`, {}, config);
//       fetchData();
//       fetchRefs();
//     } catch (err) {
//       showError(err);
//     }
//   };

//   const handleDelete = async (row) => {
//     setOpenActionId(null);
//     if (!window.confirm(`Are you sure you want to delete ${row.conversionNo}?`)) return;
//     try {
//       await axios.delete(`${url}/${row._id}`, config);
//       // If this was the only row on the page, go to the previous page
//       if (rows.length === 1 && page > 1) setPage(page - 1);
//       else fetchData();
//       fetchRefs();
//     } catch (err) {
//       showError(err);
//     }
//   };

//   const menuItem = 'w-full text-left px-4 py-2.5 text-sm hover:bg-gray-50';

//   const currentRow = rows.find((r) => r._id === editId) || {};

//   const materialInOptions = [...new Map(
//     refs.eligible.map((e) => [e.materialIn, { _id: e.materialIn, inwardNo: e.inwardNo }])
//   ).values()];
//   if (form.materialIn && !materialInOptions.some((m) => m._id === form.materialIn) && currentRow.materialIn) {
//     materialInOptions.unshift(currentRow.materialIn);
//   }

//   // Sirf chune hue Material In ke SFG
//   const goodsOptions = refs.eligible
//     .filter((e) => e.materialIn === form.materialIn)
//     .map((e) => ({ ...e.goods, availableQty: e.availableQty }));
//   if (form.goods && form.materialIn === idOf(currentRow.materialIn) &&
//       !goodsOptions.some((g) => g._id === form.goods) && currentRow.goods) {
//     goodsOptions.unshift(currentRow.goods);
//   }
//   const picked = goodsOptions.find((g) => g._id === form.goods);

//   return (
//     <div className="p-6 bg-[#F8FFFC] min-h-screen" style={FONT}>
//       <div className="mb-6">
//         <h1 className="text-2xl font-bold text-[#151C26]">Convert to FG</h1>
//         <p className="text-sm text-gray-600 mt-1">Convert returned job work material into Finished Goods</p>
//       </div>

//       <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6 flex flex-wrap items-center gap-4">
//         <input
//           placeholder="Search by conversion number..." value={search}
//           onChange={(e) => { setSearch(e.target.value); setPage(1); }}
//           className={`${filterClass} flex-1 max-w-xl`}
//         />
//         <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className={filterClass}>
//           <option value="">All Status</option>
//           {Object.keys(STATUS_CLASS).map((s) => <option key={s}>{s}</option>)}
//         </select>
//         <button onClick={() => openModal()} className={`${primaryBtn} px-6 h-[45px] ml-auto`}>+ Add Conversion</button>
//       </div>

//       <div className="bg-white rounded-xl shadow-sm border border-gray-200">
//         <table className="w-full text-sm text-left">
//           <thead>
//             <tr className="bg-[#063C3F] text-white">
//               {['Conversion No.', 'Date', 'Material In', 'Challan', 'SFG', 'FG Product', 'Qty', 'Status', 'Actions'].map((h) => (
//                 <th key={h} className="px-4 py-5 font-bold">{h}</th>
//               ))}
//             </tr>
//           </thead>
//           <tbody>
//             {rows.length === 0 && (
//               <tr><td colSpan={9} className="p-10 text-center text-gray-400">No records found</td></tr>
//             )}
//             {rows.map((row) => (
//               <tr key={row._id} className="border-b border-gray-200 hover:bg-gray-50 transition">
//                 <td className="px-4 py-5 font-bold text-[#151C26]">{row.conversionNo}</td>
//                 <td className="px-4 py-5">{fmtDate(row.date)}</td>
//                 <td className="px-4 py-5">{row.materialIn?.inwardNo || '-'}</td>
//                 <td className="px-4 py-5">{row.materialIn?.jobWorkOut?.challanNo || '-'}</td>
//                 <td className="px-4 py-5">{sfgName(row.goods)}</td>
//                 <td className="px-4 py-5">{row.product?.name || '-'}</td>
//                 <td className="px-4 py-5">{row.qty}</td>
//                 <td className="px-4 py-5">
//                   <span className={`px-3 py-1 rounded-full text-xs font-medium ${STATUS_CLASS[row.status]}`}>{row.status}</span>
//                 </td>
//                 <td ref={openActionId === row._id ? actionMenuRef : null} className="px-4 py-5 relative">
//                   <button
//                     aria-label="Actions"
//                     className="px-2 text-xl font-bold text-gray-600 rounded-md hover:bg-gray-100"
//                     onClick={() => setOpenActionId(openActionId === row._id ? null : row._id)}
//                   >⋮</button>
//                   {openActionId === row._id && (
//                     <div className="absolute right-4 top-14 w-40 bg-white rounded-lg shadow-lg border border-gray-200 z-50 py-1">
//                       <button className={`${menuItem} text-gray-700`} onClick={() => openModal(row, true)}>View Details</button>
//                       {row.status === 'Draft' && (
//                         <>
//                           <button className={`${menuItem} text-gray-700`} onClick={() => openModal(row)}>Edit</button>
//                           <button className={`${menuItem} text-gray-700`} onClick={() => runAction(row._id, 'post', 'Post this conversion?')}>Post</button>
//                         </>
//                       )}
//                       {row.status !== 'Cancelled' && (
//                         <button className={`${menuItem} text-red-600`} onClick={() => runAction(row._id, 'cancel', 'Cancel this conversion?')}>Cancel</button>
//                       )}
//                       {['Draft', 'Cancelled'].includes(row.status) && (
//                         <button className={`${menuItem} text-red-600`} onClick={() => handleDelete(row)}>Delete</button>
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
//           <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-full flex flex-col overflow-hidden">
//             <div className="flex items-center justify-between px-6 py-4 bg-[#063C3F] text-white">
//               <h2 className="text-xl font-bold">{readOnly ? 'Conversion Details' : editId ? 'Edit Conversion' : 'Add New Conversion'}</h2>
//               <button type="button" onClick={() => setShowModal(false)} aria-label="Close" className="w-9 h-9 rounded-full text-2xl leading-none text-white/80 hover:bg-white/10 hover:text-white">×</button>
//             </div>

//             {readOnly ? (
//               <div className="flex flex-col min-h-0">
//                 <div className="px-6 py-2 overflow-y-auto">
//                   <DetailRow label="Conversion No" value={currentRow.conversionNo} />
//                   <DetailRow label="Date" value={fmtDate(currentRow.date)} />
//                   <DetailRow label="Material In" value={currentRow.materialIn?.inwardNo} />
//                   <DetailRow label="Challan" value={currentRow.materialIn?.jobWorkOut?.challanNo} />
//                   <DetailRow label="SFG" value={sfgName(currentRow.goods)} />
//                   <DetailRow label="FG Product" value={currentRow.product?.name} />
//                   <DetailRow label="Quantity" value={currentRow.qty} />
//                   <DetailRow label="Status" value={currentRow.status} />
//                   <DetailRow label="Remarks" value={currentRow.remarks || '-'} />
//                 </div>
//                 <div className="flex justify-end px-6 py-4 bg-gray-50 border-t border-gray-200">
//                   <button type="button" onClick={() => setShowModal(false)} className="h-[44px] px-6 text-sm border border-gray-300 rounded-lg bg-white text-gray-600 hover:bg-gray-100">Close</button>
//                 </div>
//               </div>
//             ) : (
//               <form onSubmit={handleSubmit} className="flex flex-col min-h-0">
//                 <fieldset className="p-6 space-y-6 overflow-y-auto">
//                   <div>
//                     <SectionTitle>Conversion Details</SectionTitle>
//                     <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
//                       <Field label="Date *">
//                         <input type="date" required value={form.date} onChange={(e) => setValue('date', e.target.value)} className={inputClass} />
//                       </Field>
//                       <Field label="Material In *">
//                         <Select required value={form.materialIn} onChange={(e) => setForm((prev) => ({ ...prev, materialIn: e.target.value, goods: '', qty: '' }))}>
//                           <option value="">Select</option>
//                           {materialInOptions.map((m) => (
//                             <option key={m._id} value={m._id}>{m.inwardNo}</option>
//                           ))}
//                         </Select>
//                       </Field>
//                       <Field label="SFG *">
//                         <Select required value={form.goods} onChange={(e) => setValue('goods', e.target.value)}>
//                           <option value="">Select</option>
//                           {goodsOptions.map((g) => (
//                             <option key={g._id} value={g._id}>
//                               {sfgName(g)}{g.availableQty !== undefined ? ` (Available: ${g.availableQty})` : ''}
//                             </option>
//                           ))}
//                         </Select>
//                       </Field>
//                     </div>
//                   </div>

//                   <div>
//                     <SectionTitle>Output</SectionTitle>
//                     <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
//                       <Field label="FG Product *">
//                         <Select required value={form.product} onChange={(e) => setValue('product', e.target.value)}>
//                           <option value="">Select</option>
//                           {refs.products.map((p) => (
//                             <option key={p._id} value={p._id}>{p.name}</option>
//                           ))}
//                         </Select>
//                       </Field>
//                       <Field label="Quantity *">
//                         <input type="number" required min="0.001" step="any" max={picked?.availableQty} value={form.qty} onChange={(e) => setValue('qty', e.target.value)} className={inputClass} />
//                       </Field>
//                       <Field label="Remarks">
//                         <input value={form.remarks} onChange={(e) => setValue('remarks', e.target.value)} className={inputClass} />
//                       </Field>
//                     </div>
//                   </div>
//                 </fieldset>

//                 <div className="flex justify-end gap-3 px-6 py-4 bg-gray-50 border-t border-gray-200">
//                   <button type="button" onClick={() => setShowModal(false)} className="h-[44px] px-6 text-sm border border-gray-300 rounded-lg bg-white text-gray-600 hover:bg-gray-100">Cancel</button>
//                   <button type="submit" className={`${primaryBtn} h-[44px] px-8`}>{editId ? 'Update' : 'Save'}</button>
//                 </div>
//               </form>
//             )}
//           </div>
//         </div>,
//         document.body
//       )}
//     </div>
//   );
// };

// export default ConvertToFG;