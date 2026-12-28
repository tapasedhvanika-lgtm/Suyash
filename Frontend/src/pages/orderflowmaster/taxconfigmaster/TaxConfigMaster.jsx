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






