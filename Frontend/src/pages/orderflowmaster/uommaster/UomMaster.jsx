// import React, { useState, useEffect, useRef } from 'react';
// import { createPortal } from 'react-dom';
// import axios from 'axios';
// import BASE_URL from '../../../config/Config';

// const CATEGORIES = ['Weight', 'Count', 'Length', 'Area', 'Volume', 'Packaging', 'Others'];
// const EMPTY_FORM = { code: '', name: '', category: '', status: 'Active' };
// const FONT = { fontFamily: 'Roboto, Helvetica, Arial, sans-serif' };

// const validate = ({ code, name, category }) => {
//   const errors = {};
//   if (!code) errors.code = 'Code is required';
//   else if (!/^[A-Z]{1,10}$/.test(code)) errors.code = 'Code must be 1 to 10 letters only';
//   if (!name) errors.name = 'Name is required';
//   else if (!/^[A-Za-z][A-Za-z ]{1,49}$/.test(name)) errors.name = 'Name must be 2 to 50 letters';
//   if (!CATEGORIES.includes(category)) errors.category = 'Select a category';
//   return errors;
// };

// const checkboxClass = 'w-[18px] h-[18px] align-middle cursor-pointer accent-[#0A5C60]';
// const primaryBtn = 'bg-[#063C3F] text-white rounded-lg text-sm font-semibold hover:bg-[#0A5C60] transition disabled:opacity-50';
// const menuItem = 'w-full text-left px-4 py-2.5 text-sm hover:bg-gray-50';
// const statusClass = (status) =>
//   `px-3 py-1 rounded-full text-xs font-medium ${status === 'Active' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`;

// // Popup is rendered in body so that the navbar does not cover it
// const Modal = ({ title, children }) =>
//   createPortal(
//     <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4" style={{ ...FONT, zIndex: 9999 }}>
//       <div className="bg-white rounded-2xl shadow-xl w-full max-w-xl p-8 max-h-full overflow-y-auto">
//         <h2 className="text-xl font-bold text-[#151C26] mb-5">{title}</h2>
//         {children}
//       </div>
//     </div>,
//     document.body
//   );

// // View details popup: information card, same design as Supplier Details
// const ViewDetails = ({ row, onClose }) =>
//   createPortal(
//     <div className="fixed inset-0 bg-black/50 flex items-center justify-center" style={{ ...FONT, zIndex: 9999, padding: '88px 16px 16px' }}>
//       <div role="dialog" aria-modal="true" aria-label="UOM Details" className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-full flex flex-col overflow-hidden">
//         <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
//           <h2 className="text-xl font-bold text-[#151C26]">UOM Details</h2>
//           <button type="button" onClick={onClose} aria-label="Close" className="text-2xl leading-none text-gray-400 hover:text-gray-600">×</button>
//         </div>
//         <div className="p-6 overflow-y-auto min-h-0 bg-[#F8FFFC] space-y-4">
//           <section className="bg-white border border-gray-200 rounded-xl shadow-sm p-5">
//             <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
//               <h3 className="flex items-center gap-2 text-base font-bold text-[#063C3F]">
//                 <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
//                   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 17L17 3l4 4L7 21l-4-4zM7 13l2 2m1-5l2 2m1-5l2 2" />
//                 </svg>
//                 Basic Information
//               </h3>
//               <span className={statusClass(row.status)}>{row.status === 'Active' ? '✓ ' : ''}{row.status}</span>
//             </div>
//             <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
//               {[['Code', row.code], ['Name', row.name], ['Category', row.category]].map(([label, value]) => (
//                 <div key={label} className={`min-w-0 ${label === 'Code' ? 'sm:col-span-2' : ''}`}>
//                   <dt className="text-xs font-bold uppercase tracking-wide text-gray-500">{label}</dt>
//                   <dd className={`mt-1.5 break-words ${label === 'Code' ? 'font-mono font-bold text-[#063C3F]' : 'text-[#151C26]'}`}>
//                     {value || '-'}
//                   </dd>
//                 </div>
//               ))}
//             </dl>
//           </section>
//           <div className="flex justify-end">
//             <button type="button" onClick={onClose} className="px-6 py-2.5 text-sm bg-white border border-gray-300 rounded-lg text-gray-600 hover:bg-gray-100">Close</button>
//           </div>
//         </div>
//       </div>
//     </div>,
//     document.body
//   );

