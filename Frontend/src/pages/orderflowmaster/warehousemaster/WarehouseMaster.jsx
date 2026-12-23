// import { useCallback, useEffect, useState } from 'react';

// const BASE = (import.meta.env.VITE_API_URL || 'http://localhost:5009').replace(/\/(api\/?)?$/, '');
// const API = `${BASE}/api/order-flow/warehouse`;
// const EMPLOYEE_API = `${BASE}/api/employees?limit=1000`;
// const getToken = () => localStorage.getItem('token');

// const EMPTY = { code: '', name: '', type: '', location: '', managerId: '', managerName: '', status: 'Active' };
// const TYPES = ['Raw Material', 'Finished Goods', 'WIP', 'Consumable', 'Subcontract', 'Tool', 'Scrap', 'Quarantine'];
// const BIN = { binId: '', binCode: '', rack: '', row: '', column: '', capacity: '' };
// const BIN_LABELS = ['Bin ID', 'Bin Code', 'Rack', 'Row', 'Column', 'Capacity (Units)'];
// const PAGE_SIZES = [5, 10, 25, 50];
// const fullName = (e) => e.name || e.fullName || `${e.firstName || e.FirstName || ''} ${e.lastName || e.LastName || ''}`.trim();

// async function request(url, options = {}) {
//   const res = await fetch(url, {
//     ...options,
//     headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}` },
//   });
//   const body = await res.json().catch(() => ({}));
//   if (!res.ok) throw new Error(body.message || `Request failed (${res.status})`);
//   return body;
// }

// const CSS = `
// .wh-page { padding: 18px 24px 32px; color: #334155; }
// .wh-page h1 { margin: 0 0 4px; font-size: 24px; font-weight: 700; color: #0b5c60; }
// .wh-sub { margin: 0 0 20px; color: #64748b; font-size: 14px; }
// .wh-card { background: #fff; border-radius: 14px; box-shadow: 0 1px 6px rgba(15,23,42,.08); margin-bottom: 20px; overflow: hidden; }
// .wh-toolbar { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px; padding: 16px; }
// .wh-search { position: relative; width: 100%; max-width: 448px; }
// .wh-search svg { position: absolute; left: 14px; top: 50%; transform: translateY(-50%); color: #94a3b8; }
// .wh-page input, .wh-page select { box-sizing: border-box; width: 100%; height: 42px; padding: 0 14px; border: 1px solid #e2e8f0; border-radius: 9px; background: #fff; font: inherit; font-size: 14px; color: #334155; }
// .wh-page .wh-search input { padding-left: 42px; }
// .wh-page input:focus, .wh-page select:focus { outline: none; border-color: #0b5c60; box-shadow: 0 0 0 3px rgba(11,92,96,.14); }
// .wh-page button { padding: 9px 18px; border: 1px solid #e2e8f0; border-radius: 9px; background: #fff; font: inherit; font-size: 14px; font-weight: 600; color: #334155; cursor: pointer; }
// .wh-page button:disabled { opacity: .35; cursor: default; }
// .wh-page button:focus-visible { outline: 2px solid #14918f; outline-offset: 2px; }
// .wh-page .wh-btn { min-height: 40px; background: #0b5c60; border-color: #0b5c60; color: #fff; }
// .wh-scroll { overflow-x: auto; }
// .wh-page table { width: 100%; border-collapse: collapse; font-size: 14px; }
// .wh-page th { background: #0b5c60; color: #fff; text-align: left; padding: 12px; font-size: 13px; text-transform: uppercase; white-space: nowrap; }
// .wh-page td { padding: 13px 12px; border-bottom: 1px solid #f1f5f9; }
// .wh-page th:last-child, .wh-page td:last-child { text-align: right; }
// .wh-page .wh-check { width: 48px; }
// .wh-page .wh-check input { width: 18px; height: 18px; padding: 0; cursor: pointer; accent-color: #0b5c60; }
// .wh-page tbody tr:hover { background: #f8fcfc; }
// .wh-page td.wh-code { color: #0f172a; font-weight: 600; }
// .wh-page td.wh-empty { text-align: center; color: #64748b; padding: 44px; }
// .wh-badge { display: inline-block; padding: 3px 12px; border-radius: 20px; font-size: 12px; background: #dcfce7; color: #15803d; }
// .wh-badge.off { background: #fee2e2; color: #991b1b; }
// .wh-page button.wh-dots { border: none; background: transparent; font-size: 20px; line-height: 1; padding: 0 10px; color: #475569; }
// .wh-backdrop { position: fixed; inset: 0; z-index: 1500; }
// .wh-menu { position: fixed; z-index: 1501; width: 140px; padding: 6px; background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; box-shadow: 0 8px 24px rgba(15,23,42,.16); }
// .wh-page .wh-menu button { display: block; width: 100%; border: none; text-align: left; padding: 8px 12px; }
// .wh-page button.danger { color: #b91c1c; }
// .wh-footer { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px; padding: 12px; color: #64748b; font-size: 12px; }
// .wh-pager, .wh-pager label { display: flex; align-items: center; gap: 10px; }
// .wh-pager { gap: 16px; }
// .wh-page .wh-pager select { width: 56px; height: 28px; padding: 0 6px; font-size: 12px; }
// .wh-page .wh-pager button { border: none; background: transparent; font-size: 20px; line-height: 1; padding: 2px 10px; }
// .wh-error { margin: 0 0 14px; padding: 10px 14px; border-radius: 9px; background: #fef2f2; color: #991b1b; font-size: 14px; }
// .wh-overlay { position: fixed; inset: 0; z-index: 2000; display: grid; place-items: center; padding: 16px; background: rgba(15,23,42,.55); }
// .wh-modal { box-sizing: border-box; width: 100%; max-width: 720px; max-height: 90vh; overflow-y: auto; padding: 0 24px; border-radius: 14px; background: #fff; }
// .wh-modal h2, .wh-steps { margin: 0 -24px; padding: 18px 24px; color: #fff; background: linear-gradient(120deg, #06393c, #00a9c7 55%, #06393c); }
// .wh-modal h2 { font-size: 20px; }
// .wh-steps { display: flex; justify-content: space-around; margin-bottom: 20px; padding-top: 0; font-size: 14px; }
// .wh-steps b { opacity: .6; font-weight: 500; padding-bottom: 6px; border-bottom: 3px solid transparent; }
// .wh-steps b.on { opacity: 1; font-weight: 700; border-color: #fff; }
// .wh-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px 20px; }
// .wh-grid label { display: grid; gap: 7px; font-size: 13px; font-weight: 600; color: #475569; }
// .wh-view { margin-top: 20px; }
// .wh-view p { margin: 0; }
// .wh-view small { display: block; color: #64748b; }
// .wh-bin { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin: 0 0 14px; padding: 14px; border: 1px solid #e2e8f0; border-radius: 10px; }
// .wh-bin legend { padding: 0 6px; font-size: 13px; font-weight: 700; color: #475569; }
// .wh-modal-actions { position: sticky; bottom: 0; display: flex; justify-content: flex-end; gap: 10px; margin: 22px -24px 0; padding: 14px 24px; border-top: 1px solid #e2e8f0; background: #fff; }
// @media (max-width: 700px) {
//   .wh-page { padding: 18px 12px; }
//   .wh-grid, .wh-bin { grid-template-columns: 1fr; }
// }
// `;

