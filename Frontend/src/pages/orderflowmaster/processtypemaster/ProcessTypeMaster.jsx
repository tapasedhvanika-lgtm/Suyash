import React, { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import axios from 'axios';
import BASE_URL from '../../../config/Config';

const FONT = { fontFamily: 'Roboto, Helvetica, Arial, sans-serif' };

const API = `${BASE_URL}/api/order-flow/process-type`;
const authConfig = () => ({ headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } });

const EMPTY_FORM = { name: '', description: '', status: 'Active' };
const PAGE_SIZES = [5, 10, 25, 50];

const inputClass = 'w-full border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-[#0A5C60]';
const checkboxClass = 'w-[18px] h-[18px] align-middle cursor-pointer accent-[#0A5C60]';
const primaryBtn = 'bg-[#063C3F] text-white rounded-lg text-sm font-semibold hover:bg-[#0A5C60] transition disabled:opacity-50';
const menuItem = 'w-full text-left px-4 py-2.5 text-sm hover:bg-gray-50';
const fieldClass = (error, extra = 'bg-white') => `${inputClass} ${error ? 'border-red-500' : 'border-gray-300'} ${extra}`;
const statusClass = (status) =>
  `px-3 py-1 rounded-full text-xs font-medium ${status === 'Active' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`;

// Show the message sent by the server, not "Request failed with status code 409"
const errorText = (err, fallback) =>
  (err.response?.data?.message || err.message || fallback).replace(/^.*?[Vv]alidation failed: /, '');

const validate = (form) => {
  const errors = {};
  const name = form.name.trim().replace(/\s+/g, ' ');
  if (!name) errors.name = 'This field is required';
  else if (name.length < 2 || name.length > 50) errors.name = 'Use 2 to 50 characters';
  else if (!/^[A-Za-z0-9][A-Za-z0-9 &/().+-]*$/.test(name)) errors.name = 'Only letters, numbers, spaces and & / ( ) . + -';
  else if (!/[A-Za-z]/.test(name)) errors.name = 'Enter at least one letter';
  if (form.description.trim().length > 250) errors.description = 'Use at most 250 characters';
  return errors;
};

const ErrorText = ({ text }) => (text ? <span className="block mt-1 text-xs font-normal text-red-600">{text}</span> : null);

