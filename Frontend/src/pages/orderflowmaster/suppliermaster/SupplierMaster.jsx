import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import BASE_URL from '../../../config/Config';

const SupplierMaster = () => {
  const [rows, setRows] = useState([]);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(5);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [viewRow, setViewRow] = useState(null);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState({
    code: '', name: '', address: '', contactPerson: '', contactNumber: '',
    email: '', gstin: '', pan: '', type: 'Supplier', status: 'Active'
  });
  const [openActionId, setOpenActionId] = useState(null);
  const actionMenuRef = useRef(null);
  const token = localStorage.getItem('token');

  // Close action menu on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (actionMenuRef.current && !actionMenuRef.current.contains(e.target)) {
        setOpenActionId(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Fetch on page/limit/search change
  useEffect(() => {
    fetchData();
  }, [page, limit, search]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${BASE_URL}/api/order-flow/supplier`, {
        params: { page, limit, search },
        headers: { Authorization: `Bearer ${token}` }
      });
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

  const handleSearchChange = (e) => {
    setSearch(e.target.value);
    setPage(1);
  };

  const handleOpenAdd = () => {
    setForm({
      code: '', name: '', address: '', contactPerson: '', contactNumber: '',
      email: '', gstin: '', pan: '', type: 'Supplier', status: 'Active'
    });
    setEditId(null);
    setShowModal(true);
  };

  const handleOpenEdit = (row) => {
    setForm({
      code: row.code || '', name: row.name || '', address: row.address || '',
      contactPerson: row.contactPerson || '', contactNumber: row.contactNumber || '',
      email: row.email || '', gstin: row.gstin || '', pan: row.pan || '',
      type: row.type || 'Supplier', status: row.status || 'Active'
    });
    setEditId(row._id);
    setOpenActionId(null);
    setShowModal(true);
  };

  const handleOpenView = (row) => {
    setViewRow(row);
    setOpenActionId(null);
    setShowViewModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editId) {
        await axios.put(`${BASE_URL}/api/order-flow/supplier/${editId}`, form, {
          headers: { Authorization: `Bearer ${token}` }
        });
      } else {
        await axios.post(`${BASE_URL}/api/order-flow/supplier`, form, {
          headers: { Authorization: `Bearer ${token}` }
        });
      }
      setShowModal(false);
      fetchData();
    } catch (err) {
      alert(err.response?.data?.message || 'Error saving record');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this Supplier?')) return;
    try {
      await axios.delete(`${BASE_URL}/api/order-flow/supplier/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setOpenActionId(null);
      fetchData();
    } catch (err) {
      alert(err.response?.data?.message || 'Error deleting record');
    }
  };

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= totalPages) setPage(newPage);
  };

  return (
    <div className="p-6 bg-[#F8FFFC] min-h-screen">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-[#0A5C60]">Supplier</h1>
        <p className="text-sm text-gray-500 mt-1">
          Manage suppliers and job workers for procurement and job-work transactions
        </p>
      </div>

      {/* Search + Add */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 mb-5 flex items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <input
            type="text"
            placeholder="Search by code, name, GSTIN, contact, type..."
            value={search}
            onChange={handleSearchChange}
            className="w-full pl-10 pr-4 py-2.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:border-[#0A5C60]"
          />
          <svg className="w-5 h-5 text-gray-400 absolute left-3 top-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>
        <button
          onClick={handleOpenAdd}
          className="flex items-center gap-2 bg-[#0A5C60] text-white px-4 py-2.5 rounded-lg text-sm font-medium hover:bg-[#08484B] transition"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Add Supplier
        </button>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 relative">
        <table className="w-full text-sm text-left">
          <thead>
            <tr className="bg-[#0A5C60] text-white text-xs uppercase tracking-wide">
              <th className="p-3 w-12">#</th>
              <th className="p-3">Code</th>
              <th className="p-3">Name</th>
              <th className="p-3">Contact</th>
              <th className="p-3">GSTIN</th>
              <th className="p-3">PAN</th>
              <th className="p-3">Type</th>
              <th className="p-3">Status</th>
              <th className="p-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={9} className="p-10 text-center text-gray-400">Loading...</td></tr>
            ) : rows.length === 0 ? (
              <tr><td colSpan={9} className="p-10 text-center text-gray-400">No records found</td></tr>
            ) : (
              rows.map((row, idx) => (
                <tr
                  key={row._id}
                  className={`${idx < rows.length - 1 ? 'border-b border-gray-100' : ''} hover:bg-[#F8FFFC] transition`}
                >
                  <td className="p-3 text-gray-500">{(page - 1) * limit + idx + 1}</td>
                  <td className="p-3 font-medium text-[#151C26]">{row.code}</td>
                  <td className="p-3 text-[#4B5568]">{row.name}</td>
                  <td className="p-3 text-[#4B5568]">
                    {row.contactPerson || '-'}
                    {row.contactNumber && <div className="text-xs text-gray-400">{row.contactNumber}</div>}
                  </td>
                  <td className="p-3 text-[#4B5568]">{row.gstin || '-'}</td>
                  <td className="p-3 text-[#4B5568]">{row.pan || '-'}</td>
                  <td className="p-3">
                    <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-blue-50 text-blue-700">
                      {row.type || 'Supplier'}
                    </span>
                  </td>
                  <td className="p-3">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                      row.status === 'Active' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                    }`}>
                      {row.status}
                    </span>
                  </td>
                  <td className="p-3 text-right relative">
                    <button
                      onClick={() => setOpenActionId(openActionId === row._id ? null : row._id)}
                      className="p-1.5 rounded-md hover:bg-gray-100 text-gray-500"
                    >
                      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                        <path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z" />
                      </svg>
                    </button>

                    {openActionId === row._id && (
                      <div
                        ref={actionMenuRef}
                        className="absolute right-2 mt-1 w-40 bg-white rounded-lg shadow-lg border border-gray-200 z-50 py-1"
                      >
                        <button
                          onClick={() => handleOpenView(row)}
                          className="w-full flex items-center gap-2 px-3 py-2 text-xs text-gray-700 hover:bg-gray-50"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                          </svg>
                          View Details
                        </button>
                        <button
                          onClick={() => handleOpenEdit(row)}
                          className="w-full flex items-center gap-2 px-3 py-2 text-xs text-gray-700 hover:bg-gray-50"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                          </svg>
                          Edit
                        </button>
                        <button
                          onClick={() => handleDelete(row._id)}
                          className="w-full flex items-center gap-2 px-3 py-2 text-xs text-red-600 hover:bg-red-50"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                          Delete
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        {/* Pagination footer */}
        <div className="flex items-center justify-between p-3 border-t border-gray-100 text-xs text-gray-500">
          <div>Total: {total} record(s)</div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1">
              <span>Rows per page:</span>
              <select
                value={limit}
                onChange={(e) => { setLimit(Number(e.target.value)); setPage(1); }}
                className="border border-gray-200 rounded px-2 py-1 text-xs"
              >
                {[5, 10, 25, 50].map(n => <option key={n} value={n}>{n}</option>)}
              </select>
            </div>
            <div>
              {total === 0 ? '0' : (page - 1) * limit + 1}–{Math.min(page * limit, total)} of {total}
            </div>
            <div className="flex gap-1">
              <button
                onClick={() => handlePageChange(page - 1)}
                disabled={page === 1}
                className="px-2 py-1 rounded hover:bg-gray-100 disabled:opacity-40"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
              </button>
              <button
                onClick={() => handlePageChange(page + 1)}
                disabled={page === totalPages}
                className="px-2 py-1 rounded hover:bg-gray-100 disabled:opacity-40"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
            <h2 className="text-lg font-bold text-[#0A5C60] mb-4">
              {editId ? 'Edit Supplier' : 'Add New Supplier'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Code *</label>
                  <input type="text" required value={form.code}
                    onChange={(e) => setForm({ ...form, code: e.target.value })}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#0A5C60]"
                    placeholder="e.g., SUP-001" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Name *</label>
                  <input type="text" required value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#0A5C60]"
                    placeholder="e.g., ABC Metals" />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
                <textarea rows="2" value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#0A5C60]"
                  placeholder="Full address" />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Contact Person</label>
                  <input type="text" value={form.contactPerson}
                    onChange={(e) => setForm({ ...form, contactPerson: e.target.value })}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#0A5C60]"
                    placeholder="e.g., Ramesh" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Contact Number</label>
                  <input type="text" value={form.contactNumber}
                    onChange={(e) => setForm({ ...form, contactNumber: e.target.value })}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#0A5C60]"
                    placeholder="e.g., 9876543210" />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <input type="email" value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#0A5C60]"
                  placeholder="e.g., supplier@company.com" />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">GSTIN</label>
                  <input type="text" value={form.gstin}
                    onChange={(e) => setForm({ ...form, gstin: e.target.value })}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#0A5C60]"
                    placeholder="e.g., 27AAACH7409R1Z1" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">PAN</label>
                  <input type="text" value={form.pan}
                    onChange={(e) => setForm({ ...form, pan: e.target.value })}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#0A5C60]"
                    placeholder="e.g., ABCDE1234F" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
                  <select value={form.type}
                    onChange={(e) => setForm({ ...form, type: e.target.value })}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#0A5C60]">
                    <option value="Supplier">Supplier</option>
                    <option value="Job Worker">Job Worker</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                  <select value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#0A5C60]">
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-sm border border-gray-200 rounded-lg text-gray-600 hover:bg-gray-50">
                  Cancel
                </button>
                <button type="submit"
                  className="px-4 py-2 text-sm bg-[#0A5C60] text-white rounded-lg font-medium hover:bg-[#08484B]">
                  {editId ? 'Update' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Modal */}
      {showViewModal && viewRow && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-[#0A5C60]">Supplier Details</h2>
              <button onClick={() => setShowViewModal(false)} className="text-gray-400 hover:text-gray-600">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between border-b pb-2"><span className="text-gray-500">Code:</span><span className="font-medium">{viewRow.code}</span></div>
              <div className="flex justify-between border-b pb-2"><span className="text-gray-500">Name:</span><span className="font-medium">{viewRow.name}</span></div>
              <div className="flex justify-between border-b pb-2"><span className="text-gray-500">Address:</span><span className="font-medium">{viewRow.address || '-'}</span></div>
              <div className="flex justify-between border-b pb-2"><span className="text-gray-500">Contact Person:</span><span className="font-medium">{viewRow.contactPerson || '-'}</span></div>
              <div className="flex justify-between border-b pb-2"><span className="text-gray-500">Contact Number:</span><span className="font-medium">{viewRow.contactNumber || '-'}</span></div>
              <div className="flex justify-between border-b pb-2"><span className="text-gray-500">Email:</span><span className="font-medium">{viewRow.email || '-'}</span></div>
              <div className="flex justify-between border-b pb-2"><span className="text-gray-500">GSTIN:</span><span className="font-medium">{viewRow.gstin || '-'}</span></div>
              <div className="flex justify-between border-b pb-2"><span className="text-gray-500">PAN:</span><span className="font-medium">{viewRow.pan || '-'}</span></div>
              <div className="flex justify-between border-b pb-2"><span className="text-gray-500">Type:</span><span className="font-medium">{viewRow.type || '-'}</span></div>
              <div className="flex justify-between">
                <span className="text-gray-500">Status:</span>
                <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                  viewRow.status === 'Active' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                }`}>{viewRow.status}</span>
              </div>
            </div>
            <div className="flex justify-end mt-6">
              <button onClick={() => setShowViewModal(false)}
                className="px-4 py-2 text-sm bg-[#0A5C60] text-white rounded-lg font-medium hover:bg-[#08484B]">
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SupplierMaster;