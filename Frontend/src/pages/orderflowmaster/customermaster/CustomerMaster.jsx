import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import axios from 'axios';
import BASE_URL from '../../../config/Config';

const FONT = { fontFamily: 'Roboto, Helvetica, Arial, sans-serif' };
const EMPTY_FORM = {
  code: '', name: '', address: '', contactPerson: '', contact: '',
  email: '', gstin: '', pan: '', type: 'Regular', status: 'Active'
};
const FIELDS = [
  { key: 'code', label: 'Code *', placeholder: 'e.g., CUST-001', upper: true, max: 12 },
  { key: 'name', label: 'Name *', placeholder: 'e.g., ABC Metals', max: 100 },
  { key: 'address', label: 'Address *', placeholder: 'Full address', textarea: true, wide: true, max: 250 },
  { key: 'contactPerson', label: 'Contact Person', placeholder: 'e.g., Ramesh', max: 50 },
  { key: 'contact', label: 'Contact Number', placeholder: 'e.g., 9876543210', digits: true, max: 10 },
  { key: 'email', label: 'Email', placeholder: 'e.g., customer@company.com', type: 'email', wide: true, max: 100 },
  { key: 'gstin', label: 'GSTIN', placeholder: 'e.g., 27AAACH7409R1Z1', upper: true, max: 15 },
  { key: 'pan', label: 'PAN', placeholder: 'e.g., AAACH7409R', upper: true, max: 10 },
  { key: 'type', label: 'Type', options: ['Regular', 'OEM', 'Dealer'] },
  { key: 'status', label: 'Status', options: ['Active', 'Inactive'] }
];

// [pattern, message]; empty optional fields are skipped
const RULES = {
  code: [/^[A-Z]{2,5}-\d{3,}$/, 'Code must look like CUST-001'],
  name: [/^.{3,100}$/, 'Name must be at least 3 characters'],
  address: [/^[\s\S]{10,250}$/, 'Enter the full address (at least 10 characters)'],
  contactPerson: [/^[A-Za-z][A-Za-z .]{1,49}$/, 'Only letters, spaces and dots (at least 2)'],
  contact: [/^[6-9]\d{9}$/, 'Mobile number must be 10 digits and start with 6, 7, 8 or 9'],
  email: [/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, 'Enter a valid email'],
  gstin: [/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/, 'Enter a valid 15-character GSTIN'],
  pan: [/^[A-Z]{5}\d{4}[A-Z]$/, 'PAN must look like ABCDE1234F']
};
const REQUIRED = ['code', 'name', 'address'];

const validate = (data) => {
  const errors = {};
  Object.entries(RULES).forEach(([key, [pattern, message]]) => {
    const value = data[key].trim();
    if (!value) {
      if (REQUIRED.includes(key)) errors[key] = 'This field is required';
    } else if (!pattern.test(value)) errors[key] = message;
  });
  if (!errors.gstin && !errors.pan && data.gstin && data.pan && data.gstin.slice(2, 12) !== data.pan) {
    errors.gstin = 'GSTIN does not match the PAN';
  }
  return errors;
};

const inputClass = 'w-full border rounded-lg px-3 py-2.5 text-sm bg-white focus:outline-none focus:border-[#0A5C60]';
const checkboxClass = 'w-[18px] h-[18px] align-middle cursor-pointer accent-[#0A5C60]';
const primaryBtn = 'bg-[#063C3F] text-white rounded-lg text-sm font-semibold hover:bg-[#0A5C60] transition disabled:opacity-50';
const statusClass = (status) =>
  `px-3 py-1 rounded-full text-xs font-medium ${status === 'Active' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`;

// Popup is rendered in body so that the navbar does not cover it
const Modal = ({ title, onClose, children }) =>
  createPortal(
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center" style={{ ...FONT, zIndex: 9999, padding: '88px 16px 16px' }}>
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-full flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <h2 className="text-xl font-bold text-[#151C26]">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="text-2xl leading-none text-gray-400 hover:text-gray-600">×</button>
        </div>
        <div className="p-6 overflow-y-auto min-h-0">{children}</div>
      </div>
    </div>,
    document.body
  );