// const UomMaster = () => {
//   const [rows, setRows] = useState([]);
//   const [search, setSearch] = useState('');
//   const [page, setPage] = useState(1);
//   const [limit, setLimit] = useState(5);
//   const [total, setTotal] = useState(0);
//   const [totalPages, setTotalPages] = useState(1);
//   const [loading, setLoading] = useState(false);
//   const [showModal, setShowModal] = useState(false);
//   const [viewRow, setViewRow] = useState(null);
//   const [editId, setEditId] = useState(null);
//   const [form, setForm] = useState(EMPTY_FORM);
//   const [errors, setErrors] = useState({});
//   const [saveError, setSaveError] = useState('');
//   const [saving, setSaving] = useState(false);
//   const [openActionId, setOpenActionId] = useState(null);
//   const [selected, setSelected] = useState([]);
//   const actionMenuRef = useRef(null);
//   const url = `${BASE_URL}/api/order-flow/uom`;
//   const config = { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } };

//   const allSelected = rows.length > 0 && rows.every((r) => selected.includes(r._id));
//   const someSelected = rows.some((r) => selected.includes(r._id));
//   const toggleAll = () => setSelected(allSelected ? [] : rows.map((r) => r._id));
//   const toggleRow = (id) =>
//     setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

//   // Close action menu on outside click
//   useEffect(() => {
//     const handleClickOutside = (e) => {
//       if (actionMenuRef.current && !actionMenuRef.current.contains(e.target)) setOpenActionId(null);
//     };
//     document.addEventListener('mousedown', handleClickOutside);
//     return () => document.removeEventListener('mousedown', handleClickOutside);
//   }, []);

//   useEffect(() => {
//     setSelected([]);
//     fetchData();
//   }, [page, limit, search]);

//   const fetchData = async () => {
//     setLoading(true);
//     try {
//       const res = await axios.get(url, { ...config, params: { page, limit, search } });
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

//   const openForm = (data, id) => {
//     setForm(data);
//     setEditId(id);
//     setErrors({});
//     setSaveError('');
//     setOpenActionId(null);
//     setShowModal(true);
//   };

//   const handleOpenEdit = (row) =>
//     openForm({
//       code: row.code,
//       name: row.name,
//       category: CATEGORIES.includes(row.category) ? row.category : '',
//       status: row.status
//     }, row._id);

//   const change = (key, value) => {
//     setForm((prev) => ({ ...prev, [key]: value }));
//     setErrors((prev) => ({ ...prev, [key]: undefined }));
//   };

//   const handleSubmit = async (e) => {
//     e.preventDefault();
//     const data = { ...form, code: form.code.trim(), name: form.name.trim() };
//     const found = validate(data);
//     setErrors(found);
//     setSaveError('');
//     if (Object.keys(found).length) return;
//     setSaving(true);
//     try {
//       if (editId) await axios.put(`${url}/${editId}`, data, config);
//       else await axios.post(url, data, config);
//       setShowModal(false);
//       fetchData();
//     } catch (err) {
//       const message = err.response?.data?.message || 'Error saving record';
//       setSaveError(message.replace(/^.*?[Vv]alidation failed: /, ''));
//     } finally {
//       setSaving(false);
//     }
//   };

//   const handleDelete = async (id) => {
//     setOpenActionId(null);
//     if (!window.confirm('Are you sure you want to delete this UOM?')) return;
//     try {
//       await axios.delete(`${url}/${id}`, config);
//       setSelected((prev) => prev.filter((x) => x !== id));
//       fetchData();
//     } catch (err) {
//       alert(err.response?.data?.message || 'Error deleting record');
//     }
//   };

//   const fieldClass = (key) =>
//     `w-full border rounded-lg px-4 py-2.5 text-sm bg-white focus:outline-none focus:border-[#0A5C60] ${errors[key] ? 'border-red-500' : 'border-gray-200'}`;
//   const errorText = (key) => errors[key] && <span className="block mt-1 text-xs font-normal text-red-600">{errors[key]}</span>;
//   const labelClass = 'block text-sm font-medium text-gray-700';

