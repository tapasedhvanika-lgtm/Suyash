import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import axios from 'axios';
import BASE_URL from '../../../config/Config';

const FONT = { fontFamily: 'Roboto, Helvetica, Arial, sans-serif' };

// State name -> GST state code
const STATE_CODES = {
  'Andaman and Nicobar Islands': '35', 'Andhra Pradesh': '37', 'Arunachal Pradesh': '12', 'Assam': '18',
  'Bihar': '10', 'Chandigarh': '04', 'Chhattisgarh': '22', 'Dadra and Nagar Haveli and Daman and Diu': '26',
  'Delhi': '07', 'Goa': '30', 'Gujarat': '24', 'Haryana': '06', 'Himachal Pradesh': '02',
  'Jammu and Kashmir': '01', 'Jharkhand': '20', 'Karnataka': '29', 'Kerala': '32', 'Ladakh': '38',
  'Lakshadweep': '31', 'Madhya Pradesh': '23', 'Maharashtra': '27', 'Manipur': '14', 'Meghalaya': '17',
  'Mizoram': '15', 'Nagaland': '13', 'Odisha': '21', 'Puducherry': '34', 'Punjab': '03', 'Rajasthan': '08',
  'Sikkim': '11', 'Tamil Nadu': '33', 'Telangana': '36', 'Tripura': '16', 'Uttar Pradesh': '09',
  'Uttarakhand': '05', 'West Bengal': '19'
};

// The pincode service can spell a state differently
const clean = (s) => String(s || '').toLowerCase().replace(/&/g, 'and').replace(/\bthe\b/g, '').replace(/[^a-z]/g, '');
const ALIASES = {
  orissa: 'Odisha', pondicherry: 'Puducherry', chattisgarh: 'Chhattisgarh', uttaranchal: 'Uttarakhand',
  dadraandnagarhaveli: 'Dadra and Nagar Haveli and Daman and Diu',
  damananddiu: 'Dadra and Nagar Haveli and Daman and Diu'
};
const matchState = (name, pin) => {
  if (pin.startsWith('194')) return 'Ladakh';
  return Object.keys(STATE_CODES).find((s) => clean(s) === clean(name)) || ALIASES[clean(name)] || '';
};

const EMPTY_FORM = {
  code: '', name: '', address: '', pincode: '', city: '', district: '', state: '', stateCode: '', country: 'India',
  contactPerson: '', contact: '', email: '', gstin: '', pan: '',
  bankName: '', accountName: '', accountNumber: '', ifsc: '', branch: '',
  type: 'Regular', status: 'Active'
};

const FIELDS = [
  { key: 'code', label: 'Code *', placeholder: 'e.g., CUST-001', upper: true, max: 12, section: 'Basic details' },
  { key: 'name', label: 'Name *', placeholder: 'e.g., ABC Metals', max: 100 },
  { key: 'address', label: 'Address *', placeholder: 'Full address with pincode', textarea: true, wide: true, max: 250 },
  { key: 'pincode', label: 'Pincode', placeholder: 'e.g., 422010', digits: true, max: 6 },
  { key: 'city', label: 'City', placeholder: 'Filled from pincode', max: 60, list: 'city-options' },
  { key: 'district', label: 'District', placeholder: 'Filled from pincode', max: 60 },
  { key: 'state', label: 'State', options: ['', ...Object.keys(STATE_CODES)] },
  { key: 'stateCode', label: 'State Code', placeholder: 'Filled from state', readOnly: true },
  { key: 'country', label: 'Country', placeholder: 'India', max: 60 },
  { key: 'contactPerson', label: 'Contact Person', placeholder: 'e.g., Ramesh', max: 50 },
  { key: 'contact', label: 'Contact Number', placeholder: 'e.g., 9876543210', digits: true, max: 10 },
  { key: 'email', label: 'Email', placeholder: 'e.g., customer@company.com', type: 'email', wide: true, max: 100 },
  { key: 'gstin', label: 'GSTIN', placeholder: 'e.g., 27AAACH7409R1Z1', upper: true, max: 15 },
  { key: 'pan', label: 'PAN', placeholder: 'e.g., AAACH7409R', upper: true, max: 10 },
  { key: 'type', label: 'Type', options: ['Regular', 'OEM', 'Dealer'] },
  { key: 'status', label: 'Status', options: ['Active', 'Inactive'] },
  { key: 'bankName', label: 'Bank Name', placeholder: 'e.g., State Bank of India', max: 100, section: 'Bank details (optional)' },
  { key: 'accountName', label: 'Account Name', placeholder: 'Account holder name', max: 100 },
  { key: 'accountNumber', label: 'Account Number', placeholder: '9 to 18 digits', digits: true, max: 18 },
  { key: 'ifsc', label: 'IFSC Code', placeholder: 'e.g., SBIN0001234', upper: true, max: 11 },
  { key: 'branch', label: 'Branch', placeholder: 'e.g., Nashik Main Branch', max: 100 }
];