const CustomerMaster = () => {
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
  const token = localStorage.getItem('token');
  const config = { headers: { Authorization: `Bearer ${token}` } };
  const url = `${BASE_URL}/api/order-flow/customer`;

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
      const { total: count, totalPages: pages } = res.data.pagination;
      setRows(res.data.data);
      setTotal(count);
      setTotalPages(pages);
      // After deleting the last record of a page, go back one page
      if (page > pages) setPage(pages);
    } catch (err) {
      alert(err.response?.data?.message || 'Error loading customers');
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
  const handleOpenAdd = () => openForm(EMPTY_FORM, null);
  const handleOpenEdit = (row) =>
    openForm(Object.fromEntries(Object.keys(EMPTY_FORM).map((k) => [k, row[k] || EMPTY_FORM[k]])), row._id);

  const handleOpenView = (row) => {
    setViewRow(row);
    setOpenActionId(null);
  };

  const handleChange = (field, raw) => {
    let value = raw;
    if (field.upper) value = value.toUpperCase();
    if (field.digits) value = value.replace(/\D/g, '');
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
    if (!window.confirm('Permanently delete this Customer?')) return;
    try {
      await axios.delete(`${url}/${id}`, config);
      setOpenActionId(null);
      setSelected((prev) => prev.filter((x) => x !== id));
      fetchData();
    } catch (err) {
      alert(err.response?.data?.message || 'Error deleting record');
    }
  };

  const menuItem = 'w-full text-left px-4 py-2.5 text-sm hover:bg-gray-50';

  return (
    <div className="p-6 bg-[#F8FFFC] min-h-screen" style={FONT}>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-[#151C26]">Customer</h1>
        <p className="text-sm text-gray-600 mt-1">
          Manage customers for sales orders and sales invoices
        </p>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="relative flex-1 max-w-xl">
          <input
            type="text"
            placeholder="Search by code, name, GSTIN, contact, type..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="w-full h-[45px] pl-12 pr-4 text-sm border border-gray-300 rounded-lg focus:outline-none focus:border-[#0A5C60]"
          />
          <svg className="w-5 h-5 text-gray-400 absolute left-4 top-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>
        <button onClick={handleOpenAdd} className={`${primaryBtn} flex items-center gap-3 px-6 h-[45px]`}>
          <span className="text-xl leading-none">+</span> Add Customer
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
              {['Code', 'Name', 'Contact', 'GSTIN', 'PAN', 'Type', 'Status'].map((h) => (
                <th key={h} className="px-3 py-5 font-bold">{h}</th>
              ))}
              <th className="px-6 py-5 font-bold text-right rounded-tr-xl">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading || rows.length === 0 ? (
              <tr>
                <td colSpan={9} className="p-10 text-center text-gray-400">
                  {loading ? 'Loading...' : 'No records found'}
                </td>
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
                  <td className="px-3 py-5 text-[#151C26]">
                    {row.contactPerson || '-'}
                    {row.contact && <div className="text-xs text-gray-400">{row.contact}</div>}
                  </td>
                  <td className="px-3 py-5 text-[#151C26]">{row.gstin || '-'}</td>
                  <td className="px-3 py-5 text-[#151C26]">{row.pan || '-'}</td>
                  <td className="px-3 py-5">
                    <span className="px-3 py-1 rounded-full text-xs font-medium bg-blue-50 text-blue-700">{row.type || 'Regular'}</span>
                  </td>
                  <td className="px-3 py-5"><span className={statusClass(row.status)}>{row.status}</span></td>
                  <td className="px-6 py-5 text-right relative">
                    <button
                      onClick={() => setOpenActionId(openActionId === row._id ? null : row._id)}
                      aria-label="Actions" className="px-2 text-xl font-bold text-gray-600 rounded-md hover:bg-gray-100"
                    >⋮</button>
                    {openActionId === row._id && (
                      <div ref={actionMenuRef} className="absolute right-6 top-14 w-40 bg-white rounded-lg shadow-lg border border-gray-200 z-50 py-1">
                        <button onClick={() => handleOpenView(row)} className={`${menuItem} text-gray-700`}>View Details</button>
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
              <select
                value={limit}
                onChange={(e) => { setLimit(Number(e.target.value)); setPage(1); }}
                className="border border-gray-200 rounded px-2 py-1"
              >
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
        <Modal title={editId ? 'Edit Customer' : 'Add New Customer'} onClose={() => setShowModal(false)}>
          <form onSubmit={handleSubmit} noValidate>
            {saveError && <p role="alert" className="mb-4 p-3 rounded-lg bg-red-50 text-red-800 text-sm">{saveError}</p>}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {FIELDS.map((f) => {
                const props = {
                  value: form[f.key],
                  onChange: (e) => handleChange(f, e.target.value),
                  'aria-invalid': !!errors[f.key],
                  className: `${inputClass} ${errors[f.key] ? 'border-red-500' : 'border-gray-300'}`
                };
                return (
                  <label key={f.key} className={`block text-sm font-medium text-gray-700 ${f.wide ? 'sm:col-span-2' : ''}`}>
                    <span className="block mb-1">{f.label}</span>
                    {f.options ? (
                      <select {...props}>{f.options.map((o) => <option key={o} value={o}>{o}</option>)}</select>
                    ) : f.textarea ? (
                      <textarea {...props} rows="2" maxLength={f.max} placeholder={f.placeholder} />
                    ) : (
                      <input {...props} type={f.type || 'text'} inputMode={f.digits ? 'numeric' : undefined} maxLength={f.max} placeholder={f.placeholder} />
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

      {viewRow && (
        <Modal title="Customer Details" onClose={() => setViewRow(null)}>
          <div className="space-y-3 text-sm">
            {FIELDS.map((f) => (
              <div key={f.key} className="flex justify-between gap-6 border-b pb-2">
                <span className="text-gray-500">{f.label.replace(' *', '')}:</span>
                <span className="font-medium text-right break-all">{viewRow[f.key] || '-'}</span>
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

export default CustomerMaster;