//   return (
//     <div className="p-6 bg-[#F8FFFC] min-h-screen" style={FONT}>
//       <div className="mb-6">
//         <h1 className="text-2xl font-bold text-[#151C26]">Unit of Measure</h1>
//         <p className="text-sm text-gray-600 mt-1">
//           Manage units of measure for procurement, stock, issue, production, and invoicing
//         </p>
//       </div>

//       <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6 flex flex-wrap items-center justify-between gap-4">
//         <div className="relative flex-1 max-w-xl">
//           <input
//             type="text"
//             placeholder="Search by code, name, or category..."
//             value={search}
//             onChange={(e) => { setSearch(e.target.value); setPage(1); }}
//             className="w-full h-[45px] pl-12 pr-4 text-sm border border-gray-300 rounded-lg focus:outline-none focus:border-[#0A5C60]"
//           />
//           <svg className="w-5 h-5 text-gray-400 absolute left-4 top-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
//           </svg>
//         </div>
//         <button onClick={() => openForm(EMPTY_FORM, null)} className={`${primaryBtn} flex items-center gap-3 px-6 h-[45px]`}>
//           <span className="text-xl leading-none">+</span> Add UOM
//         </button>
//       </div>

//       <div className="bg-white rounded-xl shadow-sm border border-gray-200">
//         <table className="w-full text-sm text-left">
//           <thead>
//             <tr className="bg-[#063C3F] text-white">
//               <th className="px-6 py-5 w-20 rounded-tl-xl">
//                 <input
//                   type="checkbox" aria-label="Select all" checked={allSelected}
//                   ref={(el) => { if (el) el.indeterminate = someSelected && !allSelected; }}
//                   onChange={toggleAll} className={checkboxClass}
//                 />
//               </th>
//               {[['Code', 'w-[17%]'], ['Name', 'w-[23%]'], ['Category', 'w-[23%]'], ['Status', 'w-[17%]']].map(([h, width]) => <th key={h} className={`px-3 py-5 font-bold ${width}`}>{h}</th>)}
//               <th className="px-6 py-5 font-bold text-center rounded-tr-xl">Actions</th>
//             </tr>
//           </thead>
//           <tbody>
//             {loading || rows.length === 0 ? (
//               <tr>
//                 <td colSpan={6} className="p-10 text-center text-gray-400">{loading ? 'Loading...' : 'No records found'}</td>
//               </tr>
//             ) : (
//               rows.map((row) => (
//                 <tr key={row._id} className="border-b border-gray-200 hover:bg-gray-50 transition">
//                   <td className="px-6 py-5">
//                     <input
//                       type="checkbox" aria-label={`Select ${row.name}`}
//                       checked={selected.includes(row._id)}
//                       onChange={() => toggleRow(row._id)} className={checkboxClass}
//                     />
//                   </td>
//                   <td className="px-3 py-5 font-bold text-[#151C26]">{row.code}</td>
//                   <td className="px-3 py-5 text-[#151C26]">{row.name}</td>
//                   <td className="px-3 py-5 text-[#151C26]">{row.category || '-'}</td>
//                   <td className="px-3 py-5"><span className={statusClass(row.status)}>{row.status}</span></td>
//                   <td className="px-6 py-5 text-center relative">
//                     <button
//                       onClick={() => setOpenActionId(openActionId === row._id ? null : row._id)}
//                       aria-label="Actions" className="px-2 text-xl font-bold text-gray-600 rounded-md hover:bg-gray-100"
//                     >⋮</button>
//                     {openActionId === row._id && (
//                       <div ref={actionMenuRef} className="absolute right-6 top-14 text-left w-44 bg-white rounded-lg shadow-lg border border-gray-200 z-50 py-1">
//                         <button onClick={() => { setViewRow(row); setOpenActionId(null); }} className={`${menuItem} text-gray-700`}>View Details</button>
//                         <button onClick={() => handleOpenEdit(row)} className={`${menuItem} text-gray-700`}>Edit</button>
//                         <button onClick={() => handleDelete(row._id)} className={`${menuItem} text-red-600`}>Delete</button>
//                       </div>
//                     )}
//                   </td>
//                 </tr>
//               ))
//             )}
//           </tbody>
//         </table>

