import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import BASE_URL from '../../../config/Config';

const API = `${BASE_URL}/api/order-flow/customer`;
const auth = () => ({ headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } });

const FIELDS = [
  { key: 'code', label: 'Code', required: true },
  { key: 'name', label: 'Name', required: true },
  { key: 'address', label: 'Address', wide: true },
  { key: 'contactPerson', label: 'Contact person' },
  { key: 'contact', label: 'Contact number' },
  { key: 'email', label: 'Email', type: 'email', wide: true },
  { key: 'gstin', label: 'GSTIN' },
  { key: 'pan', label: 'PAN' },
];
const EMPTY = { ...Object.fromEntries(FIELDS.map((f) => [f.key, ''])), status: 'Active' };

const input =
  'w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#0A5C60]';
const primary =
  'bg-[#0A5C60] text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-[#08484B] disabled:opacity-50';
const secondary =
  'px-4 py-2 text-sm border border-gray-200 rounded-lg text-gray-600 hover:bg-gray-50 disabled:opacity-40';

const NEW_ADDRESS = {
  label: '',
  line1: '',
  line2: '',
  city: '',
  state: '',
  pincode: '',
  country: 'India',
};
const ADDRESS_FIELDS = [
  ['line1', 'Address line 1'],
  ['line2', 'Address line 2'],
  ['city', 'City'],
  ['state', 'State'],
  ['pincode', 'Pincode'],
  ['country', 'Country'],
];

const ICONS = {
  view: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zm10 3a3 3 0 100-6 3 3 0 000 6z',
  edit: 'M4 20h4L19 9l-4-4L4 16v4z',
  ship: 'M2 6h11v10H2V6zm11 4h5l3 3v3h-8M6 19a2 2 0 100-4 2 2 0 000 4zm11 0a2 2 0 100-4 2 2 0 000 4z',
  delete: 'M4 7h16M9 7V4h6v3m-9 0l1 13h10l1-13',
};

