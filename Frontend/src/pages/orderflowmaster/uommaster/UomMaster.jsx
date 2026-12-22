import OrderFlowTable from '../OrderFlowTable';
export default function UomMaster() {
  return <OrderFlowTable title="Unit of Measure" storageKey="ofm_uom" fields={['Code', 'Name', 'Status']} />;
}
