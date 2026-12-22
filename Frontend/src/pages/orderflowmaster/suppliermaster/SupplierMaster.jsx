import OrderFlowTable from '../OrderFlowTable';
export default function SupplierMaster() {
  return <OrderFlowTable title="Supplier" storageKey="ofm_supplier" fields={['Code', 'Name', 'Address', 'GSTIN', 'Type', 'Status']} />;
}
