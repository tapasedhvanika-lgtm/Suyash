import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import axios from 'axios';
import BASE_URL from '../../../config/Config';

const BASE = BASE_URL.replace(/\/(api\/?)?$/, '');
const API = `${BASE}/api/order-flow/warehouse`;
const FONT = { fontFamily: 'Roboto, Helvetica, Arial, sans-serif' };
const EMPTY_FORM = { code: '', name: '', location: '', status: 'Active' };
const FIELDS = [
  { key: 'code', label: 'Warehouse ID *', placeholder: 'e.g., WH-001', max: 16 },
  { key: 'name', label: 'Warehouse Name *', placeholder: 'e.g., Main Store', max: 100 },
  { key: 'location', label: 'Location *', placeholder: 'e.g., Satpur MIDC, Nashik', max: 100 },
  { key: 'status', label: 'Status', options: ['Active', 'Inactive'] }
];

const validate = ({ code, name, location }) => {
  const errors = {};
  if (!code) errors.code = 'Warehouse ID is required';
  if (!name) errors.name = 'Name is required';
  else if (name.length < 3) errors.name = 'Name must be at least 3 characters';
  if (!location) errors.location = 'Location is required';
  else if (!/^(?=.*[A-Za-z])[A-Za-z0-9 ,./()-]{3,100}$/.test(location)) {
    errors.location = 'Enter at least 3 characters, including letters';
  }
  return errors;
};

const checkboxClass = 'w-[18px] h-[18px] align-middle cursor-pointer accent-[#0A5C60]';
const primaryBtn = 'bg-[#063C3F] text-white rounded-lg text-sm font-semibold hover:bg-[#0A5C60] transition disabled:opacity-50';
const menuItem = 'w-full text-left px-4 py-2.5 text-sm hover:bg-gray-50';
const statusClass = (status) =>
  `px-3 py-1 rounded-full text-xs font-medium ${status === 'Active' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`;

// Popup is rendered in body so that the navbar does not cover it
const Modal = ({ title, onClose, children }) =>
  createPortal(
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center" style={{ ...FONT, zIndex: 9999, padding: '88px 16px 16px' }}>
      <div role="dialog" aria-modal="true" aria-label={title} className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-full flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <h2 className="text-xl font-bold text-[#151C26]">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="text-2xl leading-none text-gray-400 hover:text-gray-600">×</button>
        </div>
        <div className="p-6 overflow-y-auto min-h-0">{children}</div>
      </div>
    </div>,
    document.body
  );

