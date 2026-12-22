import OrderFlowTable from '../OrderFlowTable';
export default function WarehouseMaster() {
  return <OrderFlowTable title="Warehouse / Location" storageKey="ofm_warehouse" fields={['Code', 'Name', 'Location', 'Status']} />;
}
