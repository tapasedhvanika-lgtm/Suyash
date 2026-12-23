import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import axios from 'axios';
import BASE_URL from '../../../config/Config';

const CATEGORIES = ['Weight', 'Count', 'Length', 'Area', 'Volume', 'Packaging', 'Others'];
const EMPTY_FORM = { code: '', name: '', category: '', status: 'Active' };
const FONT = { fontFamily: 'Roboto, Helvetica, Arial, sans-serif' };

const validate = ({ code, name, category }) => {
  const errors = {};
  if (!code) errors.code = 'Code is required';
  else if (!/^[A-Z]{1,10}$/.test(code)) errors.code = 'Code must be 1 to 10 letters only';
  if (!name) errors.name = 'Name is required';
  else if (!/^[A-Za-z][A-Za-z ]{1,49}$/.test(name)) errors.name = 'Name must be 2 to 50 letters';
  if (!CATEGORIES.includes(category)) errors.category = 'Select a category';
  return errors;
};

const checkboxClass = 'w-[18px] h-[18px] align-middle cursor-pointer accent-[#0A5C60]';
const primaryBtn = 'bg-[#063C3F] text-white rounded-lg text-sm font-semibold hover:bg-[#0A5C60] transition disabled:opacity-50';
const menuItem = 'w-full text-left px-4 py-2.5 text-sm hover:bg-gray-50';
const statusClass = (status) =>
  `px-3 py-1 rounded-full text-xs font-medium ${status === 'Active' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`;

// Popup is rendered in body so that the navbar does not cover it
const Modal = ({ title, children }) =>
  createPortal(
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4" style={{ ...FONT, zIndex: 9999 }}>
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-xl p-8 max-h-full overflow-y-auto">
        <h2 className="text-xl font-bold text-[#151C26] mb-5">{title}</h2>
        {children}
      </div>
    </div>,
    document.body
  );

