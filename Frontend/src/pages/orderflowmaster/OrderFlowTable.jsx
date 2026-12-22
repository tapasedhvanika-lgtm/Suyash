import React, { useState, useEffect } from 'react';

export default function OrderFlowTable({ title, fields, storageKey, autoFetchInfo }) {
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState({});
  const [search, setSearch] = useState('');
  const [editId, setEditId] = useState(null);

  // Load from localStorage
  useEffect(() => {
    const saved = localStorage.getItem(storageKey);
    if (saved) setRows(JSON.parse(saved));
  }, [storageKey]);

  // Save to localStorage
  const saveRows = (newRows) => {
    setRows(newRows);
    localStorage.setItem(storageKey, JSON.stringify(newRows));
  };

  const handleChange = (field, value) => {
    setForm(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const firstField = fields[0];
    if (!form[firstField]) return alert(`${firstField} zaroori hai!`);

    if (editId) {
      // Edit existing
      const updated = rows.map(r => r._id === editId ? { ...form, _id: editId } : r);
      saveRows(updated);
      setEditId(null);
    } else {
      // Add new
      saveRows([...rows, { ...form, _id: Date.now() }]);
    }
    setForm({});
  };

  const handleEdit = (row) => {
    setForm(row);
    setEditId(row._id);
  };

  const handleDelete = (id) => {
    if (!window.confirm('Pakka delete karna hai?')) return;
    saveRows(rows.filter(r => r._id !== id));
  };

  const filtered = rows.filter(row =>
    Object.values(row).some(val =>
      String(val).toLowerCase().includes(search.toLowerCase())
    )
  );

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      <div className="mb-4 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-[#0A5C60]">{title}</h1>
          {autoFetchInfo && <p className="text-xs text-gray-500 mt-1">{autoFetchInfo}</p>}
        </div>
        <input
          type="text"
          placeholder="Search..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="border rounded px-3 py-1.5 text-sm w-64 focus:outline-none focus:border-[#0A5C60]"
        />
      </div>

      {/* Add / Edit Form */}
      <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow p-4 mb-6">
        <h3 className="text-sm font-semibold text-gray-700 mb-3">
          {editId ? 'Edit Record' : 'Add New Record'}
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-3">
          {fields.map(field => (
            <div key={field}>
              <label className="block text-xs text-gray-600 mb-1">{field} *</label>
              <input
                type="text"
                value={form[field] || ''}
                onChange={(e) => handleChange(field, e.target.value)}
                className="w-full border rounded px-2 py-1.5 text-sm focus:outline-none focus:border-[#0A5C60]"
                placeholder={`Enter ${field}`}
              />
            </div>
          ))}
        </div>
        <div className="flex gap-2 mt-4">
          <button
            type="submit"
            className="bg-[#0A5C60] text-white px-4 py-1.5 rounded text-sm hover:bg-[#08484b]"
          >
            {editId ? 'Update' : '+ Save'}
          </button>
          {editId && (
            <button
              type="button"
              onClick={() => { setForm({}); setEditId(null); }}
              className="border px-4 py-1.5 rounded text-sm text-gray-600"
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      {/* Table */}
      <div className="bg-white rounded-lg shadow overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead>
            <tr className="bg-[#0A5C60] text-white text-xs uppercase">
              <th className="p-2">#</th>
              {fields.map(f => <th key={f} className="p-2">{f}</th>)}
              <th className="p-2 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={fields.length + 2} className="p-6 text-center text-gray-400">
                  Koi record nahi mila.
                </td>
              </tr>
            ) : (
              filtered.map((row, idx) => (
                <tr key={row._id} className="border-b hover:bg-gray-50">
                  <td className="p-2 text-gray-500">{idx + 1}</td>
                  {fields.map(f => <td key={f} className="p-2">{row[f] || '-'}</td>)}
                  <td className="p-2 text-right whitespace-nowrap">
                    <button onClick={() => handleEdit(row)} className="text-blue-600 text-xs mr-3 hover:underline">Edit</button>
                    <button onClick={() => handleDelete(row._id)} className="text-red-600 text-xs hover:underline">Delete</button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        <div className="p-3 text-xs text-gray-500 border-t">
          Total: {filtered.length} record(s)
        </div>
      </div>
    </div>
  );
}