// export default function WarehouseMaster() {
//   const [search, setSearch] = useState('');
//   const [query, setQuery] = useState({ search: '', page: 1, limit: 5 });
//   const [result, setResult] = useState({ data: [], total: 0, totalPages: 1 });
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState('');
//   const [form, setForm] = useState(null);
//   const [formError, setFormError] = useState('');
//   const [saving, setSaving] = useState(false);
//   const [step, setStep] = useState(1);
//   const [employees, setEmployees] = useState([]);
//   const [menu, setMenu] = useState(null);
//   const [view, setView] = useState(null);
//   const [selected, setSelected] = useState([]);

//   // clear ticked rows whenever the list changes
//   useEffect(() => {
//     setSelected([]);
//   }, [result]);

//   useEffect(() => {
//     request(EMPLOYEE_API)
//       .then((r) => setEmployees(Array.isArray(r) ? r : r.data || []))
//       .catch((e) => setError(`Manager list: ${e.message}`));
//   }, []);

//   useEffect(() => {
//     const t = setTimeout(() => {
//       setQuery((q) => (q.search === search.trim() ? q : { ...q, search: search.trim(), page: 1 }));
//     }, 400);
//     return () => clearTimeout(t);
//   }, [search]);

//   const load = useCallback(async (signal) => {
//     setLoading(true);
//     setError('');
//     try {
//       const params = new URLSearchParams(query);
//       const res = await request(`${API}?${params}`, { signal });
//       const data = { data: res.data, ...res.pagination };
//       if (query.page > data.totalPages) setQuery((q) => ({ ...q, page: data.totalPages }));
//       else setResult(data);
//     } catch (e) {
//       if (e.name !== 'AbortError') setError(e.message);
//     }
//     if (!signal?.aborted) setLoading(false);
//   }, [query]);

