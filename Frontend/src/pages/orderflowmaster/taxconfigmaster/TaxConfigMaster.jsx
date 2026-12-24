import React, { useState } from 'react';
import BASE_URL from '../../../config/Config';
import MasterPage from './MasterPage';
import InvoiceSeriesMaster from './InvoiceSeriesMaster';

const fields = [
  { key: 'taxName', label: 'Tax Name', placeholder: 'e.g., GST 18%' },
  { key: 'rate', label: 'Rate (%)', type: 'number', placeholder: 'e.g., 18' }
];
const validate = ({ taxName, rate }) => ({
  ...((taxName.length < 2 || taxName.length > 50) && { taxName: 'Enter 2 to 50 characters' }),
  ...((rate === '' || !(Number(rate) >= 0 && Number(rate) <= 100)) && { rate: 'Rate must be between 0 and 100' })
});

function TaxRates() {
  return <MasterPage title="Tax Configuration" subtitle="Manage GST tax rates" name="Tax"
    url={`${BASE_URL}/api/order-flow/tax-config`} fields={fields} validate={validate} searchHint="Search by tax name..." />;
}

const TABS = [
  ['Tax Configuration', TaxRates],
  ['Invoice Series', InvoiceSeriesMaster]
];

export default function TaxConfigMaster() {
  const [active, setActive] = useState(0);
  const Page = TABS[active][1];
  return (
    <div className="bg-[#F8FFFC] min-h-screen">
      <div role="tablist" className="flex gap-2 px-6 pt-4 border-b border-gray-200 overflow-x-auto">
        {TABS.map(([label], i) => (
          <button key={label} type="button" role="tab" aria-selected={active === i} onClick={() => setActive(i)}
            className={`px-5 py-3 text-sm font-semibold whitespace-nowrap border-b-4 ${active === i ? 'border-[#063C3F] text-[#063C3F]' : 'border-transparent text-gray-500 hover:text-[#063C3F]'}`}>
            {label}
          </button>
        ))}
      </div>
      <Page />
    </div>
  );
}






// import { useCallback, useEffect, useState } from 'react';
// import { createPortal } from 'react-dom';
// import axios from 'axios';
// import BASE_URL from '../../../config/Config';

// const API = `${BASE_URL}/api/order-flow/tax-config`;

// const EMPTY = { taxName: '', rate: '', invoiceSeries: '', status: 'Active' };
// const PAGE_SIZES = [5, 10, 25, 50];

// // axios call, token ke saath
// async function request(url, { method = 'GET', body, signal } = {}) {
//   const token = localStorage.getItem('token');
//   try {
//     const response = await axios({
//       url,
//       method,
//       data: body,
//       signal,
//       headers: { Authorization: `Bearer ${token}` },
//     });
//     return response.data;
//   } catch (err) {
//     if (axios.isCancel(err)) throw err;
//     throw new Error(err.response?.data?.message || err.message);
//   }
// }

