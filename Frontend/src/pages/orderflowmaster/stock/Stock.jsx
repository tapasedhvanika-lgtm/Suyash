import React, { useState, useEffect } from 'react';
import axios from 'axios';
import BASE_URL from '../../../config/Config';

const TABS = {
  'raw-material': {
    label: 'Raw Material',
    columns: { opening: 'Opening', received: 'Received', issued: 'Issued', available: 'Available' }
  },
  sfg: {
    label: 'Semi-Finished',
    columns: { opening: 'Opening', produced: 'Produced', sent: 'Sent', received: 'Good Return', loss: 'Loss', inStore: 'In Store', atJobWork: 'At Job Work', converted: 'Converted', toConvert: 'To Convert' }
  },
  fg: {
    label: 'Finished Goods',
    columns: { opening: 'Opening', produced: 'Produced', converted: 'Converted', sold: 'Sold', available: 'Available' }
  }
};

const Stock = () => {
  const [tab, setTab] = useState('raw-material');
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const columns = Object.entries(TABS[tab].columns);

  useEffect(() => {
    let active = true;
    axios
      .get(`${BASE_URL}/api/order-flow/stock/${tab}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
        params: { search, page, limit }
      })
      .then((res) => {
        if (!active) return;
        setRows(res.data.data);
        setTotal(res.data.total);
        if (res.data.page && res.data.page !== page) setPage(res.data.page);
      })
      .catch((e) => alert(e.response?.data?.message || e.message));
    return () => { active = false; };
  }, [tab, search, page, limit]);

  const changeTab = (key) => {
    if (key === tab) return;
    setTab(key);
    setRows([]);
    setTotal(0);
    setSearch('');
    setPage(1);
  };

  return (
    <div className="p-6 bg-[#F8FFFC] min-h-screen">
      <h1 className="text-2xl font-bold text-[#151C26] mb-6">Stock</h1>

      <div className="flex gap-2 mb-4">
        {Object.entries(TABS).map(([key, t]) => (
          <button
            key={key}
            onClick={() => changeTab(key)}
            className={`px-5 h-[42px] rounded-lg text-sm font-semibold border ${tab === key ? 'bg-[#063C3F] text-white border-[#063C3F]' : 'bg-white text-gray-600 border-gray-300'}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <input
        value={search}
        placeholder="Search by name..."
        onChange={(e) => { setSearch(e.target.value); setPage(1); }}
        className="h-[45px] w-full max-w-xl px-3 mb-6 text-sm border border-gray-300 rounded-lg bg-white"
      />

      <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-[#063C3F] text-white">
            <tr>
              <th className="px-4 py-5">Name</th>
              {columns.map(([key, label]) => (
                <th key={key} className="px-4 py-5">{label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={columns.length + 1} className="p-10 text-center text-gray-400">No stock found</td>
              </tr>
            )}
            {rows.map((r) => (
              <tr key={r.id} className="border-b border-gray-200">
                <td className="px-4 py-4 font-bold">{r.name}</td>
                {columns.map(([key]) => (
                  <td key={key} className={`px-4 py-4 ${r[key] < 0 ? 'text-red-600 font-bold' : ''}`}>
                    {r[key] ?? 0}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>

        <div className="flex flex-wrap justify-end items-center gap-3 px-6 py-3 text-xs text-gray-500">
          <span className="mr-auto">Total: {total} record(s)</span>
          <label className="flex items-center gap-1">
            Rows per page:
            <select value={limit} onChange={(e) => { setLimit(Number(e.target.value)); setPage(1); }} className="border border-gray-200 rounded px-2 py-1 bg-white">
              {[5, 10, 25, 50].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>
          <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="disabled:opacity-40">‹ Previous</button>
          <span>Page {page} of {totalPages}</span>
          <button disabled={page >= totalPages} onClick={() => setPage(page + 1)} className="disabled:opacity-40">Next ›</button>
        </div>
      </div>
    </div>
  );
};

export default Stock;








// import React, { useState, useEffect } from 'react';
// import axios from 'axios';
// import BASE_URL from '../../../config/Config';

// const TABS = {
//   'raw-material': {
//     label: 'Raw Material',
//     columns: { opening: 'Opening', received: 'Received', issued: 'Issued', available: 'Available' }
//   },
//   sfg: {
//     label: 'Semi-Finished',
//     columns: { produced: 'Produced', sent: 'Sent', received: 'Good Return', loss: 'Loss', inStore: 'In Store', atJobWork: 'At Job Work', converted: 'Converted', toConvert: 'To Convert' }
//   },
//   fg: {
//     label: 'Finished Goods',
//     columns: { produced: 'Produced', converted: 'Converted', sold: 'Sold', available: 'Available' }
//   }
// };

// const Stock = () => {
//   const [tab, setTab] = useState('raw-material');
//   const [rows, setRows] = useState([]);
//   const [total, setTotal] = useState(0);
//   const [search, setSearch] = useState('');
//   const [page, setPage] = useState(1);
//   const [limit, setLimit] = useState(10);
//   const totalPages = Math.max(1, Math.ceil(total / limit));
//   const columns = Object.entries(TABS[tab].columns);

//   useEffect(() => {
//     let active = true;
//     axios
//       .get(`${BASE_URL}/api/order-flow/stock/${tab}`, {
//         headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
//         params: { search, page, limit }
//       })
//       .then((res) => {
//         if (!active) return;
//         setRows(res.data.data);
//         setTotal(res.data.total);
//         if (res.data.page && res.data.page !== page) setPage(res.data.page);
//       })
//       .catch((e) => alert(e.response?.data?.message || e.message));
//     return () => { active = false; };
//   }, [tab, search, page, limit]);

//   const changeTab = (key) => {
//     if (key === tab) return;
//     setTab(key);
//     setRows([]);
//     setTotal(0);
//     setSearch('');
//     setPage(1);
//   };

//   return (
//     <div className="p-6 bg-[#F8FFFC] min-h-screen">
//       <h1 className="text-2xl font-bold text-[#151C26] mb-6">Stock</h1>

//       <div className="flex gap-2 mb-4">
//         {Object.entries(TABS).map(([key, t]) => (
//           <button
//             key={key}
//             onClick={() => changeTab(key)}
//             className={`px-5 h-[42px] rounded-lg text-sm font-semibold border ${tab === key ? 'bg-[#063C3F] text-white border-[#063C3F]' : 'bg-white text-gray-600 border-gray-300'}`}
//           >
//             {t.label}
//           </button>
//         ))}
//       </div>

//       <input
//         value={search}
//         placeholder="Search by name..."
//         onChange={(e) => { setSearch(e.target.value); setPage(1); }}
//         className="h-[45px] w-full max-w-xl px-3 mb-6 text-sm border border-gray-300 rounded-lg bg-white"
//       />

//       <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
//         <table className="w-full text-sm text-left">
//           <thead className="bg-[#063C3F] text-white">
//             <tr>
//               <th className="px-4 py-5">Name</th>
//               {columns.map(([key, label]) => (
//                 <th key={key} className="px-4 py-5">{label}</th>
//               ))}
//             </tr>
//           </thead>
//           <tbody>
//             {rows.length === 0 && (
//               <tr>
//                 <td colSpan={columns.length + 1} className="p-10 text-center text-gray-400">No stock found</td>
//               </tr>
//             )}
//             {rows.map((r) => (
//               <tr key={r.id} className="border-b border-gray-200">
//                 <td className="px-4 py-4 font-bold">{r.name}</td>
//                 {columns.map(([key]) => (
//                   <td key={key} className={`px-4 py-4 ${r[key] < 0 ? 'text-red-600 font-bold' : ''}`}>
//                     {r[key] ?? 0}
//                   </td>
//                 ))}
//               </tr>
//             ))}
//           </tbody>
//         </table>

//         <div className="flex flex-wrap justify-end items-center gap-3 px-6 py-3 text-xs text-gray-500">
//           <span className="mr-auto">Total: {total} record(s)</span>
//           <label className="flex items-center gap-1">
//             Rows per page:
//             <select value={limit} onChange={(e) => { setLimit(Number(e.target.value)); setPage(1); }} className="border border-gray-200 rounded px-2 py-1 bg-white">
//               {[5, 10, 25, 50].map((n) => <option key={n} value={n}>{n}</option>)}
//             </select>
//           </label>
//           <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="disabled:opacity-40">‹ Previous</button>
//           <span>Page {page} of {totalPages}</span>
//           <button disabled={page >= totalPages} onClick={() => setPage(page + 1)} className="disabled:opacity-40">Next ›</button>
//         </div>
//       </div>
//     </div>
//   );
// };

// export default Stock;











































































// import React, { useState, useEffect } from 'react';
// import axios from 'axios';
// import BASE_URL from '../../../config/Config';

// const TABS = {
//   'raw-material': {
//     label: 'Raw Material',
//     columns: { received: 'Received', issued: 'Issued', available: 'Available' }
//   },
//   sfg: {
//     label: 'Semi-Finished',
//     columns: { produced: 'Produced', sent: 'Sent', received: 'Good Return', loss: 'Loss', inStore: 'In Store', atJobWork: 'At Job Work', converted: 'Converted', toConvert: 'To Convert' }
//   },
//   fg: {
//     label: 'Finished Goods',
//     columns: { produced: 'Produced', converted: 'Converted', sold: 'Sold', available: 'Available' }
//   }
// };

// const Stock = () => {
//   const [tab, setTab] = useState('raw-material');
//   const [rows, setRows] = useState([]);
//   const [total, setTotal] = useState(0);
//   const [search, setSearch] = useState('');
//   const [page, setPage] = useState(1);
//   const [limit, setLimit] = useState(10);
//   const totalPages = Math.max(1, Math.ceil(total / limit));
//   const columns = Object.entries(TABS[tab].columns);

//   useEffect(() => {
//     let active = true;
//     axios
//       .get(`${BASE_URL}/api/order-flow/stock/${tab}`, {
//         headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
//         params: { search, page, limit }
//       })
//       .then((res) => {
//         if (!active) return;
//         setRows(res.data.data);
//         setTotal(res.data.total);
//         if (res.data.page && res.data.page !== page) setPage(res.data.page);
//       })
//       .catch((e) => alert(e.response?.data?.message || e.message));
//     return () => { active = false; };
//   }, [tab, search, page, limit]);

//   const changeTab = (key) => {
//     if (key === tab) return;
//     setTab(key);
//     setRows([]);
//     setTotal(0);
//     setSearch('');
//     setPage(1);
//   };

//   return (
//     <div className="p-6 bg-[#F8FFFC] min-h-screen">
//       <h1 className="text-2xl font-bold text-[#151C26] mb-6">Stock</h1>

//       <div className="flex gap-2 mb-4">
//         {Object.entries(TABS).map(([key, t]) => (
//           <button
//             key={key}
//             onClick={() => changeTab(key)}
//             className={`px-5 h-[42px] rounded-lg text-sm font-semibold border ${tab === key ? 'bg-[#063C3F] text-white border-[#063C3F]' : 'bg-white text-gray-600 border-gray-300'}`}
//           >
//             {t.label}
//           </button>
//         ))}
//       </div>

//       <input
//         value={search}
//         placeholder="Search by name..."
//         onChange={(e) => { setSearch(e.target.value); setPage(1); }}
//         className="h-[45px] w-full max-w-xl px-3 mb-6 text-sm border border-gray-300 rounded-lg bg-white"
//       />

//       <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
//         <table className="w-full text-sm text-left">
//           <thead className="bg-[#063C3F] text-white">
//             <tr>
//               <th className="px-4 py-5">Name</th>
//               {columns.map(([key, label]) => (
//                 <th key={key} className="px-4 py-5">{label}</th>
//               ))}
//             </tr>
//           </thead>
//           <tbody>
//             {rows.length === 0 && (
//               <tr>
//                 <td colSpan={columns.length + 1} className="p-10 text-center text-gray-400">No stock found</td>
//               </tr>
//             )}
//             {rows.map((r) => (
//               <tr key={r.id} className="border-b border-gray-200">
//                 <td className="px-4 py-4 font-bold">{r.name}</td>
//                 {columns.map(([key]) => (
//                   <td key={key} className={`px-4 py-4 ${r[key] < 0 ? 'text-red-600 font-bold' : ''}`}>
//                     {r[key] ?? 0}
//                   </td>
//                 ))}
//               </tr>
//             ))}
//           </tbody>
//         </table>

//         <div className="flex flex-wrap justify-end items-center gap-3 px-6 py-3 text-xs text-gray-500">
//           <span className="mr-auto">Total: {total} record(s)</span>
//           <label className="flex items-center gap-1">
//             Rows per page:
//             <select value={limit} onChange={(e) => { setLimit(Number(e.target.value)); setPage(1); }} className="border border-gray-200 rounded px-2 py-1 bg-white">
//               {[5, 10, 25, 50].map((n) => <option key={n} value={n}>{n}</option>)}
//             </select>
//           </label>
//           <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="disabled:opacity-40">‹ Previous</button>
//           <span>Page {page} of {totalPages}</span>
//           <button disabled={page >= totalPages} onClick={() => setPage(page + 1)} className="disabled:opacity-40">Next ›</button>
//         </div>
//       </div>
//     </div>
//   );
// };

// export default Stock;