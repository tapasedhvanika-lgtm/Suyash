
import React from 'react';
import BASE_URL from '../../../config/Config';
import MasterPage from './MasterPage';

const fields = [
  { key: 'prefix', label: 'Prefix', placeholder: 'e.g., INV' },
  { key: 'financialYear', label: 'Financial Year', placeholder: 'e.g., 2026-27' },
  { key: 'nextNumber', label: 'Next Number', type: 'number', placeholder: 'e.g., 1' }
];
const validate = ({ prefix, financialYear, nextNumber }) => {
  const errors = {};
  if (!/^[A-Za-z]{1,3}$/.test(prefix)) errors.prefix = 'Prefix must be 1 to 3 letters';
  const year = financialYear.match(/^20(\d{2})-(\d{2})$/);
  if (!year || Number(year[2]) !== (Number(year[1]) + 1) % 100) errors.financialYear = 'Use a format like 2026-27';
  if (!/^[1-9]\d{0,3}$/.test(nextNumber)) errors.nextNumber = 'Enter a number from 1 to 9999';
  return errors;
};

export default function InvoiceSeriesMaster() {
  return <MasterPage title="Invoice Series" subtitle="Manage invoice numbering for each financial year" name="Invoice Series"
    url={`${BASE_URL}/api/order-flow/invoice-series`} fields={fields} validate={validate} searchHint="Search by prefix or year..." />;
}