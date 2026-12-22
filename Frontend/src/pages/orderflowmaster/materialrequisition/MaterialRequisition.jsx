import OrderFlowTable from '../OrderFlowTable';
export default function MaterialRequisition() {
  return <OrderFlowTable title="Material Requisition" storageKey="ofm_mr" autoFetchInfo="Source: Raw Material Stock" fields={['MR No', 'Date', 'Raw Material', 'Available Stock', 'Required Qty']} />;
}