//   useEffect(() => {
//     const controller = new AbortController();
//     load(controller.signal);
//     return () => controller.abort();
//   }, [load]);

//   const openForm = (row) => {
//     setFormError('');
//     setStep(1);
//     setForm({ ...EMPTY, ...row, bins: row?.bins?.length ? row.bins : [{ ...BIN }] });
//   };

//   const save = async (e) => {
//     e.preventDefault();
//     if (step === 1) return setStep(2);
//     setSaving(true);
//     setFormError('');
//     try {
//       await request(form._id ? `${API}/${form._id}` : API, {
//         method: form._id ? 'PUT' : 'POST',
//         body: JSON.stringify({ ...form, bins: form.bins.filter((b) => b.binId || b.binCode) }),
//       });
//       setForm(null);
//       await load();
//     } catch (err) {
//       setFormError(err.message);
//     }
//     setSaving(false);
//   };

//   const remove = async (row) => {
//     if (!window.confirm(`Delete ${row.name}?`)) return;
//     try {
//       await request(`${API}/${row._id}`, { method: 'DELETE' });
//       await load();
//     } catch (e) {
//       setError(e.message);
//     }
//   };

//   const field = (name, label, props = {}) => (
//     <label>
//       {label}
//       <input value={form[name]} onChange={(e) => setForm({ ...form, [name]: e.target.value })} {...props} />
//     </label>
//   );

//   const select = (name, label, options) => (
//     <label>
//       {label}
//       <select required value={form[name]} onChange={(e) => setForm({ ...form, [name]: e.target.value })}>
//         <option value="" disabled>Select</option>
//         {options.map((o) => <option key={o}>{o}</option>)}
//       </select>
//     </label>
//   );

//   const setBin = (i, key, value) =>
//     setForm({ ...form, bins: form.bins.map((b, n) => (n === i ? { ...b, [key]: value } : b)) });

//   const goTo = (page) => setQuery((q) => ({ ...q, page }));
//   const from = result.total ? (query.page - 1) * query.limit + 1 : 0;
//   const to = Math.min(query.page * query.limit, result.total);
//   const allSelected = result.data.length > 0 && selected.length === result.data.length;

//   return (
//     <div className="wh-page">
//       <style>{CSS}</style>
//       <h1>Warehouse / Location</h1>
//       <p className="wh-sub">Manage stores, warehouses and job-work locations where stock is kept</p>

//       <div className="wh-card wh-toolbar">
//         <div className="wh-search">
//           <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
//             <circle cx="11" cy="11" r="7" />
//             <path d="M21 21l-4.3-4.3" />
//           </svg>
//           <input
//             type="search"
//             value={search}
//             onChange={(e) => setSearch(e.target.value)}
//             placeholder="Search by code, name, type, location, manager..."
//             aria-label="Search locations"
//           />
//         </div>
//         <button className="wh-btn" onClick={() => openForm()}>+ Add Location</button>
//       </div>

//       {error && <p className="wh-error" role="alert">{error}</p>}

//       <div className="wh-card">
//         <div className="wh-scroll">
//           <table>
//             <thead>
//               <tr>
//                 <th className="wh-check">
//                   <input
//                     type="checkbox"
//                     aria-label="Select all"
//                     checked={allSelected}
//                     onChange={(e) => setSelected(e.target.checked ? result.data.map((r) => r._id) : [])}
//                   />
//                 </th>
//                 {['Code', 'Name', 'Type', 'Location', 'Manager', 'Status', 'Actions'].map((h) => <th key={h}>{h}</th>)}
//               </tr>
//             </thead>
//             <tbody>
//               {loading || !result.data.length ? (
//                 <tr><td colSpan="8" className="wh-empty">{loading ? 'Loading...' : 'No locations found'}</td></tr>
//               ) : (
//                 result.data.map((r) => (
//                   <tr key={r._id}>
//                     <td className="wh-check">
//                       <input
//                         type="checkbox"
//                         aria-label={`Select ${r.name}`}
//                         checked={selected.includes(r._id)}
//                         onChange={(e) =>
//                           setSelected(e.target.checked ? [...selected, r._id] : selected.filter((id) => id !== r._id))
//                         }
//                       />
//                     </td>
//                     <td className="wh-code">{r.code}</td>
//                     <td>{r.name}</td>
//                     <td>{r.type}</td>
//                     <td>{r.location}</td>
//                     <td>{r.managerName || '-'}</td>
//                     <td><span className={`wh-badge ${r.status === 'Active' ? '' : 'off'}`}>{r.status}</span></td>
//                     <td>
//                       <button
//                         className="wh-dots"
//                         aria-label={`Actions for ${r.name}`}
//                         onClick={(e) => {
//                           const box = e.currentTarget.getBoundingClientRect();
//                           setMenu({ row: r, top: box.bottom + 4, left: box.right - 140 });
//                         }}
//                       >
//                         ⋮
//                       </button>
//                     </td>
//                   </tr>
//                 ))
//               )}
//             </tbody>
//           </table>
//         </div>
//         <div className="wh-footer">
//           <span>Total: {result.total} record(s)</span>
//           <div className="wh-pager">
//             <label>
//               Rows per page:
//               <select
//                 value={query.limit}
//                 onChange={(e) => setQuery((q) => ({ ...q, page: 1, limit: Number(e.target.value) }))}
//               >
//                 {PAGE_SIZES.map((n) => <option key={n} value={n}>{n}</option>)}
//               </select>
//             </label>
//             <span>{from}–{to} of {result.total}</span>
//             <button aria-label="Previous page" disabled={loading || query.page <= 1} onClick={() => goTo(query.page - 1)}>‹</button>
//             <button aria-label="Next page" disabled={loading || query.page >= result.totalPages} onClick={() => goTo(query.page + 1)}>›</button>
//           </div>
//         </div>
//       </div>