const UomMaster = () => {
  const [rows, setRows] = useState([]);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(5);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [viewRow, setViewRow] = useState(null);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);
  const [openActionId, setOpenActionId] = useState(null);
  const [selected, setSelected] = useState([]);
  const actionMenuRef = useRef(null);
  const url = `${BASE_URL}/api/order-flow/uom`;
  const config = { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } };

  const allSelected = rows.length > 0 && rows.every((r) => selected.includes(r._id));
  const someSelected = rows.some((r) => selected.includes(r._id));
  const toggleAll = () => setSelected(allSelected ? [] : rows.map((r) => r._id));
  const toggleRow = (id) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  // Close action menu on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (actionMenuRef.current && !actionMenuRef.current.contains(e.target)) setOpenActionId(null);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    setSelected([]);
    fetchData();
  }, [page, limit, search]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await axios.get(url, { ...config, params: { page, limit, search } });
      if (res.data.success) {
        setRows(res.data.data);
        setTotal(res.data.pagination.total);
        setTotalPages(res.data.pagination.totalPages);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const openForm = (data, id) => {
    setForm(data);
    setEditId(id);
    setErrors({});
    setSaveError('');
    setOpenActionId(null);
    setShowModal(true);
  };

  const handleOpenEdit = (row) =>
    openForm({
      code: row.code,
      name: row.name,
      category: CATEGORIES.includes(row.category) ? row.category : '',
      status: row.status
    }, row._id);

  const change = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const data = { ...form, code: form.code.trim(), name: form.name.trim() };
    const found = validate(data);
    setErrors(found);
    setSaveError('');
    if (Object.keys(found).length) return;
    setSaving(true);
    try {
      if (editId) await axios.put(`${url}/${editId}`, data, config);
      else await axios.post(url, data, config);
      setShowModal(false);
      fetchData();
    } catch (err) {
      const message = err.response?.data?.message || 'Error saving record';
      setSaveError(message.replace(/^.*?[Vv]alidation failed: /, ''));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    setOpenActionId(null);
    if (!window.confirm('Are you sure you want to delete this UOM?')) return;
    try {
      await axios.delete(`${url}/${id}`, config);
      setSelected((prev) => prev.filter((x) => x !== id));
      fetchData();
    } catch (err) {
      alert(err.response?.data?.message || 'Error deleting record');
    }
  };

  const fieldClass = (key) =>
    `w-full border rounded-lg px-4 py-2.5 text-sm bg-white focus:outline-none focus:border-[#0A5C60] ${errors[key] ? 'border-red-500' : 'border-gray-200'}`;
  const errorText = (key) => errors[key] && <span className="block mt-1 text-xs font-normal text-red-600">{errors[key]}</span>;
  const labelClass = 'block text-sm font-medium text-gray-700';

  return (
    <div className="p-6 bg-[#F8FFFC] min-h-screen" style={FONT}>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-[#151C26]">Unit of Measure</h1>
        <p className="text-sm text-gray-600 mt-1">
          Manage units of measure for procurement, stock, issue, production, and invoicing
        </p>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="relative flex-1 max-w-xl">
          <input
            type="text"
            placeholder="Search by code, name, or category..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="w-full h-[45px] pl-12 pr-4 text-sm border border-gray-300 rounded-lg focus:outline-none focus:border-[#0A5C60]"
          />
          <svg className="w-5 h-5 text-gray-400 absolute left-4 top-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>
        <button onClick={() => openForm(EMPTY_FORM, null)} className={`${primaryBtn} flex items-center gap-3 px-6 h-[45px]`}>
          <span className="text-xl leading-none">+</span> Add UOM
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        <table className="w-full text-sm text-left">
          <thead>
            <tr className="bg-[#063C3F] text-white">
              <th className="px-6 py-5 w-20 rounded-tl-xl">
                <input
                  type="checkbox" aria-label="Select all" checked={allSelected}
                  ref={(el) => { if (el) el.indeterminate = someSelected && !allSelected; }}
                  onChange={toggleAll} className={checkboxClass}
                />
              </th>
              {['Code', 'Name', 'Category', 'Status'].map((h) => <th key={h} className="px-3 py-5 font-bold">{h}</th>)}
              <th className="px-6 py-5 font-bold text-right rounded-tr-xl">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading || rows.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-10 text-center text-gray-400">{loading ? 'Loading...' : 'No records found'}</td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row._id} className="border-b border-gray-200 hover:bg-gray-50 transition">
                  <td className="px-6 py-5">
                    <input
                      type="checkbox" aria-label={`Select ${row.name}`}
                      checked={selected.includes(row._id)}
                      onChange={() => toggleRow(row._id)} className={checkboxClass}
                    />
                  </td>
                  <td className="px-3 py-5 font-bold text-[#151C26]">{row.code}</td>
                  <td className="px-3 py-5 text-[#151C26]">{row.name}</td>
                  <td className="px-3 py-5 text-[#151C26]">{row.category || '-'}</td>
                  <td className="px-3 py-5"><span className={statusClass(row.status)}>{row.status}</span></td>
                  <td className="px-6 py-5 text-right relative">
                    <button
                      onClick={() => setOpenActionId(openActionId === row._id ? null : row._id)}
                      aria-label="Actions" className="px-2 text-xl font-bold text-gray-600 rounded-md hover:bg-gray-100"
                    >⋮</button>
                    {openActionId === row._id && (
                      <div ref={actionMenuRef} className="absolute right-6 top-14 w-44 bg-white rounded-lg shadow-lg border border-gray-200 z-50 py-1">
                        <button onClick={() => { setViewRow(row); setOpenActionId(null); }} className={`${menuItem} text-gray-700`}>View Details</button>
                        <button onClick={() => handleOpenEdit(row)} className={`${menuItem} text-gray-700`}>Edit</button>
                        <button onClick={() => handleDelete(row._id)} className={`${menuItem} text-red-600`}>Delete</button>
                      </div>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        <div className="flex items-center justify-between px-6 py-3 text-xs text-gray-500">
          <div>
            Total: {total} record(s)
            {selected.length > 0 && ` | ${selected.length} selected`}
          </div>
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-1">
              Rows per page:
              <select value={limit} onChange={(e) => { setLimit(Number(e.target.value)); setPage(1); }} className="border border-gray-200 rounded px-2 py-1">
                {[5, 10, 25, 50].map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </label>
            <div>{total === 0 ? 0 : (page - 1) * limit + 1}–{Math.min(page * limit, total)} of {total}</div>
            <button onClick={() => setPage(page - 1)} disabled={page <= 1} aria-label="Previous page" className="px-2 text-lg disabled:opacity-40">‹</button>
            <button onClick={() => setPage(page + 1)} disabled={page >= totalPages} aria-label="Next page" className="px-2 text-lg disabled:opacity-40">›</button>
          </div>
        </div>
      </div>

      {showModal && (
        <Modal title={editId ? 'Edit UOM' : 'Add New UOM'}>
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {saveError && <p role="alert" className="p-3 rounded-lg bg-red-50 text-red-800 text-sm">{saveError}</p>}
            <label className={labelClass}>
              <span className="block mb-1">Code *</span>
              <input value={form.code} maxLength={10} placeholder="e.g., KG, PCS, MTR" className={fieldClass('code')}
                onChange={(e) => change('code', e.target.value.toUpperCase().replace(/[^A-Z]/g, ''))} />
              {errorText('code')}
            </label>
            <label className={labelClass}>
              <span className="block mb-1">Name *</span>
              <input value={form.name} maxLength={50} placeholder="e.g., Kilogram, Pieces, Meter" className={fieldClass('name')}
                onChange={(e) => change('name', e.target.value.replace(/[^A-Za-z ]/g, ''))} />
              {errorText('name')}
            </label>
            <label className={labelClass}>
              <span className="block mb-1">Category *</span>
              <select value={form.category} className={fieldClass('category')} onChange={(e) => change('category', e.target.value)}>
                <option value="">Select Category</option>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              {errorText('category')}
            </label>
            <label className={labelClass}>
              <span className="block mb-1">Status</span>
              <select value={form.status} className={fieldClass('status')} onChange={(e) => change('status', e.target.value)}>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </label>
            <div className="flex justify-end gap-3 pt-3">
              <button type="button" onClick={() => setShowModal(false)} className="px-5 py-2.5 text-sm border border-gray-300 rounded-lg text-gray-600 hover:bg-gray-50">
                Cancel
              </button>
              <button type="submit" disabled={saving} className={`${primaryBtn} px-5 py-2.5`}>{editId ? 'Update' : 'Save'}</button>
            </div>
          </form>
        </Modal>
      )}

      {viewRow && (
        <Modal title="UOM Details">
          <div className="space-y-3 text-sm">
            {[['Code', viewRow.code], ['Name', viewRow.name], ['Category', viewRow.category || '-'], ['Status', viewRow.status]].map(([label, value]) => (
              <div key={label} className="flex justify-between border-b pb-2">
                <span className="text-gray-500">{label}:</span>
                <span className="font-medium">{value}</span>
              </div>
            ))}
          </div>
          <div className="flex justify-end mt-6">
            <button onClick={() => setViewRow(null)} className={`${primaryBtn} px-5 py-2.5`}>Close</button>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default UomMaster;








// import React, { useState, useEffect, useRef } from 'react';
// import axios from 'axios';
// import BASE_URL from '../../../config/Config';

// const UomMaster = () => {
//   const [rows, setRows] = useState([]);
//   const [search, setSearch] = useState('');
//   const [page, setPage] = useState(1);
//   const [limit, setLimit] = useState(5);
//   const [total, setTotal] = useState(0);
//   const [totalPages, setTotalPages] = useState(1);
//   const [loading, setLoading] = useState(false);
//   const [showModal, setShowModal] = useState(false);
//   const [showViewModal, setShowViewModal] = useState(false);
//   const [viewRow, setViewRow] = useState(null);
//   const [editId, setEditId] = useState(null);
//   const [form, setForm] = useState({ code: '', name: '', category: '', status: 'Active' });
//   const [openActionId, setOpenActionId] = useState(null);
//   const [selected, setSelected] = useState([]);
//   const actionMenuRef = useRef(null);
//   const token = localStorage.getItem('token');

//   const allSelected = rows.length > 0 && rows.every((r) => selected.includes(r._id));
//   const someSelected = rows.some((r) => selected.includes(r._id));
//   const toggleAll = () => setSelected(allSelected ? [] : rows.map((r) => r._id));
//   const toggleRow = (id) =>
//     setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

//   // Close action menu on outside click
//   useEffect(() => {
//     const handleClickOutside = (e) => {
//       if (actionMenuRef.current && !actionMenuRef.current.contains(e.target)) {
//         setOpenActionId(null);
//       }
//     };
//     document.addEventListener('mousedown', handleClickOutside);
//     return () => document.removeEventListener('mousedown', handleClickOutside);
//   }, []);

//   // Fetch on mount and when page/limit/search changes
//   useEffect(() => {
//     setSelected([]);
//     fetchData();
//   }, [page, limit, search]);

//   const fetchData = async () => {
//     setLoading(true);
//     try {
//       const res = await axios.get(`${BASE_URL}/api/order-flow/uom`, {
//         params: { page, limit, search },
//         headers: { Authorization: `Bearer ${token}` }
//       });
//       if (res.data.success) {
//         setRows(res.data.data);
//         setTotal(res.data.pagination.total);
//         setTotalPages(res.data.pagination.totalPages);
//       }
//     } catch (err) {
//       console.error(err);
//     } finally {
//       setLoading(false);
//     }
//   };

//   const handleSearchChange = (e) => {
//     setSearch(e.target.value);
//     setPage(1);
//   };

//   const handleOpenAdd = () => {
//     setForm({ code: '', name: '', category: '', status: 'Active' });
//     setEditId(null);
//     setShowModal(true);
//   };

//   const handleOpenEdit = (row) => {
//     setForm({ code: row.code, name: row.name, category: row.category || '', status: row.status });
//     setEditId(row._id);
//     setOpenActionId(null);
//     setShowModal(true);
//   };

//   const handleOpenView = (row) => {
//     setViewRow(row);
//     setOpenActionId(null);
//     setShowViewModal(true);
//   };

//   const handleSubmit = async (e) => {
//     e.preventDefault();
//     try {
//       if (editId) {
//         await axios.put(`${BASE_URL}/api/order-flow/uom/${editId}`, form, {
//           headers: { Authorization: `Bearer ${token}` }
//         });
//       } else {
//         await axios.post(`${BASE_URL}/api/order-flow/uom`, form, {
//           headers: { Authorization: `Bearer ${token}` }
//         });
//       }
//       setShowModal(false);
//       fetchData();
//     } catch (err) {
//       alert(err.response?.data?.message || 'Error saving record');
//     }
//   };

//   const handleDelete = async (id) => {
//     if (!window.confirm('Are you sure you want to delete this UOM?')) return;
//     try {
//       await axios.delete(`${BASE_URL}/api/order-flow/uom/${id}`, {
//         headers: { Authorization: `Bearer ${token}` }
//       });
//       setOpenActionId(null);
//       setSelected((prev) => prev.filter((x) => x !== id));
//       fetchData();
//     } catch (err) {
//       alert(err.response?.data?.message || 'Error deleting record');
//     }
//   };

//   const handlePageChange = (newPage) => {
//     if (newPage >= 1 && newPage <= totalPages) setPage(newPage);
//   };

//   const inputClass =
//     'w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-[#0A5C60]';
//   const checkboxClass = 'w-[18px] h-[18px] align-middle cursor-pointer accent-[#0A5C60]';
//   const primaryBtn =
//     'bg-[#063C3F] text-white rounded-lg text-sm font-semibold hover:bg-[#0A5C60] transition';
//   const statusClass = (status) =>
//     `px-3 py-1 rounded-full text-xs font-medium ${
//       status === 'Active' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
//     }`;

//   return (
//     <div
//       className="p-6 bg-[#F8FFFC] min-h-screen"
//       style={{ fontFamily: 'Roboto, Helvetica, Arial, sans-serif' }}
//     >
//       {/* Header */}
//       <div className="mb-6">
//         <h1 className="text-2xl font-bold text-[#151C26]">Unit of Measure</h1>
//         <p className="text-sm text-gray-600 mt-1">
//           Manage units of measure for procurement, stock, issue, production, and invoicing
//         </p>
//       </div>

//       {/* Search + Add */}
//       <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6 flex flex-wrap items-center justify-between gap-4">
//         <div className="relative flex-1 max-w-xl">
//           <input
//             type="text"
//             placeholder="Search by code, name, or category..."
//             value={search}
//             onChange={handleSearchChange}
//             className="w-full h-[45px] pl-12 pr-4 text-sm border border-gray-300 rounded-lg focus:outline-none focus:border-[#0A5C60]"
//           />
//           <svg className="w-5 h-5 text-gray-400 absolute left-4 top-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
//           </svg>
//         </div>
//         <button onClick={handleOpenAdd} className={`${primaryBtn} flex items-center gap-3 px-6 h-[45px] shadow-sm`}>
//           <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
//           </svg>
//           Add UOM
//         </button>
//       </div>

//       {/* Table */}
//       <div className="bg-white rounded-xl shadow-sm border border-gray-200 relative">
//         <table className="w-full text-sm text-left">
//           <thead>
//             <tr className="bg-[#063C3F] text-white text-sm">
//               <th className="px-6 py-5 w-20 rounded-tl-xl">
//                 <input
//                   type="checkbox"
//                   aria-label="Select all"
//                   checked={allSelected}
//                   ref={(el) => { if (el) el.indeterminate = someSelected && !allSelected; }}
//                   onChange={toggleAll}
//                   className={checkboxClass}
//                 />
//               </th>
//               <th className="px-3 py-5 font-bold">Code</th>
//               <th className="px-3 py-5 font-bold">Name</th>
//               <th className="px-3 py-5 font-bold">Category</th>
//               <th className="px-3 py-5 font-bold">Status</th>
//               <th className="px-6 py-5 font-bold text-right rounded-tr-xl">Actions</th>
//             </tr>
//           </thead>
//           <tbody>
//             {loading ? (
//               <tr>
//                 <td colSpan={6} className="p-10 text-center text-gray-400">Loading...</td>
//               </tr>
//             ) : rows.length === 0 ? (
//               <tr>
//                 <td colSpan={6} className="p-10 text-center text-gray-400">No records found</td>
//               </tr>
//             ) : (
//               rows.map((row) => (
//                 <tr key={row._id} className="border-b border-gray-200 hover:bg-gray-50 transition">
//                   <td className="px-6 py-5">
//                     <input
//                       type="checkbox"
//                       aria-label={`Select ${row.name}`}
//                       checked={selected.includes(row._id)}
//                       onChange={() => toggleRow(row._id)}
//                       className={checkboxClass}
//                     />
//                   </td>
//                   <td className="px-3 py-5 font-bold text-[#151C26]">{row.code}</td>
//                   <td className="px-3 py-5 text-[#151C26]">{row.name}</td>
//                   <td className="px-3 py-5 text-[#151C26]">{row.category || '-'}</td>
//                   <td className="px-3 py-5">
//                     <span className={statusClass(row.status)}>{row.status}</span>
//                   </td>
//                   <td className="px-6 py-5 text-right relative">
//                     <button
//                       onClick={() => setOpenActionId(openActionId === row._id ? null : row._id)}
//                       aria-label="Actions"
//                       className="p-1.5 rounded-md hover:bg-gray-100 text-gray-600"
//                     >
//                       <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
//                         <path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z" />
//                       </svg>
//                     </button>

//                     {openActionId === row._id && (
//                       <div
//                         ref={actionMenuRef}
//                         className="absolute right-6 top-14 w-44 bg-white rounded-lg shadow-lg border border-gray-200 z-50 py-1"
//                       >
//                         <button
//                           onClick={() => handleOpenView(row)}
//                           className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50"
//                         >
//                           <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//                             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
//                             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
//                           </svg>
//                           View Details
//                         </button>
//                         <button
//                           onClick={() => handleOpenEdit(row)}
//                           className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50"
//                         >
//                           <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//                             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
//                           </svg>
//                           Edit
//                         </button>
//                         <button
//                           onClick={() => handleDelete(row._id)}
//                           className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50"
//                         >
//                           <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//                             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
//                           </svg>
//                           Delete
//                         </button>
//                       </div>
//                     )}
//                   </td>
//                 </tr>
//               ))
//             )}
//           </tbody>
//         </table>

//         {/* Pagination footer */}
//         <div className="flex items-center justify-between px-6 py-3 text-xs text-gray-500">
//           <div>
//             Total: {total} record(s)
//             {selected.length > 0 && ` | ${selected.length} selected`}
//           </div>
//           <div className="flex items-center gap-3">
//             <div className="flex items-center gap-1">
//               <span>Rows per page:</span>
//               <select
//                 value={limit}
//                 onChange={(e) => { setLimit(Number(e.target.value)); setPage(1); }}
//                 className="border border-gray-200 rounded px-2 py-1 text-xs"
//               >
//                 {[5, 10, 25, 50].map((n) => <option key={n} value={n}>{n}</option>)}
//               </select>
//             </div>
//             <div>
//               {total === 0 ? '0' : (page - 1) * limit + 1}–{Math.min(page * limit, total)} of {total}
//             </div>
//             <div className="flex gap-1">
//               <button
//                 onClick={() => handlePageChange(page - 1)}
//                 disabled={page === 1}
//                 aria-label="Previous page"
//                 className="px-2 py-1 rounded hover:bg-gray-100 disabled:opacity-40"
//               >
//                 <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//                   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
//                 </svg>
//               </button>
//               <button
//                 onClick={() => handlePageChange(page + 1)}
//                 disabled={page >= totalPages}
//                 aria-label="Next page"
//                 className="px-2 py-1 rounded hover:bg-gray-100 disabled:opacity-40"
//               >
//                 <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//                   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
//                 </svg>
//               </button>
//             </div>
//           </div>
//         </div>
//       </div>

//       {/* Add/Edit Modal */}
//       {showModal && (
//         <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
//           <div className="bg-white rounded-2xl shadow-xl w-full max-w-xl p-8 max-h-[90vh] overflow-y-auto">
//             <h2 className="text-xl font-bold text-[#151C26] mb-5">
//               {editId ? 'Edit UOM' : 'Add New UOM'}
//             </h2>
//             <form onSubmit={handleSubmit} className="space-y-4">
//               <div>
//                 <label className="block text-sm font-medium text-gray-700 mb-1">Code *</label>
//                 <input
//                   type="text" required value={form.code}
//                   onChange={(e) => setForm({ ...form, code: e.target.value })}
//                   className={inputClass}
//                   placeholder="e.g., KG, PCS, MTR"
//                 />
//               </div>
//               <div>
//                 <label className="block text-sm font-medium text-gray-700 mb-1">Name *</label>
//                 <input
//                   type="text" required value={form.name}
//                   onChange={(e) => setForm({ ...form, name: e.target.value })}
//                   className={inputClass}
//                   placeholder="e.g., Kilogram, Pieces, Meter"
//                 />
//               </div>
//               <div>
//                 <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
//                 <select
//                   value={form.category}
//                   onChange={(e) => setForm({ ...form, category: e.target.value })}
//                   className={`${inputClass} bg-white`}
//                 >
//                   <option value="">Select Category</option>
//                   {['Weight', 'Count', 'Length', 'Area', 'Volume', 'Packaging', 'Others', 'Time'].map((c) => (
//                     <option key={c} value={c}>{c}</option>
//                   ))}
//                 </select>
//               </div>
//               <div>
//                 <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
//                 <select
//                   value={form.status}
//                   onChange={(e) => setForm({ ...form, status: e.target.value })}
//                   className={`${inputClass} bg-white`}
//                 >
//                   <option value="Active">Active</option>
//                   <option value="Inactive">Inactive</option>
//                 </select>
//               </div>
//               <div className="flex justify-end gap-3 pt-3">
//                 <button
//                   type="button" onClick={() => setShowModal(false)}
//                   className="px-5 py-2.5 text-sm border border-gray-300 rounded-lg text-gray-600 hover:bg-gray-50"
//                 >
//                   Cancel
//                 </button>
//                 <button type="submit" className={`${primaryBtn} px-5 py-2.5`}>
//                   {editId ? 'Update' : 'Save'}
//                 </button>
//               </div>
//             </form>
//           </div>
//         </div>
//       )}

//       {/* View Modal */}
//       {showViewModal && viewRow && (
//         <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
//           <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
//             <div className="flex items-center justify-between mb-4">
//               <h2 className="text-lg font-bold text-[#151C26]">UOM Details</h2>
//               <button onClick={() => setShowViewModal(false)} aria-label="Close" className="text-gray-400 hover:text-gray-600">
//                 <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//                   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
//                 </svg>
//               </button>
//             </div>
//             <div className="space-y-3 text-sm">
//               {[['Code', viewRow.code], ['Name', viewRow.name], ['Category', viewRow.category || '-']].map(([label, value]) => (
//                 <div key={label} className="flex justify-between border-b pb-2">
//                   <span className="text-gray-500">{label}:</span>
//                   <span className="font-medium">{value}</span>
//                 </div>
//               ))}
//               <div className="flex justify-between">
//                 <span className="text-gray-500">Status:</span>
//                 <span className={statusClass(viewRow.status)}>{viewRow.status}</span>
//               </div>
//             </div>
//             <div className="flex justify-end mt-6">
//               <button onClick={() => setShowViewModal(false)} className={`${primaryBtn} px-5 py-2.5`}>
//                 Close
//               </button>
//             </div>
//           </div>
//         </div>
//       )}
//     </div>
//   );
// };

// export default UomMaster;