// const CSS = `
// .tc-page { padding: 24px; color: #151c26; font-family: Roboto, Helvetica, Arial, sans-serif; }
// .tc-page.tc-portal { padding: 0; }
// .tc-page h1 { margin: 0 0 4px; font-size: 24px; font-weight: 700; color: #151c26; }
// .tc-sub { margin: 0 0 24px; color: #4b5563; font-size: 14px; }
// .tc-card { background: #fff; border: 1px solid #e5e7eb; border-radius: 12px; box-shadow: 0 1px 4px rgba(15,23,42,.06); margin-bottom: 24px; overflow: hidden; }
// .tc-toolbar { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px; padding: 16px; }
// .tc-search { position: relative; width: 100%; max-width: 570px; }
// .tc-search svg { position: absolute; left: 16px; top: 50%; transform: translateY(-50%); color: #94a3b8; }
// .tc-page input, .tc-page select { box-sizing: border-box; width: 100%; height: 45px; padding: 0 14px; border: 1px solid #d1d5db; border-radius: 8px; background: #fff; font: inherit; font-size: 14px; color: #151c26; }
// .tc-page .tc-search input { padding-left: 46px; }
// .tc-page input:focus, .tc-page select:focus { outline: none; border-color: #0a5c60; box-shadow: 0 0 0 3px rgba(10,92,96,.14); }
// .tc-page button { padding: 9px 18px; border: 1px solid #d1d5db; border-radius: 8px; background: #fff; font: inherit; font-size: 14px; font-weight: 600; color: #374151; cursor: pointer; }
// .tc-page button:disabled { opacity: .35; cursor: default; }
// .tc-page .tc-btn { min-height: 45px; padding: 0 24px; background: #063c3f; border-color: #063c3f; color: #fff; }
// .tc-page .tc-btn:hover { background: #0a5c60; }
// .tc-scroll { overflow-x: auto; }
// .tc-page table { width: 100%; border-collapse: collapse; font-size: 14px; }
// .tc-page th { background: #063c3f; color: #fff; text-align: left; vertical-align: middle; padding: 20px 12px; white-space: nowrap; }
// .tc-page td { padding: 20px 12px; vertical-align: middle; border-bottom: 1px solid #e5e7eb; }
// .tc-page th:last-child, .tc-page td:last-child { text-align: right; padding-right: 24px; }
// .tc-page th.tc-check, .tc-page td.tc-check { width: 56px; padding-left: 24px; text-align: left; }
// .tc-page .tc-check input { display: block; width: 18px; height: 18px; margin: 0; padding: 0; cursor: pointer; accent-color: #0a5c60; }
// .tc-page tbody tr:hover { background: #f9fafb; }
// .tc-page td.tc-code { font-weight: 700; }
// .tc-page td.tc-empty { text-align: center; color: #64748b; padding: 44px; }
// .tc-badge { display: inline-block; padding: 4px 12px; border-radius: 20px; font-size: 12px; background: #dcfce7; color: #15803d; }
// .tc-badge.off { background: #fee2e2; color: #991b1b; }
// .tc-page button.tc-dots { border: none; background: transparent; font-size: 20px; line-height: 1; padding: 0 10px; }
// .tc-backdrop { position: fixed; inset: 0; z-index: 1500; }
// .tc-menu { position: fixed; z-index: 1501; width: 140px; padding: 6px; background: #fff; border: 1px solid #e5e7eb; border-radius: 10px; box-shadow: 0 8px 24px rgba(15,23,42,.16); }
// .tc-page .tc-menu button { display: block; width: 100%; border: none; text-align: left; padding: 8px 12px; }
// .tc-page button.danger { color: #b91c1c; }
// .tc-footer { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px; padding: 12px 24px; color: #64748b; font-size: 12px; }
// .tc-pager, .tc-pager label { display: flex; align-items: center; gap: 10px; }
// .tc-page .tc-pager select { width: 56px; height: 28px; padding: 0 6px; font-size: 12px; }
// .tc-page .tc-pager button { border: none; background: transparent; font-size: 20px; line-height: 1; padding: 2px 10px; }
// .tc-error { margin: 0 0 14px; padding: 10px 14px; border-radius: 8px; background: #fef2f2; color: #991b1b; font-size: 14px; }
// .tc-overlay { position: fixed; inset: 0; z-index: 9999; display: flex; align-items: center; justify-content: center; padding: 88px 16px 16px; background: rgba(0,0,0,.5); }
// .tc-modal { box-sizing: border-box; width: 100%; max-width: 720px; max-height: 100%; overflow-y: auto; padding: 0 24px; border-radius: 16px; background: #fff; }
// .tc-page .tc-modal h2 { margin: 0 -24px 20px; padding: 18px 24px; border-bottom: 1px solid #e5e7eb; font-size: 20px; }
// .tc-grid { margin-top: 4px; display: grid; grid-template-columns: 1fr 1fr; gap: 16px 20px; }
// .tc-grid label { display: grid; gap: 7px; font-size: 14px; font-weight: 500; color: #374151; }
// .tc-view p { margin: 0; }
// .tc-view small { display: block; color: #64748b; }
// .tc-modal-actions { position: sticky; bottom: 0; display: flex; justify-content: flex-end; gap: 10px; margin: 22px -24px 0; padding: 14px 24px; border-top: 1px solid #e5e7eb; background: #fff; }
// @media (max-width: 700px) {
//   .tc-page { padding: 18px 12px; }
// }
// `;