//         <div className="flex items-center justify-between px-6 py-3 text-xs text-gray-500">
//           <div>
//             Total: {total} record(s)
//             {selected.length > 0 && ` | ${selected.length} selected`}
//           </div>
//           <div className="flex items-center gap-3">
//             <label className="flex items-center gap-1">
//               Rows per page:
//               <select value={limit} onChange={(e) => { setLimit(Number(e.target.value)); setPage(1); }} className="border border-gray-200 rounded px-2 py-1">
//                 {[5, 10, 25, 50].map((n) => <option key={n} value={n}>{n}</option>)}
//               </select>
//             </label>
//             <div>{total === 0 ? 0 : (page - 1) * limit + 1}–{Math.min(page * limit, total)} of {total}</div>
//             <button onClick={() => setPage(page - 1)} disabled={page <= 1} aria-label="Previous page" className="px-2 text-lg disabled:opacity-40">‹</button>
//             <button onClick={() => setPage(page + 1)} disabled={page >= totalPages} aria-label="Next page" className="px-2 text-lg disabled:opacity-40">›</button>
//           </div>
//         </div>
//       </div>

//       {showModal && (
//         <Modal title={editId ? 'Edit UOM' : 'Add New UOM'}>
//           <form onSubmit={handleSubmit} noValidate className="space-y-4">
//             {saveError && <p role="alert" className="p-3 rounded-lg bg-red-50 text-red-800 text-sm">{saveError}</p>}
//             <label className={labelClass}>
//               <span className="block mb-1">Code *</span>
//               <input value={form.code} maxLength={10} placeholder="e.g., KG, PCS, MTR" className={fieldClass('code')}
//                 onChange={(e) => change('code', e.target.value.toUpperCase().replace(/[^A-Z]/g, ''))} />
//               {errorText('code')}
//             </label>
//             <label className={labelClass}>
//               <span className="block mb-1">Name *</span>
//               <input value={form.name} maxLength={50} placeholder="e.g., Kilogram, Pieces, Meter" className={fieldClass('name')}
//                 onChange={(e) => change('name', e.target.value.replace(/[^A-Za-z ]/g, ''))} />
//               {errorText('name')}
//             </label>
//             <label className={labelClass}>
//               <span className="block mb-1">Category *</span>
//               <select value={form.category} className={fieldClass('category')} onChange={(e) => change('category', e.target.value)}>
//                 <option value="">Select Category</option>
//                 {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
//               </select>
//               {errorText('category')}
//             </label>
//             <label className={labelClass}>
//               <span className="block mb-1">Status</span>
//               <select value={form.status} className={fieldClass('status')} onChange={(e) => change('status', e.target.value)}>
//                 <option value="Active">Active</option>
//                 <option value="Inactive">Inactive</option>
//               </select>
//             </label>
//             <div className="flex justify-end gap-3 pt-3">
//               <button type="button" onClick={() => setShowModal(false)} className="px-5 py-2.5 text-sm border border-gray-300 rounded-lg text-gray-600 hover:bg-gray-50">
//                 Cancel
//               </button>
//               <button type="submit" disabled={saving} className={`${primaryBtn} px-5 py-2.5`}>{editId ? 'Update' : 'Save'}</button>
//             </div>
//           </form>
//         </Modal>
//       )}

//       {viewRow && <ViewDetails row={viewRow} onClose={() => setViewRow(null)} />}
//     </div>
//   );
// };

// export default UomMaster;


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