// [pattern, message]; empty optional fields are skipped
const RULES = {
  code: [/^[A-Z]{2,5}-\d{3,}$/, 'Code must look like CUST-001'],
  name: [/^.{3,100}$/, 'Name must be at least 3 characters'],
  address: [/^[\s\S]{10,250}$/, 'Enter the full address (at least 10 characters)'],
  pincode: [/^[1-9]\d{5}$/, 'Pincode must be 6 digits'],
  contactPerson: [/^[A-Za-z][A-Za-z .]{1,49}$/, 'Only letters, spaces and dots (at least 2)'],
  contact: [/^[6-9]\d{9}$/, 'Mobile number must be 10 digits and start with 6, 7, 8 or 9'],
  email: [/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, 'Enter a valid email'],
  gstin: [/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/, 'Enter a valid 15-character GSTIN'],
  pan: [/^[A-Z]{5}\d{4}[A-Z]$/, 'PAN must look like ABCDE1234F'],
  accountNumber: [/^\d{9,18}$/, 'Account number must be 9 to 18 digits'],
  ifsc: [/^[A-Z]{4}0[A-Z0-9]{6}$/, 'IFSC must look like SBIN0001234']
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

const inputClass = 'w-full border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-[#0A5C60]';
const checkboxClass = 'w-[18px] h-[18px] align-middle cursor-pointer accent-[#0A5C60]';
const primaryBtn = 'bg-[#063C3F] text-white rounded-lg text-sm font-semibold hover:bg-[#0A5C60] transition disabled:opacity-50';
const sectionClass = 'sm:col-span-2 text-sm font-bold text-[#0A5C60] pt-2';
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

// View details popup: information cards
const VIEW_CARDS = [
  { title: 'Basic Information', icon: 'M3 21V8l9-5 9 5v13M8 21v-8h8v8', fields: ['code', null, 'name', null, 'type'] },
  { title: 'Address', icon: 'M12 21s7-6 7-11a7 7 0 10-14 0c0 5 7 11 7 11zM12 12a2 2 0 100-4 2 2 0 000 4z', fields: ['address', 'pincode', 'city', 'district', 'state', 'stateCode', 'country'] },
  { title: 'Contact & Tax', icon: 'M16 7a4 4 0 11-8 0 4 4 0 018 0zM4 21a8 8 0 0116 0', fields: ['contactPerson', 'contact', 'email', 'gstin', 'pan'] },
  { title: 'Bank Details', icon: 'M3 10l9-6 9 6M5 10v8m5-8v8m4-8v8m5-8v8M3 21h18', fields: ['bankName', 'accountName', 'accountNumber', 'ifsc', 'branch'] }
];

const ViewDetails = ({ row, onClose }) => (
  <Modal title="Customer Details" onClose={onClose}>
    <div className="-m-6 p-6 bg-[#F8FFFC] space-y-4">
      {VIEW_CARDS.map((card, index) => (
        <section key={card.title} className="bg-white border border-gray-200 rounded-xl shadow-sm p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h3 className="flex items-center gap-2 text-base font-bold text-[#063C3F]">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={card.icon} />
              </svg>
              {card.title}
            </h3>
            {index === 0 && (
              <span className={statusClass(row.status)}>{row.status === 'Active' ? '✓ ' : ''}{row.status}</span>
            )}
          </div>
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
            {card.fields.map((key, i) => {
              if (!key) return <div key={`gap-${i}`} className="hidden sm:block" />;
              const field = FIELDS.find((f) => f.key === key);
              return (
                <div key={key} className={`min-w-0 ${field.wide ? 'sm:col-span-2' : ''}`}>
                  <dt className="text-xs font-bold uppercase tracking-wide text-gray-500">{field.label.replace(' *', '')}</dt>
                  <dd className={`mt-1.5 break-words ${key === 'code' ? 'font-mono font-bold text-[#063C3F]' : 'text-[#151C26]'}`}>
                    {row[key] || '-'}
                  </dd>
                </div>
              );
            })}
          </dl>
        </section>
      ))}
      <div className="flex justify-end">
        <button type="button" onClick={onClose} className="px-6 py-2.5 text-sm bg-white border border-gray-300 rounded-lg text-gray-600 hover:bg-gray-100">Close</button>
      </div>
    </div>
  </Modal>
);

// onSaved / onClose are passed only when this form is opened from another page (Sales Order)
const CustomerMaster = ({ onSaved, onClose }) => {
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
  const [cityOptions, setCityOptions] = useState([]);
  const [pinNote, setPinNote] = useState('');
  const actionMenuRef = useRef(null);
  const pinRef = useRef(''); // latest pincode, so that an old reply is ignored
  const token = localStorage.getItem('token');
  const config = { headers: { Authorization: `Bearer ${token}` } };
  const url = `${BASE_URL}/api/order-flow/customer`;

  const closeForm = () => setShowModal(false);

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
    if (!onSaved) fetchData(); // the list is not needed when only the form is shown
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

  // Fill city, district, state, state code and country from the pincode
  const lookupPincode = async (pin) => {
    pinRef.current = pin;
    setCityOptions([]);
    setPinNote('');
    if (!/^[1-9]\d{5}$/.test(pin)) return;
    setForm((prev) => ({ ...prev, city: '', district: '', state: '', stateCode: '' }));
    setPinNote('Finding location...');
    try {
      // fetch is used so that our login token is not sent to the outside service
      const res = await fetch(`https://api.postalpincode.in/pincode/${pin}`);
      const [result] = await res.json();
      if (pinRef.current !== pin) return;
      const offices = result?.PostOffice || [];
      if (!offices.length) {
        setPinNote('Pincode not found. Enter the location yourself.');
        return;
      }
      const po = offices[0];
      const state = matchState(po.State, pin);
      const city = po.District;
      setCityOptions([...new Set([city, po.Block, ...offices.map((o) => o.Name)].filter((c) => c && c !== 'NA'))]);
      setForm((prev) => ({
        ...prev, city, district: po.District, state,
        stateCode: STATE_CODES[state] || '', country: po.Country || 'India'
      }));
      setPinNote('');
    } catch (err) {
      if (pinRef.current === pin) setPinNote('Could not fetch the location. Enter it yourself.');
    }
  };

  // Pick the pincode out of the address when the user leaves the box
  const handleAddressBlur = () => {
    const pin = form.address.match(/\b[1-9]\d{2}\s?\d{3}\b/g)?.pop().replace(/\s/g, '');
    if (pin && pin !== form.pincode) {
      setForm((prev) => ({ ...prev, pincode: pin }));
      lookupPincode(pin);
    }
  };

  const openForm = (data, id) => {
    setForm(data);
    setEditId(id);
    setErrors({});
    setSaveError('');
    setCityOptions([]);
    setPinNote('');
    pinRef.current = data.pincode;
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
    const extra = field.key === 'state' ? { stateCode: STATE_CODES[value] || '' } : {};
    setForm((prev) => ({ ...prev, [field.key]: value, ...extra }));
    setErrors((prev) => ({ ...prev, [field.key]: undefined }));
    if (field.key === 'pincode') lookupPincode(value);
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
      else {
        const res = await axios.post(url, data, config);
        if (onSaved) return onSaved(res.data.data);
      }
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
    if (!window.confirm('Are you sure you want to delete this Customer?')) return;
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

  const fields = (
    <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {FIELDS.map((f) => {
                const props = {
                  value: form[f.key],
                  onChange: (e) => handleChange(f, e.target.value),
                  'aria-invalid': !!errors[f.key],
                  className: `${inputClass} ${errors[f.key] ? 'border-red-500' : 'border-gray-300'} ${f.readOnly ? 'bg-gray-100' : 'bg-white'}`
                };
                return (
                  <React.Fragment key={f.key}>
                    {f.section && <h3 className={sectionClass}>{f.section}</h3>}
                    <label className={`block text-sm font-medium text-gray-700 ${f.wide ? 'sm:col-span-2' : ''}`}>
                      <span className="block mb-1">{f.label}</span>
                      {f.options ? (
                        <select {...props}>{f.options.map((o) => <option key={o} value={o}>{o || 'Select state'}</option>)}</select>
                      ) : f.textarea ? (
                        <textarea {...props} rows="2" maxLength={f.max} placeholder={f.placeholder} onBlur={handleAddressBlur} />
                      ) : (
                        <input {...props} type={f.type || 'text'} inputMode={f.digits ? 'numeric' : undefined} maxLength={f.max} placeholder={f.placeholder} readOnly={f.readOnly} list={f.list} />
                      )}
                      {f.key === 'pincode' && pinNote && <span role="status" className="block mt-1 text-xs font-normal text-gray-500">{pinNote}</span>}
                      {errors[f.key] && <span className="block mt-1 text-xs font-normal text-red-600">{errors[f.key]}</span>}
                    </label>
                  </React.Fragment>
                );
              })}
            </div>
            <datalist id="city-options">
              {cityOptions.map((c) => <option key={c} value={c} />)}
            </datalist>
    </>
  );

  // Inside Sales Order: only the fields, on the same form (no popup)
  if (onSaved) {
    return (
      <div
        className="border border-gray-200 rounded-xl p-5"
        onKeyDown={(e) => { if (e.key === 'Enter' && e.target.tagName !== 'BUTTON' && e.target.tagName !== 'TEXTAREA') handleSubmit(e); }}
      >
        <h3 className="text-base font-bold text-[#063C3F] mb-3">Add New Customer</h3>
        {saveError && <p role="alert" className="mb-4 p-3 rounded-lg bg-red-50 text-red-800 text-sm">{saveError}</p>}
        {fields}
        <div className="flex justify-end gap-3 pt-5">
          <button type="button" onClick={onClose} className="px-5 py-2.5 text-sm border border-gray-300 rounded-lg text-gray-600 hover:bg-gray-50">Cancel</button>
          <button type="button" onClick={handleSubmit} disabled={saving} className={`${primaryBtn} px-5 py-2.5`}>Save Customer</button>
        </div>
      </div>
    );
  }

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
              {[['Code', 'w-[10%]'], ['Name', 'w-[18%]'], ['Contact', 'w-[14%]'], ['GSTIN', 'w-[16%]'], ['PAN', 'w-[11%]'], ['Type', 'w-[10%]'], ['Status', 'w-[9%]']].map(([h, width]) => (
                <th key={h} className={`px-3 py-5 font-bold ${width}`}>{h}</th>
              ))}
              <th className="px-6 py-5 font-bold text-center rounded-tr-xl">Actions</th>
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
                  <td className="px-6 py-5 text-center relative">
                    <button
                      onClick={() => setOpenActionId(openActionId === row._id ? null : row._id)}
                      aria-label="Actions" className="px-2 text-xl font-bold text-gray-600 rounded-md hover:bg-gray-100"
                    >⋮</button>
                    {openActionId === row._id && (
                      <div ref={actionMenuRef} className="absolute right-6 top-14 text-left w-40 bg-white rounded-lg shadow-lg border border-gray-200 z-50 py-1">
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
        <Modal title={editId ? 'Edit Customer' : 'Add New Customer'} onClose={closeForm}>
          <form onSubmit={handleSubmit} noValidate>
            {saveError && <p role="alert" className="mb-4 p-3 rounded-lg bg-red-50 text-red-800 text-sm">{saveError}</p>}
            {fields}
            <div className="flex justify-end gap-3 pt-5">
              <button type="button" onClick={closeForm} className="px-5 py-2.5 text-sm border border-gray-300 rounded-lg text-gray-600 hover:bg-gray-50">
                Cancel
              </button>
              <button type="submit" disabled={saving} className={`${primaryBtn} px-5 py-2.5`}>{editId ? 'Update' : 'Save'}</button>
            </div>
          </form>
        </Modal>
      )}

      {viewRow && <ViewDetails row={viewRow} onClose={() => setViewRow(null)} />}
    </div>
  );
};

export default CustomerMaster;



// import React, { useState, useEffect, useRef } from 'react';
// import { createPortal } from 'react-dom';
// import axios from 'axios';
// import BASE_URL from '../../../config/Config';

// const FONT = { fontFamily: 'Roboto, Helvetica, Arial, sans-serif' };

// // State name -> GST state code
// const STATE_CODES = {
//   'Andaman and Nicobar Islands': '35', 'Andhra Pradesh': '37', 'Arunachal Pradesh': '12', 'Assam': '18',
//   'Bihar': '10', 'Chandigarh': '04', 'Chhattisgarh': '22', 'Dadra and Nagar Haveli and Daman and Diu': '26',
//   'Delhi': '07', 'Goa': '30', 'Gujarat': '24', 'Haryana': '06', 'Himachal Pradesh': '02',
//   'Jammu and Kashmir': '01', 'Jharkhand': '20', 'Karnataka': '29', 'Kerala': '32', 'Ladakh': '38',
//   'Lakshadweep': '31', 'Madhya Pradesh': '23', 'Maharashtra': '27', 'Manipur': '14', 'Meghalaya': '17',
//   'Mizoram': '15', 'Nagaland': '13', 'Odisha': '21', 'Puducherry': '34', 'Punjab': '03', 'Rajasthan': '08',
//   'Sikkim': '11', 'Tamil Nadu': '33', 'Telangana': '36', 'Tripura': '16', 'Uttar Pradesh': '09',
//   'Uttarakhand': '05', 'West Bengal': '19'
// };

// // The pincode service can spell a state differently
// const clean = (s) => String(s || '').toLowerCase().replace(/&/g, 'and').replace(/\bthe\b/g, '').replace(/[^a-z]/g, '');
// const ALIASES = {
//   orissa: 'Odisha', pondicherry: 'Puducherry', chattisgarh: 'Chhattisgarh', uttaranchal: 'Uttarakhand',
//   dadraandnagarhaveli: 'Dadra and Nagar Haveli and Daman and Diu',
//   damananddiu: 'Dadra and Nagar Haveli and Daman and Diu'
// };
// const matchState = (name, pin) => {
//   if (pin.startsWith('194')) return 'Ladakh';
//   return Object.keys(STATE_CODES).find((s) => clean(s) === clean(name)) || ALIASES[clean(name)] || '';
// };

// const EMPTY_FORM = {
//   code: '', name: '', address: '', pincode: '', city: '', district: '', state: '', stateCode: '', country: 'India',
//   contactPerson: '', contact: '', email: '', gstin: '', pan: '',
//   bankName: '', accountName: '', accountNumber: '', ifsc: '', branch: '',
//   type: 'Regular', status: 'Active'
// };

// const FIELDS = [
//   { key: 'code', label: 'Code *', placeholder: 'e.g., CUST-001', upper: true, max: 12, section: 'Basic details' },
//   { key: 'name', label: 'Name *', placeholder: 'e.g., ABC Metals', max: 100 },
//   { key: 'address', label: 'Address *', placeholder: 'Full address with pincode', textarea: true, wide: true, max: 250 },
//   { key: 'pincode', label: 'Pincode', placeholder: 'e.g., 422010', digits: true, max: 6 },
//   { key: 'city', label: 'City', placeholder: 'Filled from pincode', max: 60, list: 'city-options' },
//   { key: 'district', label: 'District', placeholder: 'Filled from pincode', max: 60 },
//   { key: 'state', label: 'State', options: ['', ...Object.keys(STATE_CODES)] },
//   { key: 'stateCode', label: 'State Code', placeholder: 'Filled from state', readOnly: true },
//   { key: 'country', label: 'Country', placeholder: 'India', max: 60 },
//   { key: 'contactPerson', label: 'Contact Person', placeholder: 'e.g., Ramesh', max: 50 },
//   { key: 'contact', label: 'Contact Number', placeholder: 'e.g., 9876543210', digits: true, max: 10 },
//   { key: 'email', label: 'Email', placeholder: 'e.g., customer@company.com', type: 'email', wide: true, max: 100 },
//   { key: 'gstin', label: 'GSTIN', placeholder: 'e.g., 27AAACH7409R1Z1', upper: true, max: 15 },
//   { key: 'pan', label: 'PAN', placeholder: 'e.g., AAACH7409R', upper: true, max: 10 },
//   { key: 'type', label: 'Type', options: ['Regular', 'OEM', 'Dealer'] },
//   { key: 'status', label: 'Status', options: ['Active', 'Inactive'] },
//   { key: 'bankName', label: 'Bank Name', placeholder: 'e.g., State Bank of India', max: 100, section: 'Bank details (optional)' },
//   { key: 'accountName', label: 'Account Name', placeholder: 'Account holder name', max: 100 },
//   { key: 'accountNumber', label: 'Account Number', placeholder: '9 to 18 digits', digits: true, max: 18 },
//   { key: 'ifsc', label: 'IFSC Code', placeholder: 'e.g., SBIN0001234', upper: true, max: 11 },
//   { key: 'branch', label: 'Branch', placeholder: 'e.g., Nashik Main Branch', max: 100 }
// ];

// // [pattern, message]; empty optional fields are skipped
// const RULES = {
//   code: [/^[A-Z]{2,5}-\d{3,}$/, 'Code must look like CUST-001'],
//   name: [/^.{3,100}$/, 'Name must be at least 3 characters'],
//   address: [/^[\s\S]{10,250}$/, 'Enter the full address (at least 10 characters)'],
//   pincode: [/^[1-9]\d{5}$/, 'Pincode must be 6 digits'],
//   contactPerson: [/^[A-Za-z][A-Za-z .]{1,49}$/, 'Only letters, spaces and dots (at least 2)'],
//   contact: [/^[6-9]\d{9}$/, 'Mobile number must be 10 digits and start with 6, 7, 8 or 9'],
//   email: [/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, 'Enter a valid email'],
//   gstin: [/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/, 'Enter a valid 15-character GSTIN'],
//   pan: [/^[A-Z]{5}\d{4}[A-Z]$/, 'PAN must look like ABCDE1234F'],
//   accountNumber: [/^\d{9,18}$/, 'Account number must be 9 to 18 digits'],
//   ifsc: [/^[A-Z]{4}0[A-Z0-9]{6}$/, 'IFSC must look like SBIN0001234']
// };
// const REQUIRED = ['code', 'name', 'address'];

// const validate = (data) => {
//   const errors = {};
//   Object.entries(RULES).forEach(([key, [pattern, message]]) => {
//     const value = data[key].trim();
//     if (!value) {
//       if (REQUIRED.includes(key)) errors[key] = 'This field is required';
//     } else if (!pattern.test(value)) errors[key] = message;
//   });
//   if (!errors.gstin && !errors.pan && data.gstin && data.pan && data.gstin.slice(2, 12) !== data.pan) {
//     errors.gstin = 'GSTIN does not match the PAN';
//   }
//   return errors;
// };

// const inputClass = 'w-full border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-[#0A5C60]';
// const checkboxClass = 'w-[18px] h-[18px] align-middle cursor-pointer accent-[#0A5C60]';
// const primaryBtn = 'bg-[#063C3F] text-white rounded-lg text-sm font-semibold hover:bg-[#0A5C60] transition disabled:opacity-50';
// const sectionClass = 'sm:col-span-2 text-sm font-bold text-[#0A5C60] pt-2';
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

// // View details popup: information cards
// const VIEW_CARDS = [
//   { title: 'Basic Information', icon: 'M3 21V8l9-5 9 5v13M8 21v-8h8v8', fields: ['code', null, 'name', null, 'type'] },
//   { title: 'Address', icon: 'M12 21s7-6 7-11a7 7 0 10-14 0c0 5 7 11 7 11zM12 12a2 2 0 100-4 2 2 0 000 4z', fields: ['address', 'pincode', 'city', 'district', 'state', 'stateCode', 'country'] },
//   { title: 'Contact & Tax', icon: 'M16 7a4 4 0 11-8 0 4 4 0 018 0zM4 21a8 8 0 0116 0', fields: ['contactPerson', 'contact', 'email', 'gstin', 'pan'] },
//   { title: 'Bank Details', icon: 'M3 10l9-6 9 6M5 10v8m5-8v8m4-8v8m5-8v8M3 21h18', fields: ['bankName', 'accountName', 'accountNumber', 'ifsc', 'branch'] }
// ];

// const ViewDetails = ({ row, onClose }) => (
//   <Modal title="Customer Details" onClose={onClose}>
//     <div className="-m-6 p-6 bg-[#F8FFFC] space-y-4">
//       {VIEW_CARDS.map((card, index) => (
//         <section key={card.title} className="bg-white border border-gray-200 rounded-xl shadow-sm p-5">
//           <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
//             <h3 className="flex items-center gap-2 text-base font-bold text-[#063C3F]">
//               <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
//                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={card.icon} />
//               </svg>
//               {card.title}
//             </h3>
//             {index === 0 && (
//               <span className={statusClass(row.status)}>{row.status === 'Active' ? '✓ ' : ''}{row.status}</span>
//             )}
//           </div>
//           <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
//             {card.fields.map((key, i) => {
//               if (!key) return <div key={`gap-${i}`} className="hidden sm:block" />;
//               const field = FIELDS.find((f) => f.key === key);
//               return (
//                 <div key={key} className={`min-w-0 ${field.wide ? 'sm:col-span-2' : ''}`}>
//                   <dt className="text-xs font-bold uppercase tracking-wide text-gray-500">{field.label.replace(' *', '')}</dt>
//                   <dd className={`mt-1.5 break-words ${key === 'code' ? 'font-mono font-bold text-[#063C3F]' : 'text-[#151C26]'}`}>
//                     {row[key] || '-'}
//                   </dd>
//                 </div>
//               );
//             })}
//           </dl>
//         </section>
//       ))}
//       <div className="flex justify-end">
//         <button type="button" onClick={onClose} className="px-6 py-2.5 text-sm bg-white border border-gray-300 rounded-lg text-gray-600 hover:bg-gray-100">Close</button>
//       </div>
//     </div>
//   </Modal>
// );

// const CustomerMaster = () => {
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
//   const [cityOptions, setCityOptions] = useState([]);
//   const [pinNote, setPinNote] = useState('');
//   const actionMenuRef = useRef(null);
//   const pinRef = useRef(''); // latest pincode, so that an old reply is ignored
//   const token = localStorage.getItem('token');
//   const config = { headers: { Authorization: `Bearer ${token}` } };
//   const url = `${BASE_URL}/api/order-flow/customer`;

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
//       const { total: count, totalPages: pages } = res.data.pagination;
//       setRows(res.data.data);
//       setTotal(count);
//       setTotalPages(pages);
//       // After deleting the last record of a page, go back one page
//       if (page > pages) setPage(pages);
//     } catch (err) {
//       alert(err.response?.data?.message || 'Error loading customers');
//     } finally {
//       setLoading(false);
//     }
//   };

//   // Fill city, district, state, state code and country from the pincode
//   const lookupPincode = async (pin) => {
//     pinRef.current = pin;
//     setCityOptions([]);
//     setPinNote('');
//     if (!/^[1-9]\d{5}$/.test(pin)) return;
//     setForm((prev) => ({ ...prev, city: '', district: '', state: '', stateCode: '' }));
//     setPinNote('Finding location...');
//     try {
//       // fetch is used so that our login token is not sent to the outside service
//       const res = await fetch(`https://api.postalpincode.in/pincode/${pin}`);
//       const [result] = await res.json();
//       if (pinRef.current !== pin) return;
//       const offices = result?.PostOffice || [];
//       if (!offices.length) {
//         setPinNote('Pincode not found. Enter the location yourself.');
//         return;
//       }
//       const po = offices[0];
//       const state = matchState(po.State, pin);
//       const city = po.District;
//       setCityOptions([...new Set([city, po.Block, ...offices.map((o) => o.Name)].filter((c) => c && c !== 'NA'))]);
//       setForm((prev) => ({
//         ...prev, city, district: po.District, state,
//         stateCode: STATE_CODES[state] || '', country: po.Country || 'India'
//       }));
//       setPinNote('');
//     } catch (err) {
//       if (pinRef.current === pin) setPinNote('Could not fetch the location. Enter it yourself.');
//     }
//   };

//   // Pick the pincode out of the address when the user leaves the box
//   const handleAddressBlur = () => {
//     const pin = form.address.match(/\b[1-9]\d{2}\s?\d{3}\b/g)?.pop().replace(/\s/g, '');
//     if (pin && pin !== form.pincode) {
//       setForm((prev) => ({ ...prev, pincode: pin }));
//       lookupPincode(pin);
//     }
//   };

//   const openForm = (data, id) => {
//     setForm(data);
//     setEditId(id);
//     setErrors({});
//     setSaveError('');
//     setCityOptions([]);
//     setPinNote('');
//     pinRef.current = data.pincode;
//     setOpenActionId(null);
//     setShowModal(true);
//   };
//   const handleOpenAdd = () => openForm(EMPTY_FORM, null);
//   const handleOpenEdit = (row) =>
//     openForm(Object.fromEntries(Object.keys(EMPTY_FORM).map((k) => [k, row[k] || EMPTY_FORM[k]])), row._id);

//   const handleOpenView = (row) => {
//     setViewRow(row);
//     setOpenActionId(null);
//   };

//   const handleChange = (field, raw) => {
//     let value = raw;
//     if (field.upper) value = value.toUpperCase();
//     if (field.digits) value = value.replace(/\D/g, '');
//     const extra = field.key === 'state' ? { stateCode: STATE_CODES[value] || '' } : {};
//     setForm((prev) => ({ ...prev, [field.key]: value, ...extra }));
//     setErrors((prev) => ({ ...prev, [field.key]: undefined }));
//     if (field.key === 'pincode') lookupPincode(value);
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
//     if (!window.confirm('Are you sure you want to delete this Customer?')) return;
//     try {
//       await axios.delete(`${url}/${id}`, config);
//       setOpenActionId(null);
//       setSelected((prev) => prev.filter((x) => x !== id));
//       fetchData();
//     } catch (err) {
//       alert(err.response?.data?.message || 'Error deleting record');
//     }
//   };

//   const menuItem = 'w-full text-left px-4 py-2.5 text-sm hover:bg-gray-50';

//   return (
//     <div className="p-6 bg-[#F8FFFC] min-h-screen" style={FONT}>
//       <div className="mb-6">
//         <h1 className="text-2xl font-bold text-[#151C26]">Customer</h1>
//         <p className="text-sm text-gray-600 mt-1">
//           Manage customers for sales orders and sales invoices
//         </p>
//       </div>

//       <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6 flex flex-wrap items-center justify-between gap-4">
//         <div className="relative flex-1 max-w-xl">
//           <input
//             type="text"
//             placeholder="Search by code, name, GSTIN, contact, type..."
//             value={search}
//             onChange={(e) => { setSearch(e.target.value); setPage(1); }}
//             className="w-full h-[45px] pl-12 pr-4 text-sm border border-gray-300 rounded-lg focus:outline-none focus:border-[#0A5C60]"
//           />
//           <svg className="w-5 h-5 text-gray-400 absolute left-4 top-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
//           </svg>
//         </div>
//         <button onClick={handleOpenAdd} className={`${primaryBtn} flex items-center gap-3 px-6 h-[45px]`}>
//           <span className="text-xl leading-none">+</span> Add Customer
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
//               {[['Code', 'w-[10%]'], ['Name', 'w-[18%]'], ['Contact', 'w-[14%]'], ['GSTIN', 'w-[16%]'], ['PAN', 'w-[11%]'], ['Type', 'w-[10%]'], ['Status', 'w-[9%]']].map(([h, width]) => (
//                 <th key={h} className={`px-3 py-5 font-bold ${width}`}>{h}</th>
//               ))}
//               <th className="px-6 py-5 font-bold text-center rounded-tr-xl">Actions</th>
//             </tr>
//           </thead>
//           <tbody>
//             {loading || rows.length === 0 ? (
//               <tr>
//                 <td colSpan={9} className="p-10 text-center text-gray-400">
//                   {loading ? 'Loading...' : 'No records found'}
//                 </td>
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
//                   <td className="px-3 py-5 text-[#151C26]">
//                     {row.contactPerson || '-'}
//                     {row.contact && <div className="text-xs text-gray-400">{row.contact}</div>}
//                   </td>
//                   <td className="px-3 py-5 text-[#151C26]">{row.gstin || '-'}</td>
//                   <td className="px-3 py-5 text-[#151C26]">{row.pan || '-'}</td>
//                   <td className="px-3 py-5">
//                     <span className="px-3 py-1 rounded-full text-xs font-medium bg-blue-50 text-blue-700">{row.type || 'Regular'}</span>
//                   </td>
//                   <td className="px-3 py-5"><span className={statusClass(row.status)}>{row.status}</span></td>
//                   <td className="px-6 py-5 text-center relative">
//                     <button
//                       onClick={() => setOpenActionId(openActionId === row._id ? null : row._id)}
//                       aria-label="Actions" className="px-2 text-xl font-bold text-gray-600 rounded-md hover:bg-gray-100"
//                     >⋮</button>
//                     {openActionId === row._id && (
//                       <div ref={actionMenuRef} className="absolute right-6 top-14 text-left w-40 bg-white rounded-lg shadow-lg border border-gray-200 z-50 py-1">
//                         <button onClick={() => handleOpenView(row)} className={`${menuItem} text-gray-700`}>View Details</button>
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
//               <select
//                 value={limit}
//                 onChange={(e) => { setLimit(Number(e.target.value)); setPage(1); }}
//                 className="border border-gray-200 rounded px-2 py-1"
//               >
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
//         <Modal title={editId ? 'Edit Customer' : 'Add New Customer'} onClose={() => setShowModal(false)}>
//           <form onSubmit={handleSubmit} noValidate>
//             {saveError && <p role="alert" className="mb-4 p-3 rounded-lg bg-red-50 text-red-800 text-sm">{saveError}</p>}
//             <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
//               {FIELDS.map((f) => {
//                 const props = {
//                   value: form[f.key],
//                   onChange: (e) => handleChange(f, e.target.value),
//                   'aria-invalid': !!errors[f.key],
//                   className: `${inputClass} ${errors[f.key] ? 'border-red-500' : 'border-gray-300'} ${f.readOnly ? 'bg-gray-100' : 'bg-white'}`
//                 };
//                 return (
//                   <React.Fragment key={f.key}>
//                     {f.section && <h3 className={sectionClass}>{f.section}</h3>}
//                     <label className={`block text-sm font-medium text-gray-700 ${f.wide ? 'sm:col-span-2' : ''}`}>
//                       <span className="block mb-1">{f.label}</span>
//                       {f.options ? (
//                         <select {...props}>{f.options.map((o) => <option key={o} value={o}>{o || 'Select state'}</option>)}</select>
//                       ) : f.textarea ? (
//                         <textarea {...props} rows="2" maxLength={f.max} placeholder={f.placeholder} onBlur={handleAddressBlur} />
//                       ) : (
//                         <input {...props} type={f.type || 'text'} inputMode={f.digits ? 'numeric' : undefined} maxLength={f.max} placeholder={f.placeholder} readOnly={f.readOnly} list={f.list} />
//                       )}
//                       {f.key === 'pincode' && pinNote && <span role="status" className="block mt-1 text-xs font-normal text-gray-500">{pinNote}</span>}
//                       {errors[f.key] && <span className="block mt-1 text-xs font-normal text-red-600">{errors[f.key]}</span>}
//                     </label>
//                   </React.Fragment>
//                 );
//               })}
//             </div>
//             <datalist id="city-options">
//               {cityOptions.map((c) => <option key={c} value={c} />)}
//             </datalist>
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
//     </div>
//   );
// };

// export default CustomerMaster;