// VERSION 9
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
.pop form{display:flex;flex-direction:column;width:100%;max-width:880px;max-height:92vh;overflow:hidden;background:#fff;border-radius:16px}
.pop .head{display:flex;justify-content:space-between;align-items:center;padding:14px 24px;background:linear-gradient(90deg,#073b3f,#0f5254,#073b3f);color:#fff}
.pop .head h2{margin:0;font-size:20px;font-weight:700;color:#fff}.pop .head p{margin:4px 0 0;font-size:14px;color:#e6f2f2}
.pop .x{border:0;background:none;color:#fff;font-size:22px}
.pop .body{padding:4px 28px 20px;overflow-y:auto}
.pop h3{margin:16px 0 14px;padding-bottom:8px;border-bottom:1px solid #e5e7eb;font-size:15px;font-weight:700}
.pop .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:16px}
.pop label{display:flex;flex-direction:column;gap:6px;font-size:12px;font-weight:700;text-transform:uppercase;color:#6b7280}
.pop em{font-style:normal;color:#dc2626}
.pop input,.pop select,.pop textarea{box-sizing:border-box;width:100%;padding:9px 12px;border:1px solid #d1d5db;border-radius:8px;background:#fff;font-size:14px;font-weight:400;color:#111827}
.pop input:focus,.pop select:focus,.pop textarea:focus{outline:2px solid #0f5254;border-color:transparent}
.pop :disabled{background:#f3f4f6}.pop .wide{grid-column:1/-1}
.pop .foot{display:flex;justify-content:flex-end;gap:10px;padding:12px 24px;background:#f9fafb;border-top:1px solid #e5e7eb}
.pm,.pm *,.pop,.pop *{font-family:Roboto,"Segoe UI",system-ui,sans-serif;letter-spacing:0}
.pm h1{font-size:22px}.pm .sub{font-size:13px}
.pm input,.pm select,.pm .btn{font-size:13px}
.pm table{font-size:13px}.pm th{font-size:13px;font-weight:600;padding:16px}
.pm td small{font-size:12px;margin-top:2px}
.pm .tag{font-size:12px;font-weight:500}
.pm .menu button{font-size:13px;padding:9px 16px}
.pm .pager{font-size:13px}
.pop .summary{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-top:20px;padding:16px 18px;background:#f0f7f7;border:1px solid #d5e8e8;border-radius:10px}
.pop .summary strong{display:block;font-size:20px;color:#073b3f}.pop .summary span{font-size:13px;color:#6b7280}
.pop .pill{padding:5px 12px;border-radius:999px;font-size:12px;font-weight:600;background:#d1fae5;color:#065f46}
.pop .summary .pill{color:#065f46}.pop .summary .pill.off{background:#fee2e2;color:#991b1b}
.pop dl{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));margin:16px 0 0;border:1px solid #e5e7eb;border-radius:10px;overflow:hidden;gap:1px;background:#e5e7eb}
.pop dl div{background:#fff;padding:14px 18px}.pop dl .wide{grid-column:1/-1}
.pop dt{font-size:12px;color:#6b7280;margin-bottom:5px}.pop dd{margin:0;font-size:15px;font-weight:500;color:#111827;white-space:pre-wrap;overflow-wrap:anywhere}
.pm .menu{min-width:224px;padding:8px 0}
.pm .menu button{display:flex;align-items:center;gap:20px;padding:13px 22px;font-size:14px}
.pm .menu svg{width:20px;height:20px;fill:#073b3f}
.pm .menu .danger{color:#ef4444;border-top:1px solid #e5e7eb;margin-top:6px}.pm .menu .danger svg{fill:#ef4444}
.pop .detail{width:100%;max-width:555px;max-height:92vh;display:flex;flex-direction:column;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 20px 50px rgba(0,0,0,.3)}
.pop .detail h2{margin:0;padding:19px 30px;background:#073b3f;color:#fff;font-size:20px;font-weight:700}
.pop .detail .list{padding:0 30px;overflow-y:auto}
.pop .detail .row{display:flex;justify-content:space-between;gap:24px;padding:13px 0;border-bottom:1px solid #e5e7eb;font-size:14px;color:#4b5563}
.pop .detail .row b{color:#111827;text-align:right;overflow-wrap:anywhere}
.pop .detail .end{display:flex;justify-content:flex-end;padding:30px 30px 22px}
.pop .detail .end button{border:0;background:none;color:#4b5563;font-size:17px;padding:8px 16px}
.pm .check{width:56px}.pm .check input{width:18px;height:18px;padding:0;cursor:pointer;accent-color:#0f5254}
`;

const ICONS = {
  view: 'M12 4.5C7 4.5 2.7 7.6 1 12c1.7 4.4 6 7.5 11 7.5s9.3-3.1 11-7.5c-1.7-4.4-6-7.5-11-7.5zM12 17a5 5 0 110-10 5 5 0 010 10zm0-8a3 3 0 100 6 3 3 0 000-6z',
  edit: 'M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a1 1 0 000-1.41l-2.34-2.34a1 1 0 00-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z',
  remove: 'M6 19a2 2 0 002 2h8a2 2 0 002-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z',
};
const Icon = ({ name }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICONS[name]} /></svg>
);

const ProductMaster = () => {
  const [rows, setRows] = useState([]);
  const [uoms, setUoms] = useState([]);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(5);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [menu, setMenu] = useState(null);
  const [selected, setSelected] = useState([]);
  const [modal, setModal] = useState(null); // 'add' | 'edit' | 'view'
  const [form, setForm] = useState(EMPTY);
  const [editId, setEditId] = useState(null);

  const showError = (err) => alert(err.response?.data?.message || err.message);

  useEffect(() => {
    axios
      .get(UOM_API, { ...auth(), params: { limit: 500, status: 'Active' } })
      .then(({ data }) => {
        const list = Array.isArray(data) ? data : data.data || data.rows || [];
        const names = list
          .filter((u) => u.status !== 'Inactive')
          .map((u) => u.name || u.code || u.uomName)
          .filter(Boolean);
        setUoms([...new Set(names)]);
      })
      .catch(showError);
  }, []);

  const fetchData = useCallback(async () => {
    try {
      const { data } = await axios.get(API, { ...auth(), params: { page, limit, search } });
      const list = Array.isArray(data) ? data : data.data || data.rows || [];
      const count = data.pagination?.total ?? data.total ?? list.length;
      const pages = data.pagination?.totalPages ?? (Math.ceil(count / limit) || 1);

      setRows(list);
      setSelected([]);
      setTotal(count);
      setTotalPages(pages);
      if (page > pages) setPage(pages);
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
    const top = r.bottom + 210 > window.innerHeight ? r.top - 200 : r.bottom + 4;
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

  const handleDelete = async (row) => {
    setMenu(null);
    if (!window.confirm(`Permanently delete product "${row.name}"?`)) return;
    try {
      await axios.delete(`${API}/${row._id}`, auth());
      fetchData();
    } catch (err) {
      showError(err);
    }
  };

  const view = modal === 'view';
  const allChecked = rows.length > 0 && selected.length === rows.length;
  const toggleAll = () => setSelected(allChecked ? [] : rows.map((r) => r._id));
  const toggleOne = (id) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const deleteSelected = async () => {
    if (!window.confirm(`Permanently delete ${selected.length} product(s)?`)) return;
    const results = await Promise.allSettled(selected.map((id) => axios.delete(`${API}/${id}`, auth())));
    const failed = results.filter((r) => r.status === 'rejected');
    if (failed.length) showError(failed[0].reason);
    fetchData();
  };

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  // Active units, plus the one already saved on this product
  const unitList = form.uom && !uoms.includes(form.uom) ? [...uoms, form.uom] : uoms;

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
        <div style={{ display: 'flex', gap: 10 }}>
          {selected.length > 0 && (
            <button className="btn light" onClick={deleteSelected}>Delete ({selected.length})</button>
          )}
          <button className="btn" onClick={() => open('add')}>+ Add Product</button>
        </div>
      </div>

      <div className="card">
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th className="check">
                  <input type="checkbox" aria-label="Select all" checked={allChecked} onChange={toggleAll} />
                </th>
                {['Code', 'Name', 'Category', 'UOM', 'Status', 'Actions'].map((h) => <th key={h}>{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row._id}>
                  <td className="check">
                    <input type="checkbox" aria-label={`Select ${row.name}`} checked={selected.includes(row._id)}
                      onChange={() => toggleOne(row._id)} />
                  </td>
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
            <button onClick={() => open('view', menu.row)}><Icon name="view" />View Details</button>
            <button onClick={() => open('edit', menu.row)}><Icon name="edit" />Edit</button>
            <button className="danger" onClick={() => handleDelete(menu.row)}><Icon name="remove" />Delete</button>
          </div>
        </div>
      )}

      {view && createPortal(
        <div className="pop">
          <div className="detail" role="dialog" aria-modal="true" aria-label="Product Details">
            <h2>Product Details</h2>
            <div className="list">
              {[
                ['Product Code', form.code],
                ['Product Name', form.name],
                ['Category', CATEGORY[form.category]],
                ['Unit', form.uom],
                ['Status', form.status],
                ['Description', form.description],
              ].map(([label, value]) => (
                <div className="row" key={label}>
                  <span>{label}</span>
                  <b>{value || '-'}</b>
                </div>
              ))}
            </div>
            <div className="end">
              <button type="button" onClick={() => setModal(null)}>Close</button>
            </div>
          </div>
        </div>,
        document.body,
      )}

      {modal && !view && createPortal(
        <div className="pop">
          <form onSubmit={handleSubmit}>
            <div className="head">
              <div>
                <h2>{editId ? 'Edit Product' : 'Add Product'}</h2>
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
                {select('uom', 'Unit', unitList.map((u) => [u, u]))}
                {select('status', 'Status', [['Active', 'Active'], ['Inactive', 'Inactive']])}
                <label className="wide">
                  Description
                  <textarea rows={2} placeholder="Enter description" value={form.description} onChange={set('description')} />
                </label>
              </div>
            </div>
            <div className="foot">
              <button type="button" className="btn light" onClick={() => setModal(null)}>Cancel</button>
              <button type="submit" className="btn">{editId ? 'Update Product' : 'Save Product'}</button>
            </div>
          </form>
        </div>,
        document.body,
      )}
    </div>
  );
};

export default ProductMaster;