import React, { useState } from 'react';
import OrderFlowTable from '../OrderFlowTable';

export default function Stock() {
  const [tab, setTab] = useState('RM');
  const config = {
    RM: { title: 'Raw Material Stock', key: 'ofm_stock_rm', fields: ['Item', 'In', 'Out', 'Available'] },
    SFG: { title: 'SFG Stock', key: 'ofm_stock_sfg', fields: ['Item', 'In', 'Out', 'Available'] },
    FG: { title: 'FG Stock', key: 'ofm_stock_fg', fields: ['Item', 'In', 'Out', 'Available'] }
  };
  const current = config[tab];

  const tabStyle = (isActive) =>
    isActive
      ? 'px-4 py-2 text-sm font-medium rounded-t bg-white text-[#0A5C60] border-b-2 border-[#0A5C60]'
      : 'px-4 py-2 text-sm font-medium rounded-t bg-gray-200 text-gray-600';

  return (
    <div>
      <div className="flex gap-2 px-6 pt-6 bg-gray-50">
        {Object.keys(config).map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={tabStyle(tab === t)}
          >
            {config[t].title}
          </button>
        ))}
      </div>
      <OrderFlowTable title={current.title} storageKey={current.key} fields={current.fields} />
    </div>
  );
}