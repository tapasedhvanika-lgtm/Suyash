import React, { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import axios from 'axios';
import BASE_URL from '../../../config/Config';

const API = `${BASE_URL}/api/order-flow/product`;
const UOM_API = `${BASE_URL}/api/order-flow/uom`;
const auth = () => ({ headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } });
const EMPTY = { code: '', name: '', category: '', uom: '', status: 'Active', description: '' };
const CATEGORY = { FG: 'Finished Good', SFG: 'Semi Finished Good' };

const css = `
.pm{padding:40px 48px;color:#111827}
.pm h1{margin:0;font-size:24px;font-weight:700}.pm .sub{margin:6px 0 24px;font-size:14px;color:#6b7280}
.pm .card{background:#fff;border:1px solid #e5e7eb;border-radius:10px;box-shadow:0 1px 4px rgba(0,0,0,.06)}
.pm .toolbar{display:flex;flex-wrap:wrap;justify-content:space-between;gap:12px;padding:15px;margin-bottom:24px}
.pm input,.pm select{padding:10px 14px;border:1px solid #cbd5e1;border-radius:6px;background:#fff;font-size:14px}
.pm .search{width:100%;max-width:520px}
.pm button,.pop button{cursor:pointer}.pm button:disabled{opacity:.4;cursor:default}
.pm .btn,.pop .btn{padding:11px 24px;border:1px solid transparent;border-radius:8px;background:#073b3f;color:#fff;font-size:14px;font-weight:600}
.pm .light,.pop .light{background:#fff;border-color:#d1d5db;color:#374151}
.pm .scroll{overflow-x:auto}.pm table{width:100%;border-collapse:collapse;font-size:14px}
.pm th{background:#073b3f;color:#fff;text-align:left;padding:22px 16px}
.pm td{padding:14px 16px;border-bottom:1px solid #e5e7eb}.pm td small{display:block;color:#9ca3af}
.pm .tag{display:inline-block;padding:5px 10px;border-radius:4px;background:#d1fae5;color:#065f46}
.pm .tag.sfg{background:#fef3c7;color:#92400e}.pm .tag.off{background:#fee2e2;color:#991b1b}
.pm .dots{border:0;background:none;font-size:20px;padding:4px 12px}
.pm .backdrop{position:fixed;inset:0;z-index:40}
.pm .menu{position:fixed;min-width:160px;background:#fff;border:1px solid #e5e7eb;border-radius:8px;box-shadow:0 8px 20px rgba(0,0,0,.15)}
.pm .menu button{display:block;width:100%;padding:11px 16px;border:0;background:none;text-align:left}
.pm .menu button:hover{background:#f1f5f9}
.pm .pager{display:flex;flex-wrap:wrap;justify-content:flex-end;align-items:center;gap:16px;padding:14px 16px;font-size:14px}

.pop{position:fixed;inset:0;z-index:2000;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(0,0,0,.55)}
.pop form{display:flex;flex-direction:column;width:100%;max-width:1120px;max-height:92vh;overflow:hidden;background:#fff;border-radius:16px;box-shadow:0 20px 50px rgba(0,0,0,.3)}
.pop .head{display:flex;justify-content:space-between;align-items:center;padding:20px 30px;background:linear-gradient(90deg,#073b3f,#0f5254,#073b3f);color:#fff}
.pop .head h2{margin:0;font-size:24px;font-weight:700;color:#fff}.pop .head p{margin:6px 0 0;font-size:16px;color:#e6f2f2}
.pop .x{border:0;background:none;color:#fff;font-size:22px}
.pop .body{padding:20px 40px 32px;overflow-y:auto}
.pop h3{margin:24px 0;padding-bottom:12px;border-bottom:1px solid #111827;font-size:17px;font-weight:700;color:#111827}
.pop .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:30px}
.pop label{display:flex;flex-direction:column;gap:10px;font-size:13px;font-weight:700;text-transform:uppercase;color:#6b7280}
.pop em{font-style:normal;color:#dc2626}
.pop input,.pop select,.pop textarea{box-sizing:border-box;width:100%;padding:13px 16px;border:1px solid #d1d5db;border-radius:8px;background:#fff;font-size:16px;font-weight:400;text-transform:none;color:#111827}
.pop input:focus,.pop select:focus,.pop textarea:focus{outline:2px solid #0f5254;border-color:transparent}
.pop :disabled{background:#f3f4f6}.pop .wide{grid-column:1/-1}
.pop .foot{display:flex;justify-content:flex-end;gap:14px;padding:20px 30px;background:#f9fafb;border-top:1px solid #e5e7eb}
`;