// // Popup body mein render hota hai taaki navbar ke peeche na chhupe
// const Popup = ({ children }) =>
//   createPortal(
//     <div className="tc-page tc-portal">
//       <div className="tc-overlay">{children}</div>
//     </div>,
//     document.body
//   );

// export default function TaxConfigMaster() {
//   const [search, setSearch] = useState('');
//   const [query, setQuery] = useState({ search: '', page: 1, limit: 5 });
//   const [result, setResult] = useState({ data: [], total: 0, totalPages: 1 });
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState('');
//   const [form, setForm] = useState(null);
//   const [formError, setFormError] = useState('');
//   const [saving, setSaving] = useState(false);
//   const [menu, setMenu] = useState(null);
//   const [view, setView] = useState(null);
//   const [selected, setSelected] = useState([]);

//   // List badalne par tick hataye
//   useEffect(() => {
//     setSelected([]);
//   }, [result]);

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
//       const list = res.data || [];
//       const total = res.pagination?.total ?? list.length;
//       const totalPages = Math.max(1, res.pagination?.totalPages ?? Math.ceil(total / query.limit));
//       if (query.page > totalPages) setQuery((q) => ({ ...q, page: totalPages }));
//       else setResult({ data: list, total, totalPages });
//     } catch (e) {
//       if (!signal?.aborted) setError(e.message);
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
//     setForm({ ...EMPTY, ...row });
//   };

//   const save = async (e) => {
//     e.preventDefault();
//     setSaving(true);
//     setFormError('');
//     try {
//       await request(form._id ? `${API}/${form._id}` : API, {
//         method: form._id ? 'PUT' : 'POST',
//         body: {
//           taxName: form.taxName.trim(),
//           rate: Number(form.rate),
//           invoiceSeries: form.invoiceSeries.trim(),
//           status: form.status,
//         },
//       });
//       setForm(null);
//       await load();
//     } catch (err) {
//       setFormError(err.message);
//     }
//     setSaving(false);
//   };

//   const remove = async (row) => {
//     if (!window.confirm(`Delete tax config "${row.taxName}"?`)) return;
//     try {
//       await request(`${API}/${row._id}`, { method: 'DELETE' });
//       await load();
//     } catch (e) {
//       setError(e.message);
//     }
//   };

//   const field = (name, label, props) => (
//     <label>
//       {label}
//       <input required value={form[name]} onChange={(e) => setForm({ ...form, [name]: e.target.value })} {...props} />
//     </label>
//   );

//   const goTo = (page) => setQuery((q) => ({ ...q, page }));
//   const from = result.total ? (query.page - 1) * query.limit + 1 : 0;
//   const to = Math.min(query.page * query.limit, result.total);
//   const allSelected = result.data.length > 0 && selected.length === result.data.length;

//   return (
//     <div className="tc-page">
//       <style>{CSS}</style>
//       <h1>Tax / Invoice Configuration</h1>
//       <p className="tc-sub">Tax rates, invoice series and statutory fields, if these are not already managed elsewhere.</p>

//       <div className="tc-card tc-toolbar">
//         <div className="tc-search">
//           <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
//             <circle cx="11" cy="11" r="7" />
//             <path d="M21 21l-4.3-4.3" />
//           </svg>
//           <input
//             type="search"
//             value={search}
//             onChange={(e) => setSearch(e.target.value)}
//             placeholder="Search by tax name, invoice series..."
//             aria-label="Search tax configs"
//           />
//         </div>
//         <button className="tc-btn" onClick={() => openForm()}>+ Add Tax Config</button>
//       </div>

//       {error && <p className="tc-error" role="alert">{error}</p>}

