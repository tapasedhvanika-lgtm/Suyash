import OrderFlowTable from '../OrderFlowTable';
export default function BomMaster() {
  return <OrderFlowTable title="BOM" storageKey="ofm_bom" fields={['Product', 'Raw Material', 'Quantity', 'UOM', 'Version']} />;
}