const MenuItem = ({ icon, label, danger, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className={`w-full flex items-center gap-3 px-4 py-3 text-sm ${danger ? 'text-red-600 hover:bg-red-50' : 'text-gray-700 hover:bg-gray-50'}`}
  >
    <svg
      className="w-5 h-5"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      viewBox="0 0 24 24"
    >
      <path d={ICONS[icon]} />
    </svg>
    {label}
  </button>
);

const CustomerMaster = () => {
  const [rows, setRows] = useState([]);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(5);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [modal, setModal] = useState(null); // 'add' | 'edit' | 'view'
  const [menu, setMenu] = useState(null); // { row, top, right }
  const [shipRow, setShipRow] = useState(null);
  const [address, setAddress] = useState(NEW_ADDRESS);
  const [form, setForm] = useState(EMPTY);
  const [editId, setEditId] = useState(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await axios.get(API, { ...auth(), params: { page, limit, search } });
      setRows(data.data);
      setTotal(data.pagination.total);
      setTotalPages(data.pagination.totalPages);
      if (page > data.pagination.totalPages) setPage(data.pagination.totalPages);
    } catch (err) {
      alert(err.response?.data?.message || 'Could not load customers');
    } finally {
      setLoading(false);
    }
  }, [page, limit, search]);

  useEffect(() => {
    const timer = setTimeout(fetchData, 300);
    return () => clearTimeout(timer);
  }, [fetchData]);

  const toggleMenu = (e, row) => {
    const r = e.currentTarget.getBoundingClientRect();
    const top = r.bottom + 220 > window.innerHeight ? Math.max(r.top - 220, 8) : r.bottom + 4;
    setMenu({ row, top, right: window.innerWidth - r.right });
  };

  const openShipping = (row) => {
    setMenu(null);
    setAddress(NEW_ADDRESS);
    setShipRow(row);
  };

  const saveAddress = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const shippingAddresses = [...(shipRow.shippingAddresses || []), address];
      await axios.put(`${API}/${shipRow._id}`, { shippingAddresses }, auth());
      setShipRow(null);
      fetchData();
    } catch (err) {
      alert(err.response?.data?.message || 'Error saving address');
    } finally {
      setSaving(false);
    }
  };

  const open = (mode, row) => {
    setMenu(null);
    setForm(
      row ? Object.fromEntries(Object.keys(EMPTY).map((k) => [k, row[k] || EMPTY[k]])) : EMPTY,
    );
    setEditId(row?._id || null);
    setModal(mode);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editId) await axios.put(`${API}/${editId}`, form, auth());
      else await axios.post(API, form, auth());
      setModal(null);
      fetchData();
    } catch (err) {
      alert(err.response?.data?.message || 'Error saving customer');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (row) => {
    setMenu(null);
    if (!window.confirm(`Delete customer "${row.name}"?`)) return;
    try {
      await axios.delete(`${API}/${row._id}`, auth());
      fetchData();
    } catch (err) {
      alert(err.response?.data?.message || 'Error deleting customer');
    }
  };

  const view = modal === 'view';
  const viewRow = rows.find((r) => r._id === editId);

  return (
    <div className="p-6 bg-[#F8FFFC] min-h-screen">
      <h1 className="text-2xl font-bold text-[#0A5C60]">Customer</h1>
      <p className="text-sm text-gray-500 mt-1 mb-6">
        Manage customers for sales orders and sales invoices
      </p>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 mb-5 flex flex-wrap justify-between gap-3">
        <input
          className={`${input} max-w-md`}
          placeholder="Search by code, name, address, GSTIN, contact..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />
        <button className={primary} onClick={() => open('add')}>
          + Add Customer
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-[#0A5C60] text-white text-xs uppercase">
            <tr>
              {['#', 'Code', 'Name', 'Contact', 'GSTIN', 'Status', 'Actions'].map((h) => (
                <th key={h} className="p-3">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading || rows.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-10 text-center text-gray-400">
                  {loading ? 'Loading...' : 'No customers found'}
                </td>
              </tr>
            ) : (
              rows.map((row, i) => (
                <tr key={row._id} className="border-b border-gray-100 hover:bg-[#F8FFFC]">
                  <td className="p-3 text-gray-500">{(page - 1) * limit + i + 1}</td>
                  <td className="p-3 font-medium">{row.code}</td>
                  <td className="p-3">{row.name}</td>
                  <td className="p-3">
                    {row.contactPerson || '-'}
                    <div className="text-xs text-gray-400">{row.contact}</div>
                  </td>
                  <td className="p-3">{row.gstin || '-'}</td>
                  <td className="p-3">
                    <span
                      className={`px-2.5 py-1 rounded-full text-xs font-medium ${row.status === 'Inactive' ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}
                    >
                      {row.status || 'Active'}
                    </span>
                  </td>
                  <td className="p-3">
                    <button
                      type="button"
                      aria-label="Actions"
                      className="p-2 rounded-full text-gray-600 hover:bg-gray-100"
                      onClick={(e) => toggleMenu(e, row)}
                    >
                      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                        <path d="M10 6a2 2 0 110-4 2 2 0 010 4zm0 6a2 2 0 110-4 2 2 0 010 4zm0 6a2 2 0 110-4 2 2 0 010 4z" />
                      </svg>
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        <div className="flex flex-wrap items-center justify-between gap-3 p-3 text-xs text-gray-500">
          <span>Total: {total} record(s)</span>
          <div className="flex items-center gap-3">
            <label>
              Rows per page:{' '}
              <select
                className="border border-gray-200 rounded px-2 py-1"
                value={limit}
                onChange={(e) => {
                  setLimit(Number(e.target.value));
                  setPage(1);
                }}
              >
                {[5, 10, 25, 50].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
            <span>
              Page {page} of {totalPages}
            </span>
            <button className={secondary} disabled={page <= 1} onClick={() => setPage(page - 1)}>
              Previous
            </button>
            <button
              className={secondary}
              disabled={page >= totalPages}
              onClick={() => setPage(page + 1)}
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {menu && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setMenu(null)}
          onWheel={() => setMenu(null)}
        >
          <div
            className="fixed w-60 bg-white rounded-lg shadow-lg border border-gray-100 py-1"
            style={{ top: menu.top, right: menu.right }}
            onClick={(e) => e.stopPropagation()}
          >
            <MenuItem icon="view" label="View Details" onClick={() => open('view', menu.row)} />
            <MenuItem icon="edit" label="Edit" onClick={() => open('edit', menu.row)} />
            <MenuItem
              icon="ship"
              label="Add Shipping Address"
              onClick={() => openShipping(menu.row)}
            />
            <div className="border-t border-gray-100" />
            <MenuItem icon="delete" label="Delete" danger onClick={() => handleDelete(menu.row)} />
          </div>
        </div>
      )}

      {shipRow && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <form
            onSubmit={saveAddress}
            className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col"
          >
            <div className="flex items-center gap-3 px-6 py-4 border-b border-gray-100">
              <h2 className="text-lg font-bold text-[#151C26]">Add Shipping Address</h2>
              <span className="px-3 py-1 rounded-full text-xs bg-[#E6F2F2] text-[#0A5C60]">
                {shipRow.name}
              </span>
              <button
                type="button"
                aria-label="Close"
                className="ml-auto text-2xl text-gray-500"
                onClick={() => setShipRow(null)}
              >
                ×
              </button>
            </div>
            <div className="p-6 overflow-y-auto space-y-5">
              <div>
                <p className="font-semibold text-[#0A5C60] mb-2">Address label</p>
                <div className="flex flex-wrap gap-2 mb-3">
                  {['Home', 'Office', 'Factory', 'Warehouse'].map((l) => (
                    <button
                      type="button"
                      key={l}
                      className={address.label === l ? primary : secondary}
                      onClick={() => setAddress({ ...address, label: l })}
                    >
                      {l}
                    </button>
                  ))}
                </div>
                <input
                  className={input}
                  placeholder="Or custom label (e.g., Branch Office)"
                  value={address.label}
                  onChange={(e) => setAddress({ ...address, label: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                {ADDRESS_FIELDS.map(([key, label]) => (
                  <label
                    key={key}
                    className={`text-sm font-medium text-gray-700 ${key.startsWith('line') ? 'col-span-2' : ''}`}
                  >
                    {label}
                    {key === 'line1' && ' *'}
                    <input
                      className={`${input} mt-1`}
                      required={key === 'line1'}
                      value={address[key]}
                      onChange={(e) => setAddress({ ...address, [key]: e.target.value })}
                    />
                  </label>
                ))}
              </div>
            </div>
            <div className="flex justify-end gap-2 px-6 py-4 border-t border-gray-100">
              <button type="button" className={secondary} onClick={() => setShipRow(null)}>
                Cancel
              </button>
              <button type="submit" className={primary} disabled={saving}>
                Add Address
              </button>
            </div>
          </form>
        </div>
      )}

      {view && viewRow && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
            <h2 className="text-lg font-bold text-[#0A5C60] mb-4">Customer Details</h2>
            <dl className="text-sm">
              {[...FIELDS, { key: 'status', label: 'Status' }].map((f) => (
                <div
                  key={f.key}
                  className="flex justify-between gap-4 border-b border-gray-100 py-2"
                >
                  <dt className="text-gray-500">{f.label}</dt>
                  <dd className="font-medium text-right break-all">{viewRow[f.key] || '-'}</dd>
                </div>
              ))}
            </dl>
            <h3 className="font-semibold text-[#0A5C60] mt-5 mb-2">Shipping addresses</h3>
            {viewRow.shippingAddresses?.length ? (
              viewRow.shippingAddresses.map((a) => (
                <div
                  key={a._id}
                  className="mb-2 border border-gray-100 rounded-lg p-3 text-sm text-gray-600"
                >
                  <div className="font-medium text-[#151C26]">{a.label || 'Address'}</div>
                  {ADDRESS_FIELDS.map(([k]) => a[k])
                    .filter(Boolean)
                    .join(', ')}
                </div>
              ))
            ) : (
              <p className="text-sm text-gray-400">No shipping address added</p>
            )}
            <div className="flex justify-end mt-6">
              <button type="button" className={primary} onClick={() => setModal(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {modal && !view && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <form
            onSubmit={handleSubmit}
            className="bg-white rounded-xl shadow-xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto"
          >
            <h2 className="text-lg font-bold text-[#0A5C60] mb-4">
              {editId ? 'Edit Customer' : 'Add New Customer'}
            </h2>
            <div className="grid grid-cols-2 gap-4">
              {FIELDS.map((f) => (
                <label
                  key={f.key}
                  className={`text-sm font-medium text-gray-700 ${f.wide ? 'col-span-2' : ''}`}
                >
                  {f.label}
                  {f.required && ' *'}
                  <input
                    className={`${input} mt-1`}
                    type={f.type || 'text'}
                    required={f.required}
                    value={form[f.key]}
                    onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                  />
                </label>
              ))}
              <label className="text-sm font-medium text-gray-700">
                Status
                <select
                  className={`${input} mt-1`}
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                >
                  <option>Active</option>
                  <option>Inactive</option>
                </select>
              </label>
            </div>
            <div className="flex justify-end gap-2 mt-6">
              <button type="button" className={secondary} onClick={() => setModal(null)}>
                Cancel
              </button>
              <button type="submit" className={primary} disabled={saving}>
                {editId ? 'Update' : 'Save'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default CustomerMaster;