//       <div className="tc-card">
//         <div className="tc-scroll">
//           <table>
//             <thead>
//               <tr>
//                 <th className="tc-check">
//                   <input
//                     type="checkbox"
//                     aria-label="Select all"
//                     checked={allSelected}
//                     ref={(el) => { if (el) el.indeterminate = selected.length > 0 && !allSelected; }}
//                     onChange={(e) => setSelected(e.target.checked ? result.data.map((r) => r._id) : [])}
//                   />
//                 </th>
//                 {['Tax Name', 'Rate (%)', 'Invoice Series', 'Status', 'Actions'].map((h) => <th key={h}>{h}</th>)}
//               </tr>
//             </thead>
//             <tbody>
//               {loading || !result.data.length ? (
//                 <tr><td colSpan="6" className="tc-empty">{loading ? 'Loading...' : 'No records found'}</td></tr>
//               ) : (
//                 result.data.map((r) => (
//                   <tr key={r._id}>
//                     <td className="tc-check">
//                       <input
//                         type="checkbox"
//                         aria-label={`Select ${r.taxName}`}
//                         checked={selected.includes(r._id)}
//                         onChange={(e) =>
//                           setSelected(e.target.checked ? [...selected, r._id] : selected.filter((id) => id !== r._id))
//                         }
//                       />
//                     </td>
//                     <td className="tc-code">{r.taxName}</td>
//                     <td>{r.rate}</td>
//                     <td>{r.invoiceSeries}</td>
//                     <td><span className={`tc-badge ${r.status === 'Active' ? '' : 'off'}`}>{r.status}</span></td>
//                     <td>
//                       <button
//                         className="tc-dots"
//                         aria-label={`Actions for ${r.taxName}`}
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
//         <div className="tc-footer">
//           <span>
//             Total: {result.total} record(s)
//             {selected.length > 0 && ` | ${selected.length} selected`}
//           </span>
//           <div className="tc-pager">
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
//           <div className="tc-backdrop" onClick={() => setMenu(null)} onWheel={() => setMenu(null)} />
//           <div className="tc-menu" style={{ top: menu.top, left: menu.left }}>
//             <button onClick={() => { setView(menu.row); setMenu(null); }}>View</button>
//             <button onClick={() => { openForm(menu.row); setMenu(null); }}>Edit</button>
//             <button className="danger" onClick={() => { remove(menu.row); setMenu(null); }}>Delete</button>
//           </div>
//         </>
//       )}

//       {view && (
//         <Popup>
//           <div className="tc-modal">
//             <h2>Tax / Invoice Details</h2>
//             <div className="tc-grid tc-view">
//               {[['Tax Name', view.taxName], ['Rate (%)', view.rate], ['Invoice Series', view.invoiceSeries], ['Status', view.status]].map(([k, v]) => (
//                 <p key={k}><small>{k}</small>{v || v === 0 ? v : '-'}</p>
//               ))}
//             </div>
//             <div className="tc-modal-actions">
//               <button onClick={() => setView(null)}>Close</button>
//             </div>
//           </div>
//         </Popup>
//       )}

//       {form && (
//         <Popup>
//           <form className="tc-modal" onSubmit={save}>
//             <h2>{form._id ? 'Edit' : 'Add'} Tax / Invoice Configuration</h2>
//             {formError && <p className="tc-error" role="alert">{formError}</p>}
//             <div className="tc-grid">
//               {field('taxName', 'Tax Name *', { autoFocus: true, placeholder: 'e.g. GST 18%' })}
//               {field('rate', 'Rate (%) *', { type: 'number', step: '0.01', min: '0', max: '100', placeholder: 'e.g. 18' })}
//               {field('invoiceSeries', 'Invoice Series *', { placeholder: 'e.g. INV/2026-27' })}
//               <label>
//                 Status *
//                 <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
//                   <option value="Active">Active</option>
//                   <option value="Inactive">Inactive</option>
//                 </select>
//               </label>
//             </div>
//             <div className="tc-modal-actions">
//               <button type="button" onClick={() => setForm(null)}>Cancel</button>
//               <button className="tc-btn" disabled={saving}>{saving ? 'Saving...' : form._id ? 'Save' : 'Create Tax Config'}</button>
//             </div>
//           </form>
//         </Popup>
//       )}
//     </div>
//   );
// }