// View details popup: information card
const ViewDetails = ({ row, onClose }) => (
  <Modal title="Warehouse Details" onClose={onClose}>
    <div className="-m-6 p-6 bg-[#F8FFFC] space-y-4">
      <section className="bg-white border border-gray-200 rounded-xl shadow-sm p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h3 className="flex items-center gap-2 text-base font-bold text-[#063C3F]">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 21V8l9-5 9 5v13M8 21v-8h8v8" />
            </svg>
            Basic Information
          </h3>
          <span className={statusClass(row.status)}>{row.status === 'Active' ? '✓ ' : ''}{row.status}</span>
        </div>
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
          {FIELDS.map((f) => (
            <div key={f.key} className="min-w-0">
              <dt className="text-xs font-bold uppercase tracking-wide text-gray-500">{f.label.replace(' *', '')}</dt>
              <dd className={`mt-1.5 break-words ${f.key === 'code' ? 'font-mono font-bold text-[#063C3F]' : 'text-[#151C26]'}`}>
                {row[f.key] || '-'}
              </dd>
            </div>
          ))}
        </dl>
      </section>
      <div className="flex justify-end">
        <button type="button" onClick={onClose} className="px-6 py-2.5 text-sm bg-white border border-gray-300 rounded-lg text-gray-600 hover:bg-gray-100">Close</button>
      </div>
    </div>
  </Modal>
);

const WarehouseMaster = () => {
  const [rows, setRows] = useState([]);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState({ search: '', page: 1, limit: 5 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [listError, setListError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [viewRow, setViewRow] = useState(null);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);
  const [openActionId, setOpenActionId] = useState(null);
  const [selected, setSelected] = useState([]);
  const [deleteRow, setDeleteRow] = useState(null);
  const [deleteError, setDeleteError] = useState('');
  const [deleting, setDeleting] = useState(false);
  const actionMenuRef = useRef(null);
  const config = { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } };
  const { page, limit } = query;

  const allSelected = rows.length > 0 && rows.every((r) => selected.includes(r._id));
  const someSelected = rows.some((r) => selected.includes(r._id));
  const toggleAll = () => setSelected(allSelected ? [] : rows.map((r) => r._id));
  const toggleRow = (id) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  // Server side pagination and search
  const fetchData = useCallback(async (signal) => {
    setLoading(true);
    setListError('');
    try {
      const res = await axios.get(API, { ...config, params: query, signal });
      const { total: count, totalPages: pages } = res.data.pagination;
      // After deleting the last record of a page, go back one page
      if (query.page > pages) {
        setQuery((q) => ({ ...q, page: pages }));
        return;
      }
      setRows(res.data.data);
      setTotal(count);
      setTotalPages(pages);
      setSelected([]);
    } catch (err) {
      if (axios.isCancel(err)) return;
      setListError(err.response?.data?.message || 'Error loading warehouses');
    }
    setLoading(false);
  }, [query]);

  useEffect(() => {
    const controller = new AbortController();
    fetchData(controller.signal);
    return () => controller.abort();
  }, [fetchData]);

  // Search after the user stops typing
  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery((q) => (q.search === search.trim() ? q : { ...q, search: search.trim(), page: 1 }));
    }, 400);
    return () => clearTimeout(timer);
  }, [search]);

  // Close action menu on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (actionMenuRef.current && !actionMenuRef.current.contains(e.target)) setOpenActionId(null);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const openForm = (data, id) => {
    setForm(data);
    setEditId(id);
    setErrors({});
    setSaveError('');
    setOpenActionId(null);
    setShowModal(true);
  };
  const handleOpenEdit = (row) =>
    openForm(Object.fromEntries(Object.keys(EMPTY_FORM).map((k) => [k, row[k] || EMPTY_FORM[k]])), row._id);

  const handleChange = (field, raw) => {
    const value = field.upper ? raw.toUpperCase() : raw;
    setForm((prev) => ({ ...prev, [field.key]: value }));
    setErrors((prev) => ({ ...prev, [field.key]: undefined }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, v.trim()]));
    const found = validate(data);
    setErrors(found);
    setSaveError('');
    if (Object.keys(found).length) return;
    setSaving(true);
    try {
      if (editId) await axios.put(`${API}/${editId}`, data, config);
      else await axios.post(API, data, config);
      setShowModal(false);
      fetchData();
    } catch (err) {
      const message = err.response?.data?.message || 'Error saving record';
      setSaveError(message.replace(/^.*?[Vv]alidation failed: /, ''));
    } finally {
      setSaving(false);
    }
  };

  const askDelete = (row) => {
    setDeleteError('');
    setDeleteRow(row);
    setOpenActionId(null);
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await axios.delete(`${API}/${deleteRow._id}`, config);
      setDeleteRow(null);
      fetchData();
    } catch (err) {
      setDeleteError(err.response?.data?.message || 'Error deleting record');
    } finally {
      setDeleting(false);
    }
  };

  const goTo = (next) => setQuery((q) => ({ ...q, page: next }));

  return (
    <div className="p-6 bg-[#F8FFFC] min-h-screen" style={FONT}>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-[#151C26]">Warehouse / Location</h1>
        <p className="text-sm text-gray-600 mt-1">Manage stores, warehouses and job-work locations where stock is kept</p>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="relative flex-1 max-w-xl">
          <input
            type="text"
            placeholder="Search by code, name, location..."
            aria-label="Search warehouses"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full h-[45px] pl-12 pr-4 text-sm border border-gray-300 rounded-lg focus:outline-none focus:border-[#0A5C60]"
          />
          <svg className="w-5 h-5 text-gray-400 absolute left-4 top-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>
        <button onClick={() => openForm(EMPTY_FORM, null)} className={`${primaryBtn} flex items-center gap-3 px-6 h-[45px]`}>
          <span className="text-xl leading-none">+</span> Add Location
        </button>
      </div>

      {listError && <p role="alert" className="mb-4 p-3 rounded-lg bg-red-50 text-red-800 text-sm">{listError}</p>}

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
              {[['Code', 'w-[18%]'], ['Name', 'w-[28%]'], ['Location', 'w-[28%]'], ['Status', 'w-[14%]']].map(([h, width]) => (
                <th key={h} className={`px-3 py-5 font-bold ${width}`}>{h}</th>
              ))}
              <th className="px-6 py-5 font-bold text-center rounded-tr-xl">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading || rows.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-10 text-center text-gray-400">{loading ? 'Loading...' : 'No locations found'}</td>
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
                  <td className="px-3 py-5 text-[#151C26]">{row.location}</td>
                  <td className="px-3 py-5"><span className={statusClass(row.status)}>{row.status}</span></td>
                  <td className="px-6 py-5 text-center relative">
                    <button
                      onClick={() => setOpenActionId(openActionId === row._id ? null : row._id)}
                      aria-label="Actions" className="px-2 text-xl font-bold text-gray-600 rounded-md hover:bg-gray-100"
                    >⋮</button>
                    {openActionId === row._id && (
                      <div ref={actionMenuRef} className="absolute right-6 top-14 text-left w-40 bg-white rounded-lg shadow-lg border border-gray-200 z-50 py-1">
                        <button onClick={() => { setViewRow(row); setOpenActionId(null); }} className={`${menuItem} text-gray-700`}>View Details</button>
                        <button onClick={() => handleOpenEdit(row)} className={`${menuItem} text-gray-700`}>Edit</button>
                        <button onClick={() => askDelete(row)} className={`${menuItem} text-red-600`}>Delete</button>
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
              <select
                value={limit}
                onChange={(e) => setQuery((q) => ({ ...q, page: 1, limit: Number(e.target.value) }))}
                className="border border-gray-200 rounded px-2 py-1"
              >
                {[5, 10, 25, 50].map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </label>
            <div>{total === 0 ? 0 : (page - 1) * limit + 1}–{Math.min(page * limit, total)} of {total}</div>
            <button onClick={() => goTo(page - 1)} disabled={loading || page <= 1} aria-label="Previous page" className="px-2 text-lg disabled:opacity-40">‹</button>
            <button onClick={() => goTo(page + 1)} disabled={loading || page >= totalPages} aria-label="Next page" className="px-2 text-lg disabled:opacity-40">›</button>
          </div>
        </div>
      </div>

      {showModal && (
        <Modal title={editId ? 'Edit Warehouse' : 'Add Warehouse'} onClose={() => setShowModal(false)}>
          <form onSubmit={handleSubmit} noValidate>
            {saveError && <p role="alert" className="mb-4 p-3 rounded-lg bg-red-50 text-red-800 text-sm">{saveError}</p>}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {FIELDS.map((f) => {
                const props = {
                  value: form[f.key],
                  onChange: (e) => handleChange(f, e.target.value),
                  'aria-invalid': !!errors[f.key],
                  className: `w-full border rounded-lg px-3 py-2.5 text-sm bg-white focus:outline-none focus:border-[#0A5C60] ${errors[f.key] ? 'border-red-500' : 'border-gray-300'}`
                };
                return (
                  <label key={f.key} className="block text-sm font-medium text-gray-700">
                    <span className="block mb-1">{f.label}</span>
                    {f.options ? (
                      <select {...props}>{f.options.map((o) => <option key={o} value={o}>{o}</option>)}</select>
                    ) : (
                      <input {...props} maxLength={f.max} placeholder={f.placeholder} />
                    )}
                    {errors[f.key] && <span className="block mt-1 text-xs font-normal text-red-600">{errors[f.key]}</span>}
                  </label>
                );
              })}
            </div>
            <div className="flex justify-end gap-3 pt-5">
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
        <Modal title="Delete Warehouse" onClose={() => setDeleteRow(null)}>
          {deleteError && <p role="alert" className="mb-4 p-3 rounded-lg bg-red-50 text-red-800 text-sm">{deleteError}</p>}
          <p className="text-sm text-gray-700">
            Are you sure you want to delete <b>{deleteRow.name}</b> ({deleteRow.code})? This cannot be undone.
          </p>
          <div className="flex justify-end gap-3 pt-6">
            <button type="button" onClick={() => setDeleteRow(null)} className="px-5 py-2.5 text-sm border border-gray-300 rounded-lg text-gray-600 hover:bg-gray-50">
              Cancel
            </button>
            <button type="button" onClick={handleDelete} disabled={deleting} className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-red-600 text-white hover:bg-red-700 disabled:opacity-50">
              {deleting ? 'Deleting...' : 'Delete'}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default WarehouseMaster;

// import React, { useState, useEffect, useRef, useCallback } from 'react';
// import { createPortal } from 'react-dom';
// import axios from 'axios';
// import BASE_URL from '../../../config/Config';

// const BASE = BASE_URL.replace(/\/(api\/?)?$/, '');
// const API = `${BASE}/api/order-flow/warehouse`;
// const FONT = { fontFamily: 'Roboto, Helvetica, Arial, sans-serif' };
// const EMPTY_FORM = { code: '', name: '', location: '', status: 'Active' };
// const FIELDS = [
//   { key: 'code', label: 'Warehouse ID *', placeholder: 'e.g., WH-001', upper: true, max: 16 },
//   { key: 'name', label: 'Warehouse Name *', placeholder: 'e.g., Main Store', max: 100 },
//   { key: 'location', label: 'Location *', placeholder: 'e.g., Satpur MIDC, Nashik', max: 100 },
//   { key: 'status', label: 'Status', options: ['Active', 'Inactive'] }
// ];

// const validate = ({ code, name, location }) => {
//   const errors = {};
//   if (!code) errors.code = 'Warehouse ID is required';
//   else if (!/^[A-Z]{2,5}-[A-Z0-9]{2,10}$/.test(code)) errors.code = 'ID must look like WH-001 or WH-FG02';
//   if (!name) errors.name = 'Name is required';
//   else if (name.length < 3) errors.name = 'Name must be at least 3 characters';
//   if (!location) errors.location = 'Location is required';
//   else if (!/^(?=.*[A-Za-z])[A-Za-z0-9 ,./()-]{3,100}$/.test(location)) {
//     errors.location = 'Enter at least 3 characters, including letters';
//   }
//   return errors;
// };

// const checkboxClass = 'w-[18px] h-[18px] align-middle cursor-pointer accent-[#0A5C60]';
// const primaryBtn = 'bg-[#063C3F] text-white rounded-lg text-sm font-semibold hover:bg-[#0A5C60] transition disabled:opacity-50';
// const menuItem = 'w-full text-left px-4 py-2.5 text-sm hover:bg-gray-50';
// const statusClass = (status) =>
//   `px-3 py-1 rounded-full text-xs font-medium ${status === 'Active' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`;

// // Popup is rendered in body so that the navbar does not cover it
// const Modal = ({ title, onClose, children }) =>
//   createPortal(
//     <div className="fixed inset-0 bg-black/50 flex items-center justify-center" style={{ ...FONT, zIndex: 9999, padding: '88px 16px 16px' }}>
//       <div role="dialog" aria-modal="true" aria-label={title} className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-full flex flex-col overflow-hidden">
//         <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
//           <h2 className="text-xl font-bold text-[#151C26]">{title}</h2>
//           <button type="button" onClick={onClose} aria-label="Close" className="text-2xl leading-none text-gray-400 hover:text-gray-600">×</button>
//         </div>
//         <div className="p-6 overflow-y-auto min-h-0">{children}</div>
//       </div>
//     </div>,
//     document.body
//   );

// // View details popup: information card
// const ViewDetails = ({ row, onClose }) => (
//   <Modal title="Warehouse Details" onClose={onClose}>
//     <div className="-m-6 p-6 bg-[#F8FFFC] space-y-4">
//       <section className="bg-white border border-gray-200 rounded-xl shadow-sm p-5">
//         <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
//           <h3 className="flex items-center gap-2 text-base font-bold text-[#063C3F]">
//             <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
//               <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 21V8l9-5 9 5v13M8 21v-8h8v8" />
//             </svg>
//             Basic Information
//           </h3>
//           <span className={statusClass(row.status)}>{row.status === 'Active' ? '✓ ' : ''}{row.status}</span>
//         </div>
//         <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
//           {FIELDS.map((f) => (
//             <div key={f.key} className="min-w-0">
//               <dt className="text-xs font-bold uppercase tracking-wide text-gray-500">{f.label.replace(' *', '')}</dt>
//               <dd className={`mt-1.5 break-words ${f.key === 'code' ? 'font-mono font-bold text-[#063C3F]' : 'text-[#151C26]'}`}>
//                 {row[f.key] || '-'}
//               </dd>
//             </div>
//           ))}
//         </dl>
//       </section>
//       <div className="flex justify-end">
//         <button type="button" onClick={onClose} className="px-6 py-2.5 text-sm bg-white border border-gray-300 rounded-lg text-gray-600 hover:bg-gray-100">Close</button>
//       </div>
//     </div>
//   </Modal>
// );

// const WarehouseMaster = () => {
//   const [rows, setRows] = useState([]);
//   const [search, setSearch] = useState('');
//   const [query, setQuery] = useState({ search: '', page: 1, limit: 5 });
//   const [total, setTotal] = useState(0);
//   const [totalPages, setTotalPages] = useState(1);
//   const [loading, setLoading] = useState(false);
//   const [listError, setListError] = useState('');
//   const [showModal, setShowModal] = useState(false);
//   const [viewRow, setViewRow] = useState(null);
//   const [editId, setEditId] = useState(null);
//   const [form, setForm] = useState(EMPTY_FORM);
//   const [errors, setErrors] = useState({});
//   const [saveError, setSaveError] = useState('');
//   const [saving, setSaving] = useState(false);
//   const [openActionId, setOpenActionId] = useState(null);
//   const [selected, setSelected] = useState([]);
//   const [deleteRow, setDeleteRow] = useState(null);
//   const [deleteError, setDeleteError] = useState('');
//   const [deleting, setDeleting] = useState(false);
//   const actionMenuRef = useRef(null);
//   const config = { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } };
//   const { page, limit } = query;

//   const allSelected = rows.length > 0 && rows.every((r) => selected.includes(r._id));
//   const someSelected = rows.some((r) => selected.includes(r._id));
//   const toggleAll = () => setSelected(allSelected ? [] : rows.map((r) => r._id));
//   const toggleRow = (id) =>
//     setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

//   // Server side pagination and search
//   const fetchData = useCallback(async (signal) => {
//     setLoading(true);
//     setListError('');
//     try {
//       const res = await axios.get(API, { ...config, params: query, signal });
//       const { total: count, totalPages: pages } = res.data.pagination;
//       // After deleting the last record of a page, go back one page
//       if (query.page > pages) {
//         setQuery((q) => ({ ...q, page: pages }));
//         return;
//       }
//       setRows(res.data.data);
//       setTotal(count);
//       setTotalPages(pages);
//       setSelected([]);
//     } catch (err) {
//       if (axios.isCancel(err)) return;
//       setListError(err.response?.data?.message || 'Error loading warehouses');
//     }
//     setLoading(false);
//   }, [query]);

//   useEffect(() => {
//     const controller = new AbortController();
//     fetchData(controller.signal);
//     return () => controller.abort();
//   }, [fetchData]);

//   // Search after the user stops typing
//   useEffect(() => {
//     const timer = setTimeout(() => {
//       setQuery((q) => (q.search === search.trim() ? q : { ...q, search: search.trim(), page: 1 }));
//     }, 400);
//     return () => clearTimeout(timer);
//   }, [search]);

//   // Close action menu on outside click
//   useEffect(() => {
//     const handleClickOutside = (e) => {
//       if (actionMenuRef.current && !actionMenuRef.current.contains(e.target)) setOpenActionId(null);
//     };
//     document.addEventListener('mousedown', handleClickOutside);
//     return () => document.removeEventListener('mousedown', handleClickOutside);
//   }, []);

//   const openForm = (data, id) => {
//     setForm(data);
//     setEditId(id);
//     setErrors({});
//     setSaveError('');
//     setOpenActionId(null);
//     setShowModal(true);
//   };
//   const handleOpenEdit = (row) =>
//     openForm(Object.fromEntries(Object.keys(EMPTY_FORM).map((k) => [k, row[k] || EMPTY_FORM[k]])), row._id);

//   const handleChange = (field, raw) => {
//     const value = field.upper ? raw.toUpperCase() : raw;
//     setForm((prev) => ({ ...prev, [field.key]: value }));
//     setErrors((prev) => ({ ...prev, [field.key]: undefined }));
//   };

//   const handleSubmit = async (e) => {
//     e.preventDefault();
//     const data = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, v.trim()]));
//     const found = validate(data);
//     setErrors(found);
//     setSaveError('');
//     if (Object.keys(found).length) return;
//     setSaving(true);
//     try {
//       if (editId) await axios.put(`${API}/${editId}`, data, config);
//       else await axios.post(API, data, config);
//       setShowModal(false);
//       fetchData();
//     } catch (err) {
//       const message = err.response?.data?.message || 'Error saving record';
//       setSaveError(message.replace(/^.*?[Vv]alidation failed: /, ''));
//     } finally {
//       setSaving(false);
//     }
//   };

//   const askDelete = (row) => {
//     setDeleteError('');
//     setDeleteRow(row);
//     setOpenActionId(null);
//   };

//   const handleDelete = async () => {
//     setDeleting(true);
//     try {
//       await axios.delete(`${API}/${deleteRow._id}`, config);
//       setDeleteRow(null);
//       fetchData();
//     } catch (err) {
//       setDeleteError(err.response?.data?.message || 'Error deleting record');
//     } finally {
//       setDeleting(false);
//     }
//   };

//   const goTo = (next) => setQuery((q) => ({ ...q, page: next }));

//   return (
//     <div className="p-6 bg-[#F8FFFC] min-h-screen" style={FONT}>
//       <div className="mb-6">
//         <h1 className="text-2xl font-bold text-[#151C26]">Warehouse / Location</h1>
//         <p className="text-sm text-gray-600 mt-1">Manage stores, warehouses and job-work locations where stock is kept</p>
//       </div>

//       <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6 flex flex-wrap items-center justify-between gap-4">
//         <div className="relative flex-1 max-w-xl">
//           <input
//             type="text"
//             placeholder="Search by code, name, location..."
//             aria-label="Search warehouses"
//             value={search}
//             onChange={(e) => setSearch(e.target.value)}
//             className="w-full h-[45px] pl-12 pr-4 text-sm border border-gray-300 rounded-lg focus:outline-none focus:border-[#0A5C60]"
//           />
//           <svg className="w-5 h-5 text-gray-400 absolute left-4 top-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
//           </svg>
//         </div>
//         <button onClick={() => openForm(EMPTY_FORM, null)} className={`${primaryBtn} flex items-center gap-3 px-6 h-[45px]`}>
//           <span className="text-xl leading-none">+</span> Add Location
//         </button>
//       </div>

//       {listError && <p role="alert" className="mb-4 p-3 rounded-lg bg-red-50 text-red-800 text-sm">{listError}</p>}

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
//               {[['Code', 'w-[18%]'], ['Name', 'w-[28%]'], ['Location', 'w-[28%]'], ['Status', 'w-[14%]']].map(([h, width]) => (
//                 <th key={h} className={`px-3 py-5 font-bold ${width}`}>{h}</th>
//               ))}
//               <th className="px-6 py-5 font-bold text-center rounded-tr-xl">Actions</th>
//             </tr>
//           </thead>
//           <tbody>
//             {loading || rows.length === 0 ? (
//               <tr>
//                 <td colSpan={6} className="p-10 text-center text-gray-400">{loading ? 'Loading...' : 'No locations found'}</td>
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
//                   <td className="px-3 py-5 text-[#151C26]">{row.location}</td>
//                   <td className="px-3 py-5"><span className={statusClass(row.status)}>{row.status}</span></td>
//                   <td className="px-6 py-5 text-center relative">
//                     <button
//                       onClick={() => setOpenActionId(openActionId === row._id ? null : row._id)}
//                       aria-label="Actions" className="px-2 text-xl font-bold text-gray-600 rounded-md hover:bg-gray-100"
//                     >⋮</button>
//                     {openActionId === row._id && (
//                       <div ref={actionMenuRef} className="absolute right-6 top-14 text-left w-40 bg-white rounded-lg shadow-lg border border-gray-200 z-50 py-1">
//                         <button onClick={() => { setViewRow(row); setOpenActionId(null); }} className={`${menuItem} text-gray-700`}>View Details</button>
//                         <button onClick={() => handleOpenEdit(row)} className={`${menuItem} text-gray-700`}>Edit</button>
//                         <button onClick={() => askDelete(row)} className={`${menuItem} text-red-600`}>Delete</button>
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
//               <select
//                 value={limit}
//                 onChange={(e) => setQuery((q) => ({ ...q, page: 1, limit: Number(e.target.value) }))}
//                 className="border border-gray-200 rounded px-2 py-1"
//               >
//                 {[5, 10, 25, 50].map((n) => <option key={n} value={n}>{n}</option>)}
//               </select>
//             </label>
//             <div>{total === 0 ? 0 : (page - 1) * limit + 1}–{Math.min(page * limit, total)} of {total}</div>
//             <button onClick={() => goTo(page - 1)} disabled={loading || page <= 1} aria-label="Previous page" className="px-2 text-lg disabled:opacity-40">‹</button>
//             <button onClick={() => goTo(page + 1)} disabled={loading || page >= totalPages} aria-label="Next page" className="px-2 text-lg disabled:opacity-40">›</button>
//           </div>
//         </div>
//       </div>

//       {showModal && (
//         <Modal title={editId ? 'Edit Warehouse' : 'Add Warehouse'} onClose={() => setShowModal(false)}>
//           <form onSubmit={handleSubmit} noValidate>
//             {saveError && <p role="alert" className="mb-4 p-3 rounded-lg bg-red-50 text-red-800 text-sm">{saveError}</p>}
//             <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
//               {FIELDS.map((f) => {
//                 const props = {
//                   value: form[f.key],
//                   onChange: (e) => handleChange(f, e.target.value),
//                   'aria-invalid': !!errors[f.key],
//                   className: `w-full border rounded-lg px-3 py-2.5 text-sm bg-white focus:outline-none focus:border-[#0A5C60] ${errors[f.key] ? 'border-red-500' : 'border-gray-300'}`
//                 };
//                 return (
//                   <label key={f.key} className="block text-sm font-medium text-gray-700">
//                     <span className="block mb-1">{f.label}</span>
//                     {f.options ? (
//                       <select {...props}>{f.options.map((o) => <option key={o} value={o}>{o}</option>)}</select>
//                     ) : (
//                       <input {...props} maxLength={f.max} placeholder={f.placeholder} />
//                     )}
//                     {errors[f.key] && <span className="block mt-1 text-xs font-normal text-red-600">{errors[f.key]}</span>}
//                   </label>
//                 );
//               })}
//             </div>
//             <div className="flex justify-end gap-3 pt-5">
//               <button type="button" onClick={() => setShowModal(false)} className="px-5 py-2.5 text-sm border border-gray-300 rounded-lg text-gray-600 hover:bg-gray-50">
//                 Cancel
//               </button>
//               <button type="submit" disabled={saving} className={`${primaryBtn} px-5 py-2.5`}>{editId ? 'Update' : 'Save'}</button>
//             </div>
//           </form>
//         </Modal>
//       )}

//       {viewRow && <ViewDetails row={viewRow} onClose={() => setViewRow(null)} />}

//       {deleteRow && (
//         <Modal title="Delete Warehouse" onClose={() => setDeleteRow(null)}>
//           {deleteError && <p role="alert" className="mb-4 p-3 rounded-lg bg-red-50 text-red-800 text-sm">{deleteError}</p>}
//           <p className="text-sm text-gray-700">
//             Are you sure you want to delete <b>{deleteRow.name}</b> ({deleteRow.code})? This cannot be undone.
//           </p>
//           <div className="flex justify-end gap-3 pt-6">
//             <button type="button" onClick={() => setDeleteRow(null)} className="px-5 py-2.5 text-sm border border-gray-300 rounded-lg text-gray-600 hover:bg-gray-50">
//               Cancel
//             </button>
//             <button type="button" onClick={handleDelete} disabled={deleting} className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-red-600 text-white hover:bg-red-700 disabled:opacity-50">
//               {deleting ? 'Deleting...' : 'Delete'}
//             </button>
//           </div>
//         </Modal>
//       )}
//     </div>
//   );
// };

// export default WarehouseMaster;