const ProductMaster = () => {
  const [rows, setRows] = useState([]);
  const [uoms, setUoms] = useState([]);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(5);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [menu, setMenu] = useState(null);
  const [modal, setModal] = useState(null); // 'add' | 'edit' | 'view'
  const [form, setForm] = useState(EMPTY);
  const [editId, setEditId] = useState(null);

  const showError = (err) => alert(err.response?.data?.message || err.message);

  useEffect(() => {
    axios
      .get(UOM_API, { ...auth(), params: { limit: 500 } })
      .then(({ data }) => setUoms(data.data.map((u) => u.name || u.code || u.uomName).filter(Boolean)))
      .catch(showError);
  }, []);

  const fetchData = useCallback(async () => {
    try {
      const { data } = await axios.get(API, { ...auth(), params: { page, limit, search } });
      setRows(data.data);
      setTotal(data.pagination.total);
      setTotalPages(data.pagination.totalPages);
      if (page > data.pagination.totalPages) setPage(data.pagination.totalPages);
    } catch (err) {
      showError(err);
    }
  }, [page, limit, search]);

  useEffect(() => {
    const timer = setTimeout(fetchData, 300);
    return () => clearTimeout(timer);
  }, [fetchData]);

  const open = (mode, row) => {
    setMenu(null);
    setForm(row ? Object.fromEntries(Object.keys(EMPTY).map((k) => [k, row[k] || EMPTY[k]])) : EMPTY);
    setEditId(row?._id || null);
    setModal(mode);
  };

  const toggleMenu = (e, row) => {
    const r = e.currentTarget.getBoundingClientRect();
    const top = r.bottom + 160 > window.innerHeight ? r.top - 140 : r.bottom + 4;
    setMenu({ row, top, right: window.innerWidth - r.right });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editId) await axios.put(`${API}/${editId}`, form, auth());
      else await axios.post(API, form, auth());
      setModal(null);
      fetchData();
    } catch (err) {
      showError(err);
    }
  };

  const handleDeactivate = async (row) => {
    setMenu(null);
    if (!window.confirm(`Deactivate product "${row.name}"?`)) return;
    try {
      await axios.delete(`${API}/${row._id}`, auth());
      fetchData();
    } catch (err) {
      showError(err);
    }
  };

  const view = modal === 'view';
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const select = (key, label, options) => (
    <label>
      <span>{label} <em>*</em></span>
      <select required disabled={view} value={form[key]} onChange={set(key)}>
        <option value="" disabled>Select</option>
        {options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
      </select>
    </label>
  );

  const text = (key, label, placeholder) => (
    <label>
      <span>{label} <em>*</em></span>
      <input required disabled={view} placeholder={placeholder} value={form[key]} onChange={set(key)} />
    </label>
  );

  return (
    <div className="pm">
      <style>{css}</style>
      <h1>Product</h1>
      <p className="sub">Manage semi finished and finished product records</p>

      <div className="card toolbar">
        <input className="search" placeholder="Search by code, name, category..." value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
        <button className="btn" onClick={() => open('add')}>+ Add Product</button>
      </div>

      <div className="card">
        <div className="scroll">
          <table>
            <thead>
              <tr>{['#', 'Code', 'Name', 'Category', 'UOM', 'Status', 'Actions'].map((h) => <th key={h}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {rows.map((row, i) => (
                <tr key={row._id}>
                  <td>{(page - 1) * limit + i + 1}</td>
                  <td>{row.code}</td>
                  <td>{row.name}<small>{row.description}</small></td>
                  <td><span className={`tag ${row.category === 'SFG' ? 'sfg' : ''}`}>{CATEGORY[row.category]}</span></td>
                  <td>{row.uom}</td>
                  <td><span className={`tag ${row.status === 'Inactive' ? 'off' : ''}`}>{row.status}</span></td>
                  <td><button className="dots" aria-label="Actions" onClick={(e) => toggleMenu(e, row)}>⋮</button></td>
                </tr>
              ))}
              {!rows.length && <tr><td colSpan={7}>No products found</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="pager">
          <span>Total: {total}</span>
          <span>Rows per page:</span>
          <select value={limit} onChange={(e) => { setLimit(Number(e.target.value)); setPage(1); }}>
            {[5, 10, 25, 50].map((n) => <option key={n}>{n}</option>)}
          </select>
          <span>Page {page} of {totalPages}</span>
          <button className="btn light" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
          <button className="btn light" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>Next</button>
        </div>
      </div>

      {menu && (
        <div className="backdrop" onClick={() => setMenu(null)} onWheel={() => setMenu(null)}>
          <div className="menu" style={{ top: menu.top, right: menu.right }} onClick={(e) => e.stopPropagation()}>
            <button onClick={() => open('view', menu.row)}>View Details</button>
            <button onClick={() => open('edit', menu.row)}>Edit</button>
            {menu.row.status !== 'Inactive' && <button onClick={() => handleDeactivate(menu.row)}>Deactivate</button>}
          </div>
        </div>
      )}

      {modal && createPortal(
        <div className="pop">
          <form onSubmit={handleSubmit}>
            <div className="head">
              <div>
                <h2>{view ? 'Product Details' : editId ? 'Edit Product' : 'Add Product'}</h2>
                <p>Record semi finished and finished product details.</p>
              </div>
              <button type="button" className="x" aria-label="Close" onClick={() => setModal(null)}>✕</button>
            </div>
            <div className="body">
              <h3>Product Details</h3>
              <div className="grid">
                {text('code', 'Product Code', 'e.g. VLV-01')}
                {text('name', 'Product Name', 'e.g. Valve A')}
                {select('category', 'Category', Object.entries(CATEGORY))}
              </div>
              <h3>Unit &amp; Status</h3>
              <div className="grid">
                {select('uom', 'Unit', uoms.map((u) => [u, u]))}
                {select('status', 'Status', [['Active', 'Active'], ['Inactive', 'Inactive']])}
                <label className="wide">
                  Description
                  <textarea rows={3} disabled={view} placeholder="Enter description" value={form.description} onChange={set('description')} />
                </label>
              </div>
            </div>
            <div className="foot">
              <button type="button" className="btn light" onClick={() => setModal(null)}>{view ? 'Close' : 'Cancel'}</button>
              {!view && <button type="submit" className="btn">{editId ? 'Update Product' : 'Save Product'}</button>}
            </div>
          </form>
        </div>,
        document.body,
      )}
    </div>
  );
};

export default ProductMaster;