// Delete confirmation popup
const DeleteModal = ({ row, error, deleting, onCancel, onConfirm }) =>
  createPortal(
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4" style={{ ...FONT, zIndex: 9999 }}>
      <div role="alertdialog" aria-modal="true" aria-labelledby="delete-title" className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6">
        <h2 id="delete-title" className="text-lg font-bold text-[#151C26]">Delete {row.name}?</h2>
        <p className="text-sm text-gray-600 mt-2">
          The unit with code <b>{row.code}</b> will be permanently deleted.
        </p>
        {error && <p role="alert" className="mt-3 p-3 rounded-lg bg-red-50 text-red-800 text-sm">{error}</p>}
        <div className="flex justify-end gap-3 mt-6">
          <button type="button" autoFocus onClick={onCancel} disabled={deleting} className="px-5 py-2.5 text-sm border border-gray-300 rounded-lg text-gray-600 hover:bg-gray-100">
            Cancel
          </button>
          <button type="button" onClick={onConfirm} disabled={deleting} className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-red-600 text-white hover:bg-red-700 disabled:opacity-50">
            {deleting ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );

// View details popup: information card, same design as Supplier Details
const ViewDetails = ({ row, onClose }) =>
  createPortal(
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center" style={{ ...FONT, zIndex: 9999, padding: '88px 16px 16px' }}>
      <div role="dialog" aria-modal="true" aria-label="UOM Details" className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-full flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <h2 className="text-xl font-bold text-[#151C26]">UOM Details</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="text-2xl leading-none text-gray-400 hover:text-gray-600">×</button>
        </div>
        <div className="p-6 overflow-y-auto min-h-0 bg-[#F8FFFC] space-y-4">
          <section className="bg-white border border-gray-200 rounded-xl shadow-sm p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <h3 className="flex items-center gap-2 text-base font-bold text-[#063C3F]">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 17L17 3l4 4L7 21l-4-4zM7 13l2 2m1-5l2 2m1-5l2 2" />
                </svg>
                Basic Information
              </h3>
              <span className={statusClass(row.status)}>{row.status === 'Active' ? '✓ ' : ''}{row.status}</span>
            </div>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
              {[['Code', row.code], ['Name', row.name], ['Category', row.category]].map(([label, value]) => (
                <div key={label} className={`min-w-0 ${label === 'Code' ? 'sm:col-span-2' : ''}`}>
                  <dt className="text-xs font-bold uppercase tracking-wide text-gray-500">{label}</dt>
                  <dd className={`mt-1.5 break-words ${label === 'Code' ? 'font-mono font-bold text-[#063C3F]' : 'text-[#151C26]'}`}>
                    {value || '-'}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
          <div className="flex justify-end">
            <button type="button" onClick={onClose} className="px-6 py-2.5 text-sm bg-white border border-gray-300 rounded-lg text-gray-600 hover:bg-gray-100">Close</button>
          </div>
        </div>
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
  const [deleteRow, setDeleteRow] = useState(null);
  const [deleteError, setDeleteError] = useState('');
  const [deleting, setDeleting] = useState(false);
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

  const openDelete = (row) => {
    setOpenActionId(null);
    setDeleteError('');
    setDeleteRow(row);
  };

  const handleDelete = async () => {
    setDeleting(true);
    setDeleteError('');
    try {
      await axios.delete(`${url}/${deleteRow._id}`, config);
      setSelected((prev) => prev.filter((x) => x !== deleteRow._id));
      setDeleteRow(null);
      // If this was the only row on the page, go to the previous page
      if (rows.length === 1 && page > 1) setPage(page - 1);
      else fetchData();
    } catch (err) {
      setDeleteError(err.response?.data?.message || 'Error deleting record');
    } finally {
      setDeleting(false);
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
              {[['Code', 'w-[17%]'], ['Name', 'w-[23%]'], ['Category', 'w-[23%]'], ['Status', 'w-[17%]']].map(([h, width]) => <th key={h} className={`px-3 py-5 font-bold ${width}`}>{h}</th>)}
              <th className="px-6 py-5 font-bold text-center rounded-tr-xl">Actions</th>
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
                  <td className="px-6 py-5 text-center relative">
                    <button
                      onClick={() => setOpenActionId(openActionId === row._id ? null : row._id)}
                      aria-label="Actions" className="px-2 text-xl font-bold text-gray-600 rounded-md hover:bg-gray-100"
                    >⋮</button>
                    {openActionId === row._id && (
                      <div ref={actionMenuRef} className="absolute right-6 top-14 text-left w-44 bg-white rounded-lg shadow-lg border border-gray-200 z-50 py-1">
                        <button onClick={() => { setViewRow(row); setOpenActionId(null); }} className={`${menuItem} text-gray-700`}>View Details</button>
                        <button onClick={() => handleOpenEdit(row)} className={`${menuItem} text-gray-700`}>Edit</button>
                        <button onClick={() => openDelete(row)} className={`${menuItem} text-red-600`}>Delete</button>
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

      {viewRow && <ViewDetails row={viewRow} onClose={() => setViewRow(null)} />}

      {deleteRow && (
        <DeleteModal
          row={deleteRow}
          error={deleteError}
          deleting={deleting}
          onCancel={() => setDeleteRow(null)}
          onConfirm={handleDelete}
        />
      )}
    </div>
  );
};

export default UomMaster;