// Popup is rendered in body so that the navbar does not cover it
const Modal = ({ title, onClose, children }) =>
  createPortal(
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center" style={{ ...FONT, zIndex: 9999, padding: '88px 16px 16px' }}>
      <div role="dialog" aria-modal="true" aria-label={title} className="bg-white rounded-2xl shadow-xl w-full max-w-3xl max-h-full flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <h2 className="text-xl font-bold text-[#151C26]">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="text-2xl leading-none text-gray-400 hover:text-gray-600">×</button>
        </div>
        <div className="p-6 overflow-y-auto min-h-0">{children}</div>
      </div>
    </div>,
    document.body
  );

const Card = ({ title, badge, children }) => (
  <section className="bg-white border border-gray-200 rounded-xl shadow-sm p-5">
    <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
      <h3 className="text-base font-bold text-[#063C3F]">{title}</h3>
      {badge}
    </div>
    {children}
  </section>
);

const Details = ({ items }) => (
  <dl className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-4">
    {items.map(([name, value, wide]) => (
      <div key={name} className={`min-w-0 ${wide ? 'col-span-2 sm:col-span-3' : ''}`}>
        <dt className="text-xs font-bold uppercase tracking-wide text-gray-500">{name}</dt>
        <dd className="mt-1.5 break-words text-[#151C26]">{value || '-'}</dd>
      </div>
    ))}
  </dl>
);

const ViewDetails = ({ row, onClose }) => (
  <Modal title="Process Type Details" onClose={onClose}>
    <div className="-m-6 p-6 bg-[#F8FFFC] space-y-4">
      <Card title="Basic Information" badge={<span className={statusClass(row.status)}>{row.status}</span>}>
        <Details items={[['Process Name', row.name, true], ['Description', row.description, true]]} />
      </Card>
      <div className="flex justify-end">
        <button type="button" onClick={onClose} className="px-6 py-2.5 text-sm bg-white border border-gray-300 rounded-lg text-gray-600 hover:bg-gray-100">Close</button>
      </div>
    </div>
  </Modal>
);

export default function ProcessTypeMaster() {
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState({ search: '', status: '', page: 1, limit: 5 });
  const [result, setResult] = useState({ data: [], total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);
  const [openActionId, setOpenActionId] = useState(null);
  const [viewRow, setViewRow] = useState(null);
  const [selected, setSelected] = useState([]);
  const [deleteRow, setDeleteRow] = useState(null);
  const [deleteError, setDeleteError] = useState('');
  const [deleting, setDeleting] = useState(false);

  useEffect(() => { setSelected([]); }, [result]);

  // Close action menu on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (!e.target.closest('[data-action-menu]')) setOpenActionId(null);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Search after the user stops typing
  useEffect(() => {
    const t = setTimeout(() => {
      setQuery((q) => (q.search === search.trim() ? q : { ...q, search: search.trim(), page: 1 }));
    }, 400);
    return () => clearTimeout(t);
  }, [search]);

  // Server-side search, filter and pagination
  const load = useCallback(async (signal) => {
    setLoading(true);
    setError('');
    try {
      const { data: res } = await axios.get(API, { ...authConfig(), params: query, signal });
      const { total, totalPages } = res.pagination;
      // After deleting the last record of a page, go back one page
      if (query.page > totalPages) setQuery((q) => ({ ...q, page: totalPages }));
      else setResult({ data: res.data, total, totalPages });
    } catch (err) {
      if (signal?.aborted) return;
      setError(errorText(err, 'Error loading process types'));
    }
    if (!signal?.aborted) setLoading(false);
  }, [query]);

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load]);

  const openForm = (row) => {
    setErrors({});
    setSaveError('');
    setOpenActionId(null);
    setForm(row ? { _id: row._id, name: row.name, description: row.description || '', status: row.status } : { ...EMPTY_FORM });
  };

  const change = (key, value) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const save = async (e) => {
    e.preventDefault();
    const found = validate(form);
    setErrors(found);
    setSaveError('');
    if (Object.keys(found).length) return;

    setSaving(true);
    try {
      const { _id, ...payload } = form;
      payload.name = payload.name.trim().replace(/\s+/g, ' ');
      payload.description = payload.description.trim();
      if (_id) await axios.put(`${API}/${_id}`, payload, authConfig());
      else await axios.post(API, payload, authConfig());
      setForm(null);
      await load();
    } catch (err) {
      setSaveError(errorText(err, 'Error saving process type'));
    } finally {
      setSaving(false);
    }
  };

  const askDelete = (row) => {
    setOpenActionId(null);
    setDeleteError('');
    setDeleteRow(row);
  };

  const remove = async () => {
    setDeleting(true);
    try {
      await axios.delete(`${API}/${deleteRow._id}`, authConfig());
      setDeleteRow(null);
      await load();
    } catch (err) {
      setDeleteError(errorText(err, 'Error deleting process type'));
    } finally {
      setDeleting(false);
    }
  };

  const goTo = (page) => setQuery((q) => ({ ...q, page }));
  const allSelected = result.data.length > 0 && selected.length === result.data.length;
  const toggleAll = () => setSelected(allSelected ? [] : result.data.map((r) => r._id));
  const toggleRow = (id) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  return (
    <div className="p-6 bg-[#F8FFFC] min-h-screen" style={FONT}>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-[#151C26]">Process Type</h1>
        <p className="text-sm text-gray-600 mt-1">
          Manage job work process types such as Plating, Paint and Polish
        </p>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4 flex-1">
          <div className="relative flex-1 min-w-[240px] max-w-xl">
            <input
              type="text"
              placeholder="Search by process name or description..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full h-[45px] pl-12 pr-4 text-sm border border-gray-300 rounded-lg focus:outline-none focus:border-[#0A5C60]"
            />
            <svg className="w-5 h-5 text-gray-400 absolute left-4 top-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          <select
            value={query.status}
            aria-label="Filter by status"
            onChange={(e) => setQuery((q) => ({ ...q, status: e.target.value, page: 1 }))}
            className="h-[45px] px-4 text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:border-[#0A5C60]"
          >
            <option value="">All Status</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>
        <button onClick={() => openForm()} className={`${primaryBtn} flex items-center gap-3 px-6 h-[45px]`}>
          <span className="text-xl leading-none">+</span> Add Process Type
        </button>
      </div>

      {error && <p role="alert" className="mb-4 p-3 rounded-lg bg-red-50 text-red-800 text-sm">{error}</p>}

      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        <table className="w-full text-sm text-left">
          <thead>
            <tr className="bg-[#063C3F] text-white">
              <th className="px-6 py-5 w-20 rounded-tl-xl">
                <input
                  type="checkbox" aria-label="Select all" checked={allSelected}
                  ref={(el) => { if (el) el.indeterminate = selected.length > 0 && !allSelected; }}
                  onChange={toggleAll} className={checkboxClass}
                />
              </th>
              {[['Process Name', 'w-[28%]'], ['Description', 'w-[32%]'], ['Status', 'w-[20%]']].map(([h, width]) => (
                <th key={h} className={`px-3 py-5 font-bold ${width}`}>{h}</th>
              ))}
              <th className="px-6 py-5 font-bold text-center rounded-tr-xl">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading || result.data.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-10 text-center text-gray-400">
                  {loading ? 'Loading...' : 'No records found'}
                </td>
              </tr>
            ) : (
              result.data.map((row) => (
                <tr key={row._id} className="border-b border-gray-200 hover:bg-gray-50 transition">
                  <td className="px-6 py-5">
                    <input
                      type="checkbox" aria-label={`Select ${row.name}`}
                      checked={selected.includes(row._id)}
                      onChange={() => toggleRow(row._id)} className={checkboxClass}
                    />
                  </td>
                  <td className="px-3 py-5 font-bold text-[#151C26]">{row.name}</td>
                  <td className="px-3 py-5 text-[#151C26] break-words">{row.description || '-'}</td>
                  <td className="px-3 py-5"><span className={statusClass(row.status)}>{row.status}</span></td>
                  <td className="px-6 py-5 text-center relative">
                    <button
                      data-action-menu
                      onClick={() => setOpenActionId(openActionId === row._id ? null : row._id)}
                      aria-label="Actions" className="px-2 text-xl font-bold text-gray-600 rounded-md hover:bg-gray-100"
                    >⋮</button>
                    {openActionId === row._id && (
                      <div data-action-menu className="absolute right-6 top-14 text-left w-40 bg-white rounded-lg shadow-lg border border-gray-200 z-50 py-1">
                        <button onClick={() => { setViewRow(row); setOpenActionId(null); }} className={`${menuItem} text-gray-700`}>View Details</button>
                        <button onClick={() => openForm(row)} className={`${menuItem} text-gray-700`}>Edit</button>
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
            Total: {result.total} record(s)
            {selected.length > 0 && ` | ${selected.length} selected`}
          </div>
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-1">
              Rows per page:
              <select
                value={query.limit}
                onChange={(e) => setQuery((q) => ({ ...q, page: 1, limit: Number(e.target.value) }))}
                className="border border-gray-200 rounded px-2 py-1"
              >
                {PAGE_SIZES.map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </label>
            <div>{result.total === 0 ? 0 : (query.page - 1) * query.limit + 1}–{Math.min(query.page * query.limit, result.total)} of {result.total}</div>
            <button onClick={() => goTo(query.page - 1)} disabled={loading || query.page <= 1} aria-label="Previous page" className="px-2 text-lg disabled:opacity-40">‹</button>
            <button onClick={() => goTo(query.page + 1)} disabled={loading || query.page >= result.totalPages} aria-label="Next page" className="px-2 text-lg disabled:opacity-40">›</button>
          </div>
        </div>
      </div>

      {viewRow && <ViewDetails row={viewRow} onClose={() => setViewRow(null)} />}

      {form && (
        <Modal title={form._id ? 'Edit Process Type' : 'Add New Process Type'} onClose={() => setForm(null)}>
          <form onSubmit={save} noValidate>
            {saveError && <p role="alert" className="mb-4 p-3 rounded-lg bg-red-50 text-red-800 text-sm">{saveError}</p>}
            <div className="grid grid-cols-1 gap-4">
              <label className="block text-sm font-medium text-gray-700">
                <span className="block mb-1">Process Name *</span>
                <input autoFocus value={form.name} maxLength={50} placeholder="e.g., Plating" onChange={(e) => change('name', e.target.value)} className={fieldClass(errors.name)} />
                <ErrorText text={errors.name} />
              </label>

              <label className="block text-sm font-medium text-gray-700">
                <span className="block mb-1">Description</span>
                <textarea rows="3" maxLength={250} placeholder="Optional" value={form.description} onChange={(e) => change('description', e.target.value)} className={fieldClass(errors.description)} />
                <ErrorText text={errors.description} />
              </label>

              <label className="block text-sm font-medium text-gray-700">
                <span className="block mb-1">Status</span>
                <select value={form.status} onChange={(e) => change('status', e.target.value)} className={fieldClass()}>
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </label>
            </div>

            <div className="flex justify-end gap-3 pt-5">
              <button type="button" onClick={() => setForm(null)} className="px-5 py-2.5 text-sm border border-gray-300 rounded-lg text-gray-600 hover:bg-gray-50">
                Cancel
              </button>
              <button type="submit" disabled={saving} className={`${primaryBtn} px-5 py-2.5`}>
                {saving ? 'Saving...' : form._id ? 'Update' : 'Save'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {deleteRow && (
        <Modal title="Delete Process Type" onClose={() => setDeleteRow(null)}>
          {deleteError && <p role="alert" className="mb-4 p-3 rounded-lg bg-red-50 text-red-800 text-sm">{deleteError}</p>}
          <p className="text-sm text-gray-700">
            Are you sure you want to delete <b>{deleteRow.name}</b>? This cannot be undone.
          </p>
          <div className="flex justify-end gap-3 pt-6">
            <button type="button" onClick={() => setDeleteRow(null)} className="px-5 py-2.5 text-sm border border-gray-300 rounded-lg text-gray-600 hover:bg-gray-50">
              Cancel
            </button>
            <button type="button" onClick={remove} disabled={deleting} className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-red-600 text-white hover:bg-red-700 disabled:opacity-50">
              {deleting ? 'Deleting...' : 'Delete'}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}


// import React, { useState, useEffect, useCallback } from 'react';
// import { createPortal } from 'react-dom';
// import axios from 'axios';
// import BASE_URL from '../../../config/Config';

// const FONT = { fontFamily: 'Roboto, Helvetica, Arial, sans-serif' };

// const API = `${BASE_URL}/api/order-flow/process-type`;
// const authConfig = () => ({ headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } });

// const EMPTY_FORM = { name: '', description: '', status: 'Active' };
// const PAGE_SIZES = [5, 10, 25, 50];

// const inputClass = 'w-full border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-[#0A5C60]';
// const checkboxClass = 'w-[18px] h-[18px] align-middle cursor-pointer accent-[#0A5C60]';
// const primaryBtn = 'bg-[#063C3F] text-white rounded-lg text-sm font-semibold hover:bg-[#0A5C60] transition disabled:opacity-50';
// const menuItem = 'w-full text-left px-4 py-2.5 text-sm hover:bg-gray-50';
// const fieldClass = (error, extra = 'bg-white') => `${inputClass} ${error ? 'border-red-500' : 'border-gray-300'} ${extra}`;
// const statusClass = (status) =>
//   `px-3 py-1 rounded-full text-xs font-medium ${status === 'Active' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`;

// // Show the message sent by the server, not "Request failed with status code 409"
// const errorText = (err, fallback) =>
//   (err.response?.data?.message || err.message || fallback).replace(/^.*?[Vv]alidation failed: /, '');

// const validate = (form) => {
//   const errors = {};
//   const name = form.name.trim().replace(/\s+/g, ' ');
//   if (!name) errors.name = 'This field is required';
//   else if (name.length < 2 || name.length > 50) errors.name = 'Use 2 to 50 characters';
//   else if (!/^[A-Za-z0-9][A-Za-z0-9 &/().+-]*$/.test(name)) errors.name = 'Only letters, numbers, spaces and & / ( ) . + -';
//   else if (!/[A-Za-z]/.test(name)) errors.name = 'Enter at least one letter';
//   if (form.description.trim().length > 250) errors.description = 'Use at most 250 characters';
//   return errors;
// };

// const ErrorText = ({ text }) => (text ? <span className="block mt-1 text-xs font-normal text-red-600">{text}</span> : null);

// // Popup is rendered in body so that the navbar does not cover it
// const Modal = ({ title, onClose, children }) =>
//   createPortal(
//     <div className="fixed inset-0 bg-black/50 flex items-center justify-center" style={{ ...FONT, zIndex: 9999, padding: '88px 16px 16px' }}>
//       <div role="dialog" aria-modal="true" aria-label={title} className="bg-white rounded-2xl shadow-xl w-full max-w-3xl max-h-full flex flex-col overflow-hidden">
//         <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
//           <h2 className="text-xl font-bold text-[#151C26]">{title}</h2>
//           <button type="button" onClick={onClose} aria-label="Close" className="text-2xl leading-none text-gray-400 hover:text-gray-600">×</button>
//         </div>
//         <div className="p-6 overflow-y-auto min-h-0">{children}</div>
//       </div>
//     </div>,
//     document.body
//   );

// const Card = ({ title, badge, children }) => (
//   <section className="bg-white border border-gray-200 rounded-xl shadow-sm p-5">
//     <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
//       <h3 className="text-base font-bold text-[#063C3F]">{title}</h3>
//       {badge}
//     </div>
//     {children}
//   </section>
// );

// const Details = ({ items }) => (
//   <dl className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-4">
//     {items.map(([name, value, wide]) => (
//       <div key={name} className={`min-w-0 ${wide ? 'col-span-2 sm:col-span-3' : ''}`}>
//         <dt className="text-xs font-bold uppercase tracking-wide text-gray-500">{name}</dt>
//         <dd className="mt-1.5 break-words text-[#151C26]">{value || '-'}</dd>
//       </div>
//     ))}
//   </dl>
// );

// const ViewDetails = ({ row, onClose }) => (
//   <Modal title="Process Type Details" onClose={onClose}>
//     <div className="-m-6 p-6 bg-[#F8FFFC] space-y-4">
//       <Card title="Basic Information" badge={<span className={statusClass(row.status)}>{row.status}</span>}>
//         <Details items={[['Process Name', row.name, true], ['Description', row.description, true]]} />
//       </Card>
//       <div className="flex justify-end">
//         <button type="button" onClick={onClose} className="px-6 py-2.5 text-sm bg-white border border-gray-300 rounded-lg text-gray-600 hover:bg-gray-100">Close</button>
//       </div>
//     </div>
//   </Modal>
// );

// export default function ProcessTypeMaster() {
//   const [search, setSearch] = useState('');
//   const [query, setQuery] = useState({ search: '', status: '', page: 1, limit: 5 });
//   const [result, setResult] = useState({ data: [], total: 0, totalPages: 1 });
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState('');
//   const [form, setForm] = useState(null);
//   const [errors, setErrors] = useState({});
//   const [saveError, setSaveError] = useState('');
//   const [saving, setSaving] = useState(false);
//   const [openActionId, setOpenActionId] = useState(null);
//   const [viewRow, setViewRow] = useState(null);
//   const [selected, setSelected] = useState([]);

//   useEffect(() => { setSelected([]); }, [result]);

//   // Close action menu on outside click
//   useEffect(() => {
//     const handleClickOutside = (e) => {
//       if (!e.target.closest('[data-action-menu]')) setOpenActionId(null);
//     };
//     document.addEventListener('mousedown', handleClickOutside);
//     return () => document.removeEventListener('mousedown', handleClickOutside);
//   }, []);

//   // Search after the user stops typing
//   useEffect(() => {
//     const t = setTimeout(() => {
//       setQuery((q) => (q.search === search.trim() ? q : { ...q, search: search.trim(), page: 1 }));
//     }, 400);
//     return () => clearTimeout(t);
//   }, [search]);

//   // Server-side search, filter and pagination
//   const load = useCallback(async (signal) => {
//     setLoading(true);
//     setError('');
//     try {
//       const { data: res } = await axios.get(API, { ...authConfig(), params: query, signal });
//       const { total, totalPages } = res.pagination;
//       // After deleting the last record of a page, go back one page
//       if (query.page > totalPages) setQuery((q) => ({ ...q, page: totalPages }));
//       else setResult({ data: res.data, total, totalPages });
//     } catch (err) {
//       if (signal?.aborted) return;
//       setError(errorText(err, 'Error loading process types'));
//     }
//     if (!signal?.aborted) setLoading(false);
//   }, [query]);

//   useEffect(() => {
//     const controller = new AbortController();
//     load(controller.signal);
//     return () => controller.abort();
//   }, [load]);

//   const openForm = (row) => {
//     setErrors({});
//     setSaveError('');
//     setOpenActionId(null);
//     setForm(row ? { _id: row._id, name: row.name, description: row.description || '', status: row.status } : { ...EMPTY_FORM });
//   };

//   const change = (key, value) => {
//     setForm((f) => ({ ...f, [key]: value }));
//     setErrors((prev) => ({ ...prev, [key]: undefined }));
//   };

//   const save = async (e) => {
//     e.preventDefault();
//     const found = validate(form);
//     setErrors(found);
//     setSaveError('');
//     if (Object.keys(found).length) return;

//     setSaving(true);
//     try {
//       const { _id, ...payload } = form;
//       payload.name = payload.name.trim().replace(/\s+/g, ' ');
//       payload.description = payload.description.trim();
//       if (_id) await axios.put(`${API}/${_id}`, payload, authConfig());
//       else await axios.post(API, payload, authConfig());
//       setForm(null);
//       await load();
//     } catch (err) {
//       setSaveError(errorText(err, 'Error saving process type'));
//     } finally {
//       setSaving(false);
//     }
//   };

//   const remove = async (row) => {
//     setOpenActionId(null);
//     if (!window.confirm(`Delete process type "${row.name}"?`)) return;
//     setError('');
//     try {
//       await axios.delete(`${API}/${row._id}`, authConfig());
//       await load();
//     } catch (err) {
//       setError(errorText(err, 'Error deleting process type'));
//     }
//   };

//   const goTo = (page) => setQuery((q) => ({ ...q, page }));
//   const allSelected = result.data.length > 0 && selected.length === result.data.length;
//   const toggleAll = () => setSelected(allSelected ? [] : result.data.map((r) => r._id));
//   const toggleRow = (id) =>
//     setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

//   return (
//     <div className="p-6 bg-[#F8FFFC] min-h-screen" style={FONT}>
//       <div className="mb-6">
//         <h1 className="text-2xl font-bold text-[#151C26]">Process Type</h1>
//         <p className="text-sm text-gray-600 mt-1">
//           Manage job work process types such as Plating, Paint and Polish
//         </p>
//       </div>

//       <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6 flex flex-wrap items-center justify-between gap-4">
//         <div className="flex flex-wrap items-center gap-4 flex-1">
//           <div className="relative flex-1 min-w-[240px] max-w-xl">
//             <input
//               type="text"
//               placeholder="Search by process name or description..."
//               value={search}
//               onChange={(e) => setSearch(e.target.value)}
//               className="w-full h-[45px] pl-12 pr-4 text-sm border border-gray-300 rounded-lg focus:outline-none focus:border-[#0A5C60]"
//             />
//             <svg className="w-5 h-5 text-gray-400 absolute left-4 top-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//               <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
//             </svg>
//           </div>
//           <select
//             value={query.status}
//             aria-label="Filter by status"
//             onChange={(e) => setQuery((q) => ({ ...q, status: e.target.value, page: 1 }))}
//             className="h-[45px] px-4 text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:border-[#0A5C60]"
//           >
//             <option value="">All Status</option>
//             <option value="Active">Active</option>
//             <option value="Inactive">Inactive</option>
//           </select>
//         </div>
//         <button onClick={() => openForm()} className={`${primaryBtn} flex items-center gap-3 px-6 h-[45px]`}>
//           <span className="text-xl leading-none">+</span> Add Process Type
//         </button>
//       </div>

//       {error && <p role="alert" className="mb-4 p-3 rounded-lg bg-red-50 text-red-800 text-sm">{error}</p>}

//       <div className="bg-white rounded-xl shadow-sm border border-gray-200">
//         <table className="w-full text-sm text-left">
//           <thead>
//             <tr className="bg-[#063C3F] text-white">
//               <th className="px-6 py-5 w-20 rounded-tl-xl">
//                 <input
//                   type="checkbox" aria-label="Select all" checked={allSelected}
//                   ref={(el) => { if (el) el.indeterminate = selected.length > 0 && !allSelected; }}
//                   onChange={toggleAll} className={checkboxClass}
//                 />
//               </th>
//               {[['Process Name', 'w-[28%]'], ['Description', 'w-[32%]'], ['Status', 'w-[20%]']].map(([h, width]) => (
//                 <th key={h} className={`px-3 py-5 font-bold ${width}`}>{h}</th>
//               ))}
//               <th className="px-6 py-5 font-bold text-center rounded-tr-xl">Actions</th>
//             </tr>
//           </thead>
//           <tbody>
//             {loading || result.data.length === 0 ? (
//               <tr>
//                 <td colSpan={5} className="p-10 text-center text-gray-400">
//                   {loading ? 'Loading...' : 'No records found'}
//                 </td>
//               </tr>
//             ) : (
//               result.data.map((row) => (
//                 <tr key={row._id} className="border-b border-gray-200 hover:bg-gray-50 transition">
//                   <td className="px-6 py-5">
//                     <input
//                       type="checkbox" aria-label={`Select ${row.name}`}
//                       checked={selected.includes(row._id)}
//                       onChange={() => toggleRow(row._id)} className={checkboxClass}
//                     />
//                   </td>
//                   <td className="px-3 py-5 font-bold text-[#151C26]">{row.name}</td>
//                   <td className="px-3 py-5 text-[#151C26] break-words">{row.description || '-'}</td>
//                   <td className="px-3 py-5"><span className={statusClass(row.status)}>{row.status}</span></td>
//                   <td className="px-6 py-5 text-center relative">
//                     <button
//                       data-action-menu
//                       onClick={() => setOpenActionId(openActionId === row._id ? null : row._id)}
//                       aria-label="Actions" className="px-2 text-xl font-bold text-gray-600 rounded-md hover:bg-gray-100"
//                     >⋮</button>
//                     {openActionId === row._id && (
//                       <div data-action-menu className="absolute right-6 top-14 text-left w-40 bg-white rounded-lg shadow-lg border border-gray-200 z-50 py-1">
//                         <button onClick={() => { setViewRow(row); setOpenActionId(null); }} className={`${menuItem} text-gray-700`}>View Details</button>
//                         <button onClick={() => openForm(row)} className={`${menuItem} text-gray-700`}>Edit</button>
//                         <button onClick={() => remove(row)} className={`${menuItem} text-red-600`}>Delete</button>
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
//             Total: {result.total} record(s)
//             {selected.length > 0 && ` | ${selected.length} selected`}
//           </div>
//           <div className="flex items-center gap-3">
//             <label className="flex items-center gap-1">
//               Rows per page:
//               <select
//                 value={query.limit}
//                 onChange={(e) => setQuery((q) => ({ ...q, page: 1, limit: Number(e.target.value) }))}
//                 className="border border-gray-200 rounded px-2 py-1"
//               >
//                 {PAGE_SIZES.map((n) => <option key={n} value={n}>{n}</option>)}
//               </select>
//             </label>
//             <div>{result.total === 0 ? 0 : (query.page - 1) * query.limit + 1}–{Math.min(query.page * query.limit, result.total)} of {result.total}</div>
//             <button onClick={() => goTo(query.page - 1)} disabled={loading || query.page <= 1} aria-label="Previous page" className="px-2 text-lg disabled:opacity-40">‹</button>
//             <button onClick={() => goTo(query.page + 1)} disabled={loading || query.page >= result.totalPages} aria-label="Next page" className="px-2 text-lg disabled:opacity-40">›</button>
//           </div>
//         </div>
//       </div>

//       {viewRow && <ViewDetails row={viewRow} onClose={() => setViewRow(null)} />}

//       {form && (
//         <Modal title={form._id ? 'Edit Process Type' : 'Add New Process Type'} onClose={() => setForm(null)}>
//           <form onSubmit={save} noValidate>
//             {saveError && <p role="alert" className="mb-4 p-3 rounded-lg bg-red-50 text-red-800 text-sm">{saveError}</p>}
//             <div className="grid grid-cols-1 gap-4">
//               <label className="block text-sm font-medium text-gray-700">
//                 <span className="block mb-1">Process Name *</span>
//                 <input autoFocus value={form.name} maxLength={50} placeholder="e.g., Plating" onChange={(e) => change('name', e.target.value)} className={fieldClass(errors.name)} />
//                 <ErrorText text={errors.name} />
//               </label>

//               <label className="block text-sm font-medium text-gray-700">
//                 <span className="block mb-1">Description</span>
//                 <textarea rows="3" maxLength={250} placeholder="Optional" value={form.description} onChange={(e) => change('description', e.target.value)} className={fieldClass(errors.description)} />
//                 <ErrorText text={errors.description} />
//               </label>

//               <label className="block text-sm font-medium text-gray-700">
//                 <span className="block mb-1">Status</span>
//                 <select value={form.status} onChange={(e) => change('status', e.target.value)} className={fieldClass()}>
//                   <option value="Active">Active</option>
//                   <option value="Inactive">Inactive</option>
//                 </select>
//               </label>
//             </div>

//             <div className="flex justify-end gap-3 pt-5">
//               <button type="button" onClick={() => setForm(null)} className="px-5 py-2.5 text-sm border border-gray-300 rounded-lg text-gray-600 hover:bg-gray-50">
//                 Cancel
//               </button>
//               <button type="submit" disabled={saving} className={`${primaryBtn} px-5 py-2.5`}>
//                 {saving ? 'Saving...' : form._id ? 'Update' : 'Save'}
//               </button>
//             </div>
//           </form>
//         </Modal>
//       )}
//     </div>
//   );
// }