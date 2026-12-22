import OrderFlowTable from '../OrderFlowTable';
export default function CustomerMaster() {
  return <OrderFlowTable title="Customer" storageKey="ofm_customer" fields={['Code', 'Name', 'Address', 'GSTIN', 'Status']} />;
}