//       {menu && (
//         <>
//           <div className="wh-backdrop" onClick={() => setMenu(null)} onWheel={() => setMenu(null)} />
//           <div className="wh-menu" style={{ top: menu.top, left: menu.left }}>
//             <button onClick={() => { setView(menu.row); setMenu(null); }}>View</button>
//             <button onClick={() => { openForm(menu.row); setMenu(null); }}>Edit</button>
//             <button className="danger" onClick={() => { remove(menu.row); setMenu(null); }}>Delete</button>
//           </div>
//         </>
//       )}

//       {view && (
//         <div className="wh-overlay">
//           <div className="wh-modal">
//             <h2>Warehouse Details</h2>
//             <div className="wh-grid wh-view">
//               {[['Code', view.code], ['Name', view.name], ['Type', view.type], ['Location', view.location],
//                 ['Manager', view.managerName], ['Status', view.status], ['Bins', view.bins?.length || 0]].map(([k, v]) => (
//                 <p key={k}><small>{k}</small>{v || v === 0 ? v : '-'}</p>
//               ))}
//             </div>
//             <div className="wh-modal-actions">
//               <button onClick={() => setView(null)}>Close</button>
//             </div>
//           </div>
//         </div>
//       )}

//       {form && (
//         <div className="wh-overlay">
//           <form className="wh-modal" onSubmit={save}>
//             <h2>{form._id ? 'Edit' : 'Add'} Warehouse</h2>
//             <p className="wh-steps">
//               <b className={step === 1 ? 'on' : ''}>1. Warehouse Details</b>
//               <b className={step === 2 ? 'on' : ''}>2. Bins Configuration</b>
//             </p>
//             {formError && <p className="wh-error" role="alert">{formError}</p>}
//             {step === 1 ? (
//               <div className="wh-grid">
//                 {field('code', 'Warehouse ID *', { required: true, autoFocus: true })}
//                 {field('name', 'Warehouse name *', { required: true })}
//                 {select('type', 'Warehouse type *', TYPES)}
//                 {field('location', 'Location *', { required: true })}
//                 <label>
//                   Manager *
//                   <select
//                     required
//                     value={form.managerId}
//                     onChange={(e) => {
//                       const emp = employees.find((x) => x._id === e.target.value);
//                       setForm({ ...form, managerId: e.target.value, managerName: emp ? fullName(emp) : '' });
//                     }}
//                   >
//                     <option value="" disabled>Select manager</option>
//                     {employees.map((e) => <option key={e._id} value={e._id}>{fullName(e)}</option>)}
//                   </select>
//                 </label>
//                 {select('status', 'Status', ['Active', 'Inactive'])}
//               </div>
//             ) : (
//               <>
//                 {form.bins.map((bin, i) => (
//                   <fieldset key={i} className="wh-bin">
//                     <legend>Bin #{i + 1}</legend>
//                     {Object.keys(BIN).map((key, n) => (
//                       <input
//                         key={key}
//                         type={key === 'capacity' ? 'number' : 'text'}
//                         min="0"
//                         placeholder={BIN_LABELS[n]}
//                         aria-label={BIN_LABELS[n]}
//                         value={bin[key] ?? ''}
//                         onChange={(e) => setBin(i, key, e.target.value)}
//                       />
//                     ))}
//                     {form.bins.length > 1 && (
//                       <button type="button" className="danger" onClick={() => setForm({ ...form, bins: form.bins.filter((_, n) => n !== i) })}>Remove</button>
//                     )}
//                   </fieldset>
//                 ))}
//                 <button type="button" onClick={() => setForm({ ...form, bins: [...form.bins, { ...BIN }] })}>+ Add Another Bin</button>
//               </>
//             )}
//             <div className="wh-modal-actions">
//               <button type="button" onClick={() => setForm(null)}>Cancel</button>
//               {step === 2 && <button type="button" onClick={() => setStep(1)}>Back</button>}
//               <button className="wh-btn" disabled={saving}>{step === 1 ? 'Next' : saving ? 'Saving...' : form._id ? 'Save' : 'Create Warehouse'}</button>
//             </div>
//           </form>
//         </div>
//       )}
//     </div>
//   );
// }


import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import BASE_URL from '../../../config/Config';

const BASE = BASE_URL.replace(/\/(api\/?)?$/, '');
const API = `${BASE}/api/order-flow/warehouse`;
const EMPLOYEE_API = `${BASE}/api/employees?limit=1000`;
const getToken = () => localStorage.getItem('token');

const EMPTY = { code: '', name: '', type: '', location: '', managerId: '', managerName: '', status: 'Active' };
const TYPES = ['Raw Material', 'Finished Goods', 'WIP', 'Consumable', 'Subcontract', 'Tool', 'Scrap', 'Quarantine'];
const BIN = { binId: '', binCode: '', rack: '', row: '', column: '', capacity: '' };
const BIN_LABELS = ['Bin ID', 'Bin Code', 'Rack', 'Row', 'Column', 'Capacity (Units)'];
const PAGE_SIZES = [5, 10, 25, 50];
const fullName = (e) => e.name || e.fullName || `${e.firstName || e.FirstName || ''} ${e.lastName || e.LastName || ''}`.trim();

async function request(url, options = {}) {
  const res = await fetch(url, {
    ...options,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}` },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.message || `Request failed (${res.status})`);
  return body;
}

const CSS = `
.wh-page { padding: 24px; color: #151c26; font-family: Roboto, Helvetica, Arial, sans-serif; }
.wh-page.wh-portal { padding: 0; }
.wh-page h1 { margin: 0 0 4px; font-size: 24px; font-weight: 700; color: #151c26; }
.wh-sub { margin: 0 0 24px; color: #4b5563; font-size: 14px; }
.wh-card { background: #fff; border: 1px solid #e5e7eb; border-radius: 12px; box-shadow: 0 1px 4px rgba(15,23,42,.06); margin-bottom: 24px; overflow: hidden; }
.wh-toolbar { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px; padding: 16px; }
.wh-search { position: relative; width: 100%; max-width: 570px; }
.wh-search svg { position: absolute; left: 16px; top: 50%; transform: translateY(-50%); color: #94a3b8; }
.wh-page input, .wh-page select { box-sizing: border-box; width: 100%; height: 45px; padding: 0 14px; border: 1px solid #d1d5db; border-radius: 8px; background: #fff; font: inherit; font-size: 14px; color: #151c26; }
.wh-page .wh-search input { padding-left: 46px; }
.wh-page input:focus, .wh-page select:focus { outline: none; border-color: #0a5c60; box-shadow: 0 0 0 3px rgba(10,92,96,.14); }
.wh-page button { padding: 9px 18px; border: 1px solid #d1d5db; border-radius: 8px; background: #fff; font: inherit; font-size: 14px; font-weight: 600; color: #374151; cursor: pointer; }
.wh-page button:disabled { opacity: .35; cursor: default; }
.wh-page .wh-btn { min-height: 45px; padding: 0 24px; background: #063c3f; border-color: #063c3f; color: #fff; }
.wh-page .wh-btn:hover { background: #0a5c60; }
.wh-scroll { overflow-x: auto; }
.wh-page table { width: 100%; border-collapse: collapse; font-size: 14px; }
.wh-page th { background: #063c3f; color: #fff; text-align: left; vertical-align: middle; padding: 20px 12px; white-space: nowrap; }
.wh-page td { padding: 20px 12px; vertical-align: middle; border-bottom: 1px solid #e5e7eb; }
.wh-page th:last-child, .wh-page td:last-child { text-align: right; padding-right: 24px; }
.wh-page th.wh-check, .wh-page td.wh-check { width: 56px; padding-left: 24px; text-align: left; }
.wh-page .wh-check input { display: block; width: 18px; height: 18px; margin: 0; padding: 0; cursor: pointer; accent-color: #0a5c60; }
.wh-page tbody tr:hover { background: #f9fafb; }
.wh-page td.wh-code { font-weight: 700; }
.wh-page td.wh-empty { text-align: center; color: #64748b; padding: 44px; }
.wh-badge { display: inline-block; padding: 4px 12px; border-radius: 20px; font-size: 12px; background: #dcfce7; color: #15803d; }
.wh-badge.off { background: #fee2e2; color: #991b1b; }
.wh-page button.wh-dots { border: none; background: transparent; font-size: 20px; line-height: 1; padding: 0 10px; }
.wh-backdrop { position: fixed; inset: 0; z-index: 1500; }
.wh-menu { position: fixed; z-index: 1501; width: 140px; padding: 6px; background: #fff; border: 1px solid #e5e7eb; border-radius: 10px; box-shadow: 0 8px 24px rgba(15,23,42,.16); }
.wh-page .wh-menu button { display: block; width: 100%; border: none; text-align: left; padding: 8px 12px; }
.wh-page button.danger { color: #b91c1c; }
.wh-footer { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px; padding: 12px 24px; color: #64748b; font-size: 12px; }
.wh-pager, .wh-pager label { display: flex; align-items: center; gap: 10px; }
.wh-page .wh-pager select { width: 56px; height: 28px; padding: 0 6px; font-size: 12px; }
.wh-page .wh-pager button { border: none; background: transparent; font-size: 20px; line-height: 1; padding: 2px 10px; }
.wh-error { margin: 0 0 14px; padding: 10px 14px; border-radius: 8px; background: #fef2f2; color: #991b1b; font-size: 14px; }
.wh-overlay { position: fixed; inset: 0; z-index: 9999; display: flex; align-items: center; justify-content: center; padding: 88px 16px 16px; background: rgba(0,0,0,.5); }
.wh-modal { box-sizing: border-box; width: 100%; max-width: 720px; max-height: 100%; overflow-y: auto; padding: 0 24px; border-radius: 16px; background: #fff; }
.wh-page .wh-modal h2 { margin: 0 -24px 20px; padding: 18px 24px; border-bottom: 1px solid #e5e7eb; font-size: 20px; }
.wh-steps { display: flex; justify-content: space-around; margin: 0 0 20px; font-size: 14px; color: #063c3f; }
.wh-steps b { opacity: .55; font-weight: 500; padding-bottom: 6px; border-bottom: 3px solid transparent; }
.wh-steps b.on { opacity: 1; font-weight: 700; border-color: #063c3f; }
.wh-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px 20px; }
.wh-grid label { display: grid; gap: 7px; font-size: 14px; font-weight: 500; color: #374151; }
.wh-view p { margin: 0; }
.wh-view small { display: block; color: #64748b; }
.wh-bin { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin: 0 0 14px; padding: 14px; border: 1px solid #e5e7eb; border-radius: 10px; }
.wh-bin legend { padding: 0 6px; font-size: 13px; font-weight: 700; color: #475569; }
.wh-modal-actions { position: sticky; bottom: 0; display: flex; justify-content: flex-end; gap: 10px; margin: 22px -24px 0; padding: 14px 24px; border-top: 1px solid #e5e7eb; background: #fff; }
@media (max-width: 700px) {
  .wh-page { padding: 18px 12px; }
  .wh-grid, .wh-bin { grid-template-columns: 1fr; }
}
`;

// Popup body mein render hota hai taaki navbar ke peeche na chhupe
const Popup = ({ children }) =>
  createPortal(
    <div className="wh-page wh-portal">
      <div className="wh-overlay">{children}</div>
    </div>,
    document.body
  );

export default function WarehouseMaster() {
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState({ search: '', page: 1, limit: 5 });
  const [result, setResult] = useState({ data: [], total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState(null);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [step, setStep] = useState(1);
  const [employees, setEmployees] = useState([]);
  const [menu, setMenu] = useState(null);
  const [view, setView] = useState(null);
  const [selected, setSelected] = useState([]);

  // List badalne par tick hataye
  useEffect(() => {
    setSelected([]);
  }, [result]);

  useEffect(() => {
    request(EMPLOYEE_API)
      .then((r) => setEmployees(Array.isArray(r) ? r : r.data || []))
      .catch((e) => setError(`Manager list: ${e.message}`));
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      setQuery((q) => (q.search === search.trim() ? q : { ...q, search: search.trim(), page: 1 }));
    }, 400);
    return () => clearTimeout(t);
  }, [search]);

  const load = useCallback(async (signal) => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams(query);
      const res = await request(`${API}?${params}`, { signal });
      const list = res.data || [];
      const total = res.pagination?.total ?? list.length;
      const totalPages = Math.max(1, res.pagination?.totalPages ?? Math.ceil(total / query.limit));
      if (query.page > totalPages) setQuery((q) => ({ ...q, page: totalPages }));
      else setResult({ data: list, total, totalPages });
    } catch (e) {
      if (e.name !== 'AbortError') setError(e.message);
    }
    if (!signal?.aborted) setLoading(false);
  }, [query]);

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load]);

  const openForm = (row) => {
    setFormError('');
    setStep(1);
    setForm({ ...EMPTY, ...row, bins: row?.bins?.length ? row.bins : [{ ...BIN }] });
  };

  const save = async (e) => {
    e.preventDefault();
    if (step === 1) return setStep(2);
    setSaving(true);
    setFormError('');
    try {
      await request(form._id ? `${API}/${form._id}` : API, {
        method: form._id ? 'PUT' : 'POST',
        body: JSON.stringify({ ...form, bins: form.bins.filter((b) => b.binId || b.binCode) }),
      });
      setForm(null);
      await load();
    } catch (err) {
      setFormError(err.message);
    }
    setSaving(false);
  };

  const remove = async (row) => {
    if (!window.confirm(`Delete ${row.name}?`)) return;
    try {
      await request(`${API}/${row._id}`, { method: 'DELETE' });
      await load();
    } catch (e) {
      setError(e.message);
    }
  };

  const field = (name, label, props = {}) => (
    <label>
      {label}
      <input value={form[name]} onChange={(e) => setForm({ ...form, [name]: e.target.value })} {...props} />
    </label>
  );

  const select = (name, label, options) => (
    <label>
      {label}
      <select required value={form[name]} onChange={(e) => setForm({ ...form, [name]: e.target.value })}>
        <option value="" disabled>Select</option>
        {options.map((o) => <option key={o}>{o}</option>)}
      </select>
    </label>
  );

  const setBin = (i, key, value) =>
    setForm({ ...form, bins: form.bins.map((b, n) => (n === i ? { ...b, [key]: value } : b)) });

  const goTo = (page) => setQuery((q) => ({ ...q, page }));
  const from = result.total ? (query.page - 1) * query.limit + 1 : 0;
  const to = Math.min(query.page * query.limit, result.total);
  const allSelected = result.data.length > 0 && selected.length === result.data.length;

  return (
    <div className="wh-page">
      <style>{CSS}</style>
      <h1>Warehouse / Location</h1>
      <p className="wh-sub">Manage stores, warehouses and job-work locations where stock is kept</p>

      <div className="wh-card wh-toolbar">
        <div className="wh-search">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="7" />
            <path d="M21 21l-4.3-4.3" />
          </svg>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by code, name, type, location, manager..."
            aria-label="Search locations"
          />
        </div>
        <button className="wh-btn" onClick={() => openForm()}>+ Add Location</button>
      </div>

      {error && <p className="wh-error" role="alert">{error}</p>}

      <div className="wh-card">
        <div className="wh-scroll">
          <table>
            <thead>
              <tr>
                <th className="wh-check">
                  <input
                    type="checkbox"
                    aria-label="Select all"
                    checked={allSelected}
                    ref={(el) => { if (el) el.indeterminate = selected.length > 0 && !allSelected; }}
                    onChange={(e) => setSelected(e.target.checked ? result.data.map((r) => r._id) : [])}
                  />
                </th>
                {['Code', 'Name', 'Type', 'Location', 'Manager', 'Status', 'Actions'].map((h) => <th key={h}>{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {loading || !result.data.length ? (
                <tr><td colSpan="8" className="wh-empty">{loading ? 'Loading...' : 'No locations found'}</td></tr>
              ) : (
                result.data.map((r) => (
                  <tr key={r._id}>
                    <td className="wh-check">
                      <input
                        type="checkbox"
                        aria-label={`Select ${r.name}`}
                        checked={selected.includes(r._id)}
                        onChange={(e) =>
                          setSelected(e.target.checked ? [...selected, r._id] : selected.filter((id) => id !== r._id))
                        }
                      />
                    </td>
                    <td className="wh-code">{r.code}</td>
                    <td>{r.name}</td>
                    <td>{r.type}</td>
                    <td>{r.location}</td>
                    <td>{r.managerName || '-'}</td>
                    <td><span className={`wh-badge ${r.status === 'Active' ? '' : 'off'}`}>{r.status}</span></td>
                    <td>
                      <button
                        className="wh-dots"
                        aria-label={`Actions for ${r.name}`}
                        onClick={(e) => {
                          const box = e.currentTarget.getBoundingClientRect();
                          setMenu({ row: r, top: box.bottom + 4, left: box.right - 140 });
                        }}
                      >
                        ⋮
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="wh-footer">
          <span>
            Total: {result.total} record(s)
            {selected.length > 0 && ` | ${selected.length} selected`}
          </span>
          <div className="wh-pager">
            <label>
              Rows per page:
              <select
                value={query.limit}
                onChange={(e) => setQuery((q) => ({ ...q, page: 1, limit: Number(e.target.value) }))}
              >
                {PAGE_SIZES.map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </label>
            <span>{from}–{to} of {result.total}</span>
            <button aria-label="Previous page" disabled={loading || query.page <= 1} onClick={() => goTo(query.page - 1)}>‹</button>
            <button aria-label="Next page" disabled={loading || query.page >= result.totalPages} onClick={() => goTo(query.page + 1)}>›</button>
          </div>
        </div>
      </div>

      {menu && (
        <>
          <div className="wh-backdrop" onClick={() => setMenu(null)} onWheel={() => setMenu(null)} />
          <div className="wh-menu" style={{ top: menu.top, left: menu.left }}>
            <button onClick={() => { setView(menu.row); setMenu(null); }}>View</button>
            <button onClick={() => { openForm(menu.row); setMenu(null); }}>Edit</button>
            <button className="danger" onClick={() => { remove(menu.row); setMenu(null); }}>Delete</button>
          </div>
        </>
      )}

      {view && (
        <Popup>
          <div className="wh-modal">
            <h2>Warehouse Details</h2>
            <div className="wh-grid wh-view">
              {[['Code', view.code], ['Name', view.name], ['Type', view.type], ['Location', view.location],
                ['Manager', view.managerName], ['Status', view.status], ['Bins', view.bins?.length || 0]].map(([k, v]) => (
                <p key={k}><small>{k}</small>{v || v === 0 ? v : '-'}</p>
              ))}
            </div>
            <div className="wh-modal-actions">
              <button onClick={() => setView(null)}>Close</button>
            </div>
          </div>
        </Popup>
      )}

      {form && (
        <Popup>
          <form className="wh-modal" onSubmit={save}>
            <h2>{form._id ? 'Edit' : 'Add'} Warehouse</h2>
            <p className="wh-steps">
              <b className={step === 1 ? 'on' : ''}>1. Warehouse Details</b>
              <b className={step === 2 ? 'on' : ''}>2. Bins Configuration</b>
            </p>
            {formError && <p className="wh-error" role="alert">{formError}</p>}
            {step === 1 ? (
              <div className="wh-grid">
                {field('code', 'Warehouse ID *', { required: true, autoFocus: true })}
                {field('name', 'Warehouse name *', { required: true })}
                {select('type', 'Warehouse type *', TYPES)}
                {field('location', 'Location *', { required: true })}
                <label>
                  Manager *
                  <select
                    required
                    value={form.managerId}
                    onChange={(e) => {
                      const emp = employees.find((x) => x._id === e.target.value);
                      setForm({ ...form, managerId: e.target.value, managerName: emp ? fullName(emp) : '' });
                    }}
                  >
                    <option value="" disabled>Select manager</option>
                    {employees.map((e) => <option key={e._id} value={e._id}>{fullName(e)}</option>)}
                  </select>
                </label>
                {select('status', 'Status', ['Active', 'Inactive'])}
              </div>
            ) : (
              <>
                {form.bins.map((bin, i) => (
                  <fieldset key={i} className="wh-bin">
                    <legend>Bin #{i + 1}</legend>
                    {Object.keys(BIN).map((key, n) => (
                      <input
                        key={key}
                        type={key === 'capacity' ? 'number' : 'text'}
                        min="0"
                        placeholder={BIN_LABELS[n]}
                        aria-label={BIN_LABELS[n]}
                        value={bin[key] ?? ''}
                        onChange={(e) => setBin(i, key, e.target.value)}
                      />
                    ))}
                    {form.bins.length > 1 && (
                      <button type="button" className="danger" onClick={() => setForm({ ...form, bins: form.bins.filter((_, n) => n !== i) })}>Remove</button>
                    )}
                  </fieldset>
                ))}
                <button type="button" onClick={() => setForm({ ...form, bins: [...form.bins, { ...BIN }] })}>+ Add Another Bin</button>
              </>
            )}
            <div className="wh-modal-actions">
              <button type="button" onClick={() => setForm(null)}>Cancel</button>
              {step === 2 && <button type="button" onClick={() => setStep(1)}>Back</button>}
              <button className="wh-btn" disabled={saving}>{step === 1 ? 'Next' : saving ? 'Saving...' : form._id ? 'Save' : 'Create Warehouse'}</button>
            </div>
          </form>
        </Popup>
      )}
    </div>
  );
}