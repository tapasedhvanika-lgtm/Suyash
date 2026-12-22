import OrderFlowTable from '../OrderFlowTable';
export default function RawMaterialMaster() {
  return <OrderFlowTable title="Raw Material" storageKey="ofm_rm" fields={['Code', 'Name', 'Category', 'UOM', 'Status']